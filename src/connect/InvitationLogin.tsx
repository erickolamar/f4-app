import React,{useState} from 'react';
import {ScrollView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Colors as C} from '../constants/theme';
import {Action,Carte,Message,u} from '../programmes/ui';
import {Glyph,v} from './Visuals';
import {send,useConnect} from './service';

type Step='register'|'login';
export default function InvitationLogin({bound,link,onBack,program}:{program?:string;bound:boolean;link?:{token:string;register:boolean};onBack?:()=>void}){
 const [step,setStep]=useState<Step>(bound||link&&!link.register?'login':'register');
 const [name,setName]=useState(''),[login,setLogin]=useState(''),[password,setPassword]=useState('');
 const [warning,setWarning]=useState(''),[submitted,setSubmitted]=useState(false);
 const {error,busy}=useConnect();
 const move=(next:Step)=>{setWarning('');setSubmitted(false);setPassword('');setStep(next)};
 const register=step==='register';
 const submit=()=>{
  if(busy)return;
  if(register&&!name.trim()){setWarning('Indiquez votre prénom.');return}
  if(!/^[a-z0-9._-]{3,40}$/i.test(login.trim())){setWarning('Identifiant de 3 à 40 caractères, sans espace ni accent.');return}
  if(password.length<12){setWarning('Choisissez au moins 12 caractères.');return}
  setWarning('');setSubmitted(true);
  void send({type:register?(link?'registerLink':'activate'):'login',login:login.trim(),password,...(register?{name:name.trim(),...(link?{token:link.token}:{})}:{})});
 };
 const field=(title:string,placeholder:string,value:string,change:(s:string)=>void,props:React.ComponentProps<typeof TextInput>={})=>
  <View style={{gap:6}}><Text style={u.meta}>{title}</Text>
   <TextInput accessibilityLabel={title} placeholder={placeholder} placeholderTextColor={C.inkMuted} style={u.champ} autoCapitalize="none" autoCorrect={false} value={value} onChangeText={change} editable={!busy} {...props}/>
  </View>;
 const title=register?(link?'Rejoindre le programme':'Activer Connect'):'Me connecter';
 const problem=warning||(!busy&&(submitted||bound)&&error);
 return <View style={u.racine}>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[u.contenu,u.large,{maxWidth:470,flexGrow:1,justifyContent:'center',gap:20}]}>
   <View style={{flexDirection:'row',gap:10,alignItems:'center'}}>
    {!!onBack&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" disabled={busy} style={v.icon} onPress={onBack}><Glyph name="chevron-back"/></TouchableOpacity>}
    <Text style={[u.titre,{fontSize:26}]}>F4 <Text style={{color:C.accent}}>Connect</Text></Text>
   </View>
   <Carte>
    <View style={v.row}>
     <View style={v.tile}><Glyph name={program||link?'link-outline':'person-outline'} size={24}/></View>
     <View style={{flex:1,gap:4}}>
      <Text style={u.section}>{program?'Partager « '+program+' »':title}</Text>
      <Text style={u.meta}>{register?(link?'Créez votre accès personnel pour rejoindre ce programme.':program?'Activez votre accès une seule fois, puis choisissez les droits de votre proche.':'Créez votre accès pour partager vos programmes par lien.'):'Utilisez votre identifiant et votre mot de passe Connect.'}</Text>
     </View>
    </View>
    {register&&field('Prénom visible','Votre prénom',name,setName,{autoCapitalize:'words',maxLength:32})}
    {field('Identifiant Connect','Sans espace ni accent',login,setLogin,{autoComplete:'username',maxLength:40})}
    {field('Mot de passe',register?'12 caractères minimum':'Votre mot de passe',password,setPassword,{autoComplete:register?'new-password':'current-password',secureTextEntry:true,maxLength:128,onSubmitEditing:submit,returnKeyType:'done'})}
    {!!problem&&<Message erreur texte={problem}/>}
    <Action label={busy?'Vérification…':link&&register?'Créer et rejoindre le programme':title} disabled={busy} onPress={submit}/>
    {!bound&&(register||!link||link.register)&&<Action secondaire label={register?'J’ai déjà un compte':link?'Créer mon accès et rejoindre':'Créer mon accès'} disabled={busy} onPress={()=>move(register?'login':'register')}/>}
   </Carte>
   <View style={{flexDirection:'row',gap:9,alignItems:'center',justifyContent:'center'}}>
    <Glyph name="shield-checkmark-outline" size={19}/><Text style={[u.meta,{flexShrink:1}]}>Vos finances personnelles restent privées.</Text>
   </View>
  </ScrollView>
 </View>;
}
