import React,{useEffect,useRef,useState} from 'react';
import {Animated,Linking,ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import {send,useConnect} from '../connect/service';
import InvitationLogin from '../connect/InvitationLogin';
import {Action,Message,u} from '../programmes/ui';
import FeuilleSuivi from './FeuilleSuivi';
import {ecartsValidation,titreGroupe,totalValidation,type LigneReponse,type LigneValidation} from '../domain/validationListe';

const nombre=(n:number)=>String(Math.round(n*1000)/1000).replace(/\B(?=(\d{3})+(?!\d))/g,' ').replace('.',',');
const lire=(t:string)=>Number(t.replace(/\s/g,'').replace(',','.'))||0;
export const lienValidation=(token:string)=>window.location.origin+'/#validation='+token;
export const jetonValidation=()=>typeof window!=='undefined'&&window.location?.hash.startsWith('#validation=')?window.location.hash.slice(12):'';

export function Rapport({envoyees,reponse,mot,besoins}:{envoyees:LigneValidation[];reponse:LigneReponse[];mot?:string;besoins?:boolean}){
 const e=ecartsValidation(envoyees,reponse),avant=totalValidation(envoyees),apres=totalValidation(reponse.filter(l=>l.ok));
 return <View testID="f4-validation-rapport">{mot?<Text style={[s.petit,{marginBottom:8}]}>« {mot} »</Text>:null}
  {e.length?e.map(x=><View key={x.id} style={s.rang}><View style={{flex:1}}><Text style={s.nom}>{x.label}</Text><Text style={[s.petit,{color:x.sorte==='Ajoutée'?Colors.positive:'#f0a35e'}]}>{x.sorte}</Text><Text style={s.petit}>{x.detail}{besoins&&x.sorte==='Non validée'?' · le besoin reste inchangé':besoins&&x.sorte==='Ajoutée'?' · deviendra un nouveau besoin':''}</Text></View></View>):<Text style={s.nom}>Aucun écart.</Text>}
  <View style={{marginVertical:12}}>{([['Liste envoyée',avant],['Liste validée',apres],['Écart',apres-avant]] as const).map(([l,n])=><View key={l} style={s.bilan}><Text style={s.nom}>{l}</Text><Text style={s.montant}>{n>0&&l==='Écart'?'+':''}{nombre(n)}</Text></View>)}</View></View>;
}
export function PartagerLien({token,titre}:{token:string;titre:string}){
 const [note,setNote]=useState(''),url=lienValidation(token),texte='Validez ma liste « '+titre+' » dans F4 : '+url;
 const copier=async()=>{try{await navigator.clipboard.writeText(url);setNote('Lien copié.');}catch{setNote(url);}};
 const autre=async()=>{if(!navigator.share)return copier();try{await navigator.share({text:texte});}catch{}};
 return <View style={{gap:9}}><Action label="Envoyer par WhatsApp" onPress={()=>{void Linking.openURL('https://wa.me/?text='+encodeURIComponent(texte));}}/><Action secondaire label="Autre moyen" onPress={autre}/><Action secondaire label="Copier le lien" onPress={copier}/>
  {note?<Text selectable style={s.petit}>{note}</Text>:null}<Text style={s.petit}>Une seule réponse possible. Le lien expire après 7 jours. Votre solde n’est pas visible.</Text></View>;
}
/** Ouverture : les effets puis la liste, sans rien toucher. */
function Ouverture({pret,onFin}:{pret:boolean;onFin:()=>void}){
 const a=useRef(new Animated.Value(0)).current,[fini,setFini]=useState(false);
 useEffect(()=>{Animated.timing(a,{toValue:1,duration:1600,useNativeDriver:false}).start();const t=setTimeout(()=>setFini(true),2600);return()=>clearTimeout(t);},[]);
 useEffect(()=>{if(fini&&pret)onFin();},[fini,pret]);
 return <View testID="f4-validation-ouverture" style={[s.page,{justifyContent:'center',alignItems:'center',padding:24}]}>
  <Animated.Text style={{fontSize:64,fontWeight:'800',color:Colors.accent,opacity:a,transform:[{scale:a.interpolate({inputRange:[0,1],outputRange:[.5,1]})}]}}>F4</Animated.Text>
  <Animated.Text style={[u.section,{textAlign:'center',opacity:a}]}>Dessinons le futur de vos finances</Animated.Text>
  <Animated.View style={{height:3,borderRadius:3,backgroundColor:Colors.accent,marginTop:14,width:a.interpolate({inputRange:[0,1],outputRange:[0,160]})}}/>
 </View>;
}
function Fenetre({ligne,onGarder,onClose}:{ligne?:LigneReponse;onGarder:(l:LigneReponse)=>void;onClose:()=>void}){
 const [nom,setNom]=useState(ligne?.label||''),[q,setQ]=useState(String(ligne?.q??1).replace('.',',')),[pu,setPu]=useState(ligne?String(ligne.pu).replace('.',','):''),[n,setN]=useState(ligne?String(ligne.n):'');
 const ecrit=(x:number,d=100)=>x?String(Math.round(x*d)/d).replace('.',','):'';
 const champ=(label:string,v:string,change:(t:string)=>void,clavier:'default'|'decimal-pad'='decimal-pad')=><View style={{flex:1,minWidth:0,marginTop:10}}><Text style={s.petit}>{label}</Text><TextInput accessibilityLabel={label} value={v} onChangeText={change} keyboardType={clavier} maxLength={80} style={[u.champ,{minWidth:0,width:'100%'}]}/></View>;
 const valide=!!nom.trim()&&lire(q)>0&&lire(pu)>0&&Math.round(lire(n))>0;
 return <FeuilleSuivi titre={ligne?'Modifier la ligne':'Nouvelle ligne'} testID="f4-validation-ligne" onClose={onClose}>
  {champ('Nom',nom,setNom,'default')}
  <View style={{flexDirection:'row',gap:10}}>{champ('Quantité',q,t=>{setQ(t);setN(ecrit(lire(t)*lire(pu),1));})}{champ('Prix',pu,t=>{setPu(t);setN(ecrit((lire(q)||1)*lire(t),1));})}{champ('Montant',n,t=>{setN(t);const prix=lire(pu);if(lire(t)>0){if(prix>0)setQ(ecrit(lire(t)/prix,1000));else setPu(ecrit(lire(t)/(lire(q)||1)));}})}</View>
  <View style={{marginVertical:12}}><Action label="Garder la ligne" disabled={!valide} onPress={()=>onGarder({id:ligne?.id||'ajout-'+Date.now().toString(36),label:nom.trim(),q:lire(q),pu:lire(pu),n:Math.round(lire(n)),ok:true})}/></View>
 </FeuilleSuivi>;
}
/** Ce que voit la personne qui reçoit le lien. Ses coches sont gardées pendant la connexion. */
export default function ValidationRecue({token}:{token:string}){
 const cle='f4-validation-'+token.slice(0,12),brouillon=()=>{try{return JSON.parse(sessionStorage.getItem(cle)||'null');}catch{return null;}};
 const [info,setInfo]=useState<{state:string;title:string;from:string;lines:LigneValidation[]}>(),[erreur,setErreur]=useState(''),[ouvert,setOuvert]=useState(false);
 const [lignes,setLignes]=useState<LigneReponse[]>([]),[mot,setMot]=useState(''),[etape,setEtape]=useState<'liste'|'rapport'|'connexion'|'envoye'>('liste'),[edite,setEdite]=useState<string|null>();
 const [hydrate,setHydrate]=useState(useAppStore.persist.hasHydrated()),bound=useAppStore(x=>x.programmes.connect?.uid),session=useConnect(),envoi=useRef(false);
 useEffect(()=>{const fin=useAppStore.persist.onFinishHydration(()=>setHydrate(true));setHydrate(useAppStore.persist.hasHydrated());return fin;},[]);
 const charger=()=>{setErreur('');fetch('/api/connect',{method:'POST',headers:{'X-F4':'connect','Content-Type':'application/json'},body:JSON.stringify({type:'valread',token}),signal:AbortSignal.timeout(12000)})
  .then(async r=>{const d=await r.json();if(!r.ok){setErreur(d.error);return;}setInfo(d);if(d.state==='pending'){const b=brouillon();setLignes(b?.lignes||d.lines.map((l:LigneValidation)=>({...l,ok:false})));setMot(b?.mot||'');}})
  .catch(()=>setErreur('Impossible d’ouvrir la liste. Vérifiez la connexion.'));};
 useEffect(charger,[token]);
 useEffect(()=>{if(lignes.length)try{sessionStorage.setItem(cle,JSON.stringify({lignes,mot}));}catch{}},[lignes,mot]);
 const envoyer=async()=>{if(envoi.current)return;envoi.current=true;const ok=await send({type:'valanswer',token,lines:lignes,note:mot.trim()||undefined});envoi.current=false;if(ok){try{sessionStorage.removeItem(cle);}catch{}setEtape('envoye');}else setEtape(e=>e==='connexion'?'rapport':e);};
 // Après la connexion, la réponse part d’elle-même.
 useEffect(()=>{if(etape==='connexion'&&bound&&session.data&&!session.expired)void envoyer();},[etape,bound,session.data]);
 if(!ouvert)return <Ouverture pret={!!info||!!erreur} onFin={()=>setOuvert(true)}/>;
 const quitter=()=>{window.location.href=window.location.origin+window.location.pathname+'?f4';};
 const message=(t:string,d:string)=><View style={[s.page,{justifyContent:'center',padding:24,gap:14}]}><Text style={u.titre}>{t}</Text><Text style={u.meta}>{d}</Text>{erreur?<Action label="Réessayer" onPress={charger}/>:null}<Action secondaire label="Ouvrir mon F4" onPress={quitter}/></View>;
 if(erreur&&!info)return message('Liste indisponible',erreur);
 if(etape==='envoye')return message('Réponse envoyée',info!.from+' reçoit la liste et le rapport des écarts.');
 if(info!.state!=='pending')return message('Déjà répondu','Ce lien a déjà reçu sa réponse.');
 if(etape==='connexion'&&hydrate&&(!bound||session.expired||!session.data))return <InvitationLogin bound={!!bound} onBack={()=>setEtape('rapport')}/>;
 const coches=lignes.filter(l=>l.ok),valide=totalValidation(coches),tout=totalValidation(lignes);
 if(etape==='rapport')return <ScrollView style={s.page} contentContainerStyle={s.contenu}><Text style={u.titre}>Rapport des écarts</Text><Rapport envoyees={info!.lines} reponse={lignes}/>
  <TextInput accessibilityLabel="Un mot facultatif" placeholder="Un mot (facultatif)" placeholderTextColor={Colors.gray400} value={mot} onChangeText={setMot} maxLength={200} style={u.champ}/>
  {session.error?<Message erreur texte={session.error}/>:null}
  <Action label={session.busy?'Envoi…':'Valider et envoyer'} disabled={session.busy} onPress={()=>{if(bound&&session.data&&!session.expired)void envoyer();else{setEtape('connexion');if(bound&&!session.expired)void send({type:'sync'});}}}/><Action secondaire label="Revoir la liste" onPress={()=>setEtape('liste')}/></ScrollView>;
 if(etape==='connexion')return message('Connexion…','Vos coches et vos modifications sont gardées.');
 return <View testID="f4-validation" style={s.page}><ScrollView contentContainerStyle={s.contenu}>
  <Text style={u.titre}>{info!.title}</Text><Text style={s.petit}>De {info!.from} · cochez ce que vous validez, touchez une ligne pour la modifier. Aucun argent ne bouge.</Text>
  <View style={s.tete}><View><Text style={s.petit}>Validé</Text><Text style={s.gros}>{nombre(valide)} <Text style={{fontSize:14}}>/ {nombre(tout)}</Text></Text></View><View style={{alignItems:'flex-end'}}><Text style={s.petit}>{coches.length} / {lignes.length} validée{coches.length>1?'s':''}</Text><Text style={s.nom}>Écart {valide>totalValidation(info!.lines)?'+':''}{nombre(valide-totalValidation(info!.lines))}</Text></View></View>
  <View style={s.jauge}><View style={[s.plein,{width:`${tout?Math.round(100*valide/tout):0}%`}]}/></View>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter une ligne" onPress={()=>setEdite('')} style={s.ajout}><Text style={s.petit}>Ajouter une ligne</Text><Ionicons name="add" size={22} color={Colors.accent}/></TouchableOpacity>
  {lignes.map((l,i)=>{const g=titreGroupe(lignes,i,info!.lines);return <React.Fragment key={l.id}>{g?<Text style={s.groupe}>{g}</Text>:null}<View style={s.rang}>
   <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:l.ok}} aria-checked={l.ok} accessibilityLabel={'Valider '+l.label} onPress={()=>setLignes(lignes.map(x=>x.id===l.id?{...x,ok:!x.ok}:x))} style={[s.cercle,l.ok&&s.cercleOui]}>{l.ok?<Ionicons name="checkmark" size={18} color={Colors.canvas}/>:null}</TouchableOpacity>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Modifier '+l.label} onPress={()=>setEdite(l.id)} style={{flex:1}}><Text style={s.nom}>{l.label}</Text><Text style={s.petit}>{nombre(l.q)} × {nombre(l.pu)}{l.ok?' · Validé':''}{info!.lines.some(o=>o.id===l.id)?'':' · ajoutée'}</Text></TouchableOpacity>
   <Text style={s.montant}>{nombre(l.n)}</Text></View></React.Fragment>;})}
  </ScrollView><View style={s.pied}><Action label={coches.length?'Renvoyer':'Cochez au moins une ligne'} disabled={!coches.length} onPress={()=>setEtape('rapport')}/></View>
  {edite!==undefined&&edite!==null?<Fenetre ligne={lignes.find(l=>l.id===edite)} onClose={()=>setEdite(null)} onGarder={l=>{setLignes(lignes.some(x=>x.id===l.id)?lignes.map(x=>x.id===l.id?{...x,...l}:x):[...lignes,l]);setEdite(null);}}/>:null}
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:Colors.canvas},contenu:{padding:18,width:'100%',maxWidth:470,alignSelf:'center',gap:8},
 petit:{fontSize:12.5,color:Colors.inkSoft},nom:{fontSize:15,fontWeight:'600',color:Colors.ink},montant:{fontSize:15,fontWeight:'600',color:Colors.ink},gros:{fontSize:30,fontWeight:'600',color:Colors.accent},
 tete:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end',marginTop:8},jauge:{height:4,borderRadius:2,backgroundColor:'#1d374b'},plein:{height:4,borderRadius:2,backgroundColor:Colors.accent},
 ajout:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderWidth:1.5,borderColor:Colors.accent,borderRadius:19,minHeight:52,paddingHorizontal:16,marginVertical:8},
 rang:{flexDirection:'row',alignItems:'center',gap:12,minHeight:58,borderTopWidth:StyleSheet.hairlineWidth,borderColor:'#ffffff33'},
 cercle:{width:28,height:28,borderRadius:14,borderWidth:2,borderColor:'#47677f',alignItems:'center',justifyContent:'center'},cercleOui:{backgroundColor:Colors.positive,borderColor:Colors.positive},
 groupe:{fontSize:12,fontWeight:'700',color:Colors.accent,textTransform:'uppercase',marginTop:10},
 bilan:{flexDirection:'row',justifyContent:'space-between',minHeight:30,alignItems:'center'},pied:{padding:16,width:'100%',maxWidth:470,alignSelf:'center'},
});
