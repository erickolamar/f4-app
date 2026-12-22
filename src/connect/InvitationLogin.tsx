import React,{useState} from 'react';
import {ScrollView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Colors as C} from '../constants/theme';
import {Action,Carte,Message,u} from '../programmes/ui';
import {Glyph,NightHouse,v} from './Visuals';
import {send,useConnect} from './service';

type Step='welcome'|'invite'|'register'|'login';
export default function InvitationLogin({bound,link,onBack,program}:{program?:string;bound:boolean;link?:{token:string;register:boolean};onBack?:()=>void}){
 const [step,setStep]=useState<Step>(link?(link.register?'register':'login'):bound?'login':'welcome');
 const [invitation,setCode]=useState(''),[name,setName]=useState(''),[login,setLogin]=useState(''),[password,setPassword]=useState('');
 const [pending,setPending]=useState(false),[warning,setWarning]=useState('');
 const {error,busy}=useConnect();
 const move=(next:Step)=>{setWarning('');setPassword('');setStep(next)};
 const register=step==='register',welcome=step==='welcome';
 const code=invitation.replace(/[\s-]/g,'').toUpperCase();
 const verify=async()=>{
  if(pending)return;
  if(!/^[A-Z2-9]{16}$/.test(code)){setWarning('Saisissez les 16 caractères du code.');return}
  setPending(true);
  try{
   const r=await fetch('/api/connect',{method:'POST',headers:{'Content-Type':'application/json','X-F4':'connect'},body:JSON.stringify({type:'verifyCode',invitation:code}),signal:AbortSignal.timeout(12000)});
   const result=await r.json();
   if(r.ok&&result.valid)move('register');
   else setWarning(result.error||'Vérifiez votre code.');
  }catch{setWarning('Connexion interrompue. Réessayez.')}
  finally{setPending(false)}
 };
 const submit=()=>{
  if(busy)return;
  if(register&&!name.trim()){setWarning('Indiquez votre prénom.');return}
  if(!/^[a-z0-9._-]{3,40}$/i.test(login.trim())){setWarning('Identifiant de 3 à 40 caractères, sans espace ni accent.');return}
  if(password.length<12){setWarning('Choisissez au moins 12 caractères.');return}
  setWarning('');
  void send({type:register?(link?'registerLink':'register'):'login',login:login.trim(),password,...(register?{name:name.trim(),...(link?{token:link.token}:{invitation:code})}:{})});
 };
 const field=(title:string,placeholder:string,value:string,change:(s:string)=>void,props:React.ComponentProps<typeof TextInput>={})=>
  <View style={{gap:6}}><Text style={u.meta}>{title}</Text>
   <TextInput accessibilityLabel={title} placeholder={placeholder} placeholderTextColor={C.inkMuted} style={u.champ} autoCapitalize="none" autoCorrect={false} value={value} onChangeText={change} editable={!pending&&!busy} {...props}/>
  </View>;
 const title={welcome:'Un budget à deux',invite:'Votre invitation',register:'Créer mon compte',login:'Me connecter'}[step];
 const problem=warning||(!welcome&&step!=='invite'&&!busy&&error);
 return <View style={u.racine}>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[u.contenu,u.large,{maxWidth:470,flexGrow:1,justifyContent:'center',gap:20}]}>
   <View style={{flexDirection:'row',gap:10,alignItems:'center'}}>
    {(!!onBack||(!welcome&&(!bound||link))||!!program)&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" disabled={pending||busy} style={v.icon} onPress={()=>onBack&&(link||welcome||bound)?onBack():move(register?'invite':'welcome')}><Glyph name="chevron-back"/></TouchableOpacity>}
    <Text style={[u.titre,{fontSize:26}]}>F4 <Text style={{color:C.accent}}>Connect</Text></Text>
   </View>
   <Carte>
    {welcome&&<View style={{height:109,overflow:'hidden',borderRadius:14,backgroundColor:C.darkSoft}}>
     <NightHouse/><View style={{padding:16,gap:7}}><Glyph name="people-outline" size={30}/><Text style={v.gold}>Sur invitation</Text></View>
    </View>}
    <Text style={[u.section,{fontSize:23}]}>{welcome&&program?'Partager « '+program+' »':title}</Text>
    {welcome?<Text style={u.meta}>{program?'Associez votre accès Connect une seule fois. Vous retrouverez ici votre programme sans le ressaisir.':'Gérez un foyer ou un projet avec un proche. Seuls les espaces que vous partagez sont visibles à deux.'}</Text>:step==='invite'?
     <>{field('Code d’invitation','XXXX-XXXX-XXXX-XXXX',invitation,setCode,{autoCapitalize:'characters',maxLength:30,onSubmitEditing:verify,returnKeyType:'done'})}
     <Text style={u.meta}>Votre code reste valable jusqu’à la création du compte ou sa date d’expiration.</Text></>:
     <>{register&&field('Prénom visible','Votre prénom',name,setName,{autoCapitalize:'words',maxLength:32})}
     {field('Identifiant Connect','Sans espace ni accent',login,setLogin,{autoComplete:'username',maxLength:40})}
     {field('Mot de passe','12 caractères minimum',password,setPassword,{autoComplete:register?'new-password':'current-password',secureTextEntry:true,maxLength:128,onSubmitEditing:submit,returnKeyType:'done'})}</>}
    {!!problem&&<Message erreur texte={problem}/>}
    {welcome?<><Action label={program?'Activer Connect avec mon code':'Rejoindre avec un code'} onPress={()=>move('invite')}/><Action secondaire label="Me connecter" onPress={()=>move('login')}/></>:
     <Action label={pending||busy?'Vérification…':step==='invite'?'Continuer':link&&register?'Créer et rejoindre le programme':title} disabled={pending||busy} onPress={step==='invite'?verify:submit}/>}
    {link&&register&&<Action secondaire label="J’ai déjà un compte" onPress={()=>move('login')}/>}
   </Carte>
   <View style={{flexDirection:'row',gap:9,alignItems:'center',justifyContent:'center'}}>
    <Glyph name="shield-checkmark-outline" size={19}/><Text style={[u.meta,{flexShrink:1}]}>{program?'Votre solde et votre plan sont conservés.':'Accès personnel · Données de test'}</Text>
   </View>
  </ScrollView>
 </View>;
}
