import React,{useEffect,useState} from 'react';
import {ScrollView,Text,TextInput,View} from 'react-native';
import {Action,Carte,Message,u} from '../programmes/ui';
import {roles,types,type Role,type Kind,type ShareLink} from './model';
import {send,useConnect} from './service';
import InvitationLogin from './InvitationLogin';
import {Glyph,NightHouse,v} from './Visuals';
import {connectEnabled as invitedTrial} from './trial';

export const currentLink=()=>invitedTrial&&window.location.hash.startsWith('#programme=')?window.location.hash.slice(11):'';
type Preview={open?:string;status:string;targeted?:boolean;from:string;role:Role;name:string;kind:Kind;message?:string};
const descriptions={read:'Consulter le plan et le bilan',pay:'Consulter et enregistrer les règlements',manage:'Planifier, décaler et régler les échéances',none:'Accès retiré'};
const reasons:Record<string,string>={expired:'Ce lien a expiré.',revoked:'Ce lien a été désactivé.',accepted:'Cette invitation a déjà été utilisée.',other:'Cette invitation est réservée à un autre compte.',refused:'Cette invitation a été refusée.'};
export function WelcomeLink({token,bound,finish}:{token:string;bound:boolean;finish:(id?:string)=>void}){
 const {data,error,busy,expired}=useConnect();
 const [info,setInfo]=useState<Preview>(),[issue,setIssue]=useState(''),[form,setForm]=useState<'register'|'login'>(),[retry,setRetry]=useState(0);
 const uid=data?.uid;
 useEffect(()=>{
  let valid=true;
  setInfo(undefined);setIssue('');
  fetch('/api/connect',{method:'POST',headers:{'X-F4':'connect','Content-Type':'application/json'},body:JSON.stringify({type:'previewLink',token}),signal:AbortSignal.timeout(12000)})
  .then(async r=>{const result=await r.json();if(!valid)return;if(!r.ok)setIssue(result.error);else setInfo(result)})
  .catch(()=>{if(valid)setIssue('Impossible de vérifier le lien. Réessayez.')});
  return ()=>{valid=false};
 },[uid,token,retry]);
 useEffect(()=>{
  if(info?.open&&uid){
   if(data?.spaces.some(s=>s.id===info.open))finish(info.open);
   else void send({type:'sync'}).then(ok=>{if(!ok)setIssue('Actualisez le programme pour y accéder.')});
  }
 },[info,data]);
 if(form&&!uid)return <InvitationLogin bound={bound} link={{token,register:form==='register'}} onBack={()=>setForm(undefined)}/>;
 const problem=issue||(info&&reasons[info.status]);
 return <ScrollView style={u.racine} contentContainerStyle={[u.contenu,u.large,{maxWidth:470,flexGrow:1,justifyContent:'center'}]}>
  <Text style={u.titre}>F4 Connect</Text>
  {problem?<Carte><Glyph name="link-outline" size={32}/><Text style={u.section}>{problem}</Text>
   <Text style={u.meta}>Demandez un nouveau lien au responsable du programme.</Text>
   {info?.status==='accepted'&&!uid&&<Action label="Me connecter" onPress={()=>setForm('login')}/>}
   {issue&&<Action label="Réessayer" onPress={()=>setRetry(retry+1)}/>}<Action secondaire label="Retour à F4 Connect" onPress={()=>finish()}/></Carte>:
   !info||bound&&!uid&&!expired&&!error||info.open&&uid?<Text style={u.meta}>Ouverture du programme…</Text>:
   info.open?<Action label="Me connecter" onPress={()=>setForm('login')}/>:
   <><Carte><View style={{minHeight:106,overflow:'hidden',paddingTop:6}}><NightHouse/>
    <View style={{width:'62%',gap:8}}><Text style={v.gold}>{types[info.kind]}</Text><Text style={u.section}>{info.name}</Text></View></View>
    <Text style={v.bold}>{info.from} vous invite</Text>
    {!!info.message&&<Text style={u.meta}>{info.message}</Text>}
    <View style={v.row}><Glyph name="shield-checkmark-outline"/><Text style={[u.meta,{flex:1}]}>{descriptions[info.role]}</Text></View>
    <Text style={u.meta}>Vous serez en relation avec {info.from}. Vos finances personnelles restent privées.</Text></Carte>
    {!!error&&<Message erreur texte={error}/>}
    {uid?<Action label="Accepter et ouvrir" disabled={busy} onPress={async()=>{if(await send({type:'claimLink',token}))setRetry(retry+1)}}/>:
     <>{!bound&&!info.targeted&&<Action label="Créer mon accès et rejoindre" onPress={()=>setForm('register')}/>}
     <Action secondaire={!bound&&!info.targeted} label="Me connecter" onPress={()=>setForm('login')}/></>}
    <Action secondaire label={info.targeted&&!uid?'Plus tard':'Refuser'} disabled={busy} onPress={async()=>{
     if(info.targeted&&!uid){finish();return}
     try{
      const r=await fetch('/api/connect',{method:'POST',headers:{'X-F4':'connect','Content-Type':'application/json'},body:JSON.stringify({type:'declineLink',token})});
      if(r.ok)finish();else setIssue((await r.json()).error);
     }catch{setIssue('Impossible de confirmer le refus.')}
    }}/>
   </>}
 </ScrollView>
}
export function ShareCard({share,name,revoke,renew}:{share:ShareLink;name:string;revoke:()=>void;renew:()=>void}){
 const [note,setNote]=useState('');
 const url=share.token?window.location.origin+'/#programme='+share.token:'';
 async function copy(){
  try{await navigator.clipboard.writeText(url);setNote('Lien copié.')}catch{setNote('Sélectionnez le lien pour le copier.')}
 }
 async function shareLink(){
  if(!navigator.share)return copy();
  try{await navigator.share({title:'F4 Connect',text:'Rejoignez mon programme « '+name+' » dans F4 Connect.',url})}
  catch(e){if((e as Error).name!=='AbortError')await copy()}
 }
 return <Carte><Glyph name="link-outline" size={30}/><Text style={u.section}>{name}</Text>
  <Text style={u.meta}>{roles[share.role]} · {url?'Valable jusqu’au '+new Date(share.until).toLocaleDateString('fr-FR'):reasons[share.status]}</Text>
  {url&&<><Text style={u.meta}>{share.target?'Seul le destinataire choisi peut accepter.':'Une seule personne peut utiliser ce lien. Envoyez-le en privé.'}</Text>
   <Action label="Partager le lien" onPress={shareLink}/><Action secondaire label="Copier le lien" onPress={copy}/>
   {!!note&&<Text style={v.gold}>{note}</Text>}
   {note.startsWith('Sélectionnez')&&<TextInput accessibilityLabel="Lien du programme" style={u.champ} value={url} selectTextOnFocus readOnly/>}
   <Action secondaire label="Révoquer le lien" onPress={revoke}/></>}
  {!url&&<Action label="Créer un nouveau lien" onPress={renew}/>}
 </Carte>
}
