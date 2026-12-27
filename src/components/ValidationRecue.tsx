import React,{useEffect,useRef,useState} from 'react';
import {Animated,ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import {useClavierLeve} from '../hooks/useClavierSaisie';
import {Action,u} from '../programmes/ui';
import FeuilleSuivi from './FeuilleSuivi';
import FondListe from './FondListe';
import {Discret,EcrireLigne,EnTete,FeuilleLigne,PlusListe,Totaux,nouvelleLigne,stylesListe as l} from './ListeDepenses';
import {Envoyer,Rapport,lienReponse,nomLocal} from './ValidationListe';
import {codeReponse,lireDemande,recevoirReponse} from '../domain/lienListe';
import {titreGroupe,totalValidation,type LigneReponse} from '../domain/validationListe';

const nombre=(n:number)=>String(Math.round(n*1000)/1000).replace(/\B(?=(\d{3})+(?!\d))/g,' ').replace('.',',');
const quitter=()=>{window.location.href=window.location.origin+window.location.pathname+'?f4';};
function Message({titre,detail,children}:{titre:string;detail:string;children?:React.ReactNode}){
 return <View style={[s.page,{justifyContent:'center',padding:24,gap:14}]}><Text style={u.titre}>{titre}</Text><Text style={u.meta}>{detail}</Text>{children}<Action secondaire label="Ouvrir mon F4" onPress={quitter}/></View>;
}
/** Ouverture : les effets puis la liste, sans rien toucher. */
function Ouverture({onFin}:{onFin:()=>void}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(a,{toValue:1,duration:1600,useNativeDriver:false}).start();const t=setTimeout(onFin,2600);return()=>clearTimeout(t);},[]);
 return <View testID="f4-validation-ouverture" style={[s.page,{justifyContent:'center',alignItems:'center',padding:24}]}>
  <Animated.Text style={{fontSize:64,fontWeight:'800',color:Colors.accent,opacity:a,transform:[{scale:a.interpolate({inputRange:[0,1],outputRange:[.5,1]})}]}}>F4</Animated.Text>
  <Animated.Text style={[u.section,{textAlign:'center',opacity:a}]}>Dessinons le futur de vos finances</Animated.Text>
  <Animated.View style={{height:3,borderRadius:3,backgroundColor:Colors.accent,marginTop:14,width:a.interpolate({inputRange:[0,1],outputRange:[0,160]})}}/>
 </View>;
}
/** Ce que voit la personne qui reçoit le lien : la même liste que dans F4. Ses coches sont gardées sur son téléphone. */
export default function ValidationRecue({token}:{token:string}){
 const [demande]=useState(()=>lireDemande(token)),cle='f4-validation-'+(demande?.k||'');
 const [brouillon]=useState<{lignes?:LigneReponse[];mot?:string}|null>(()=>{try{return JSON.parse(sessionStorage.getItem(cle)||'null');}catch{return null;}});
 const [lignes,setLignes]=useState<LigneReponse[]>(()=>brouillon?.lignes||demande?.lignes.map(x=>({...x,ok:false}))||[]),[mot,setMot]=useState(brouillon?.mot||'');
 const [ouvert,setOuvert]=useState(false),[feuille,setFeuille]=useState<'rapport'|'envoi'>(),[edite,setEdite]=useState<string>(),[saisie,setSaisie]=useState(false),[avis,setAvis]=useState('');
 const champ=useRef<TextInput>(null),leve=useClavierLeve(),root=useAppStore.getState();
 useEffect(()=>{if(lignes.length)try{sessionStorage.setItem(cle,JSON.stringify({lignes,mot}));}catch{}},[lignes,mot]);
 useEffect(()=>{if(typeof document==='undefined')return;const c=document.createElement('style');c.textContent='input:focus,textarea:focus{outline:none}';document.head.appendChild(c);return()=>c.remove();},[]);
 if(!demande)return <Message titre="Liste indisponible" detail="Ce lien est incomplet. Demandez qu’on vous le renvoie en entier."/>;
 if(!ouvert)return <Ouverture onFin={()=>setOuvert(true)}/>;
 const coches=lignes.filter(x=>x.ok),valide=totalValidation(coches),tout=totalValidation(lignes),editee=lignes.find(x=>x.id===edite),rang=editee?lignes.indexOf(editee):-1;
 const url=lienReponse(codeReponse({k:demande.k,par:nomLocal(),mot:mot.trim()||undefined,lignes}));
 const libelle='Renvoyer · '+nombre(valide),renvoyer=()=>setFeuille('rapport');
 return <View testID="f4-validation" style={s.page}>
  <FondListe bas={!leve}/>
  <EnTete titre={demande.titre} onClose={quitter}/>
  <View style={l.haut}>
   <Totaux court={leve} gauche="Validé" montant={valide} sur={tout} droite={<>{coches.length} / {lignes.length} validée{coches.length>1?'s':''}</>} fort={'De '+demande.de} part={tout?valide/tout:0}/>
   <EcrireLigne repliee={!saisie} onOuvrir={()=>setSaisie(true)} onReplier={()=>setSaisie(false)} champ={champ} titre="" connues={[]} indication="Ajouter une ligne" onVide={()=>champ.current?.blur()} onManque={setAvis} onAjouter={x=>{const y=nouvelleLigne(x,[],root);setAvis('');setLignes(v=>[...v,{id:'ajout-'+y.id,label:y.libelle,q:y.quantite,pu:y.prix,n:Math.round(y.montant),ok:true}]);}}/>
   {avis?<Text style={[l.petit,{color:Colors.negative}]}>{avis}</Text>:null}
  </View>
  <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{flex:1}} contentContainerStyle={[l.lignes,!saisie&&l.sousPlus]}>{lignes.map((x,i)=>{const g=titreGroupe(lignes,i,demande.lignes),ajoutee=!demande.lignes.some(o=>o.id===x.id);return <React.Fragment key={x.id}>{g?<Text style={s.groupe}>{g}</Text>:null}<View testID="f4-liste-ligne" style={[l.rang,(!i||!!g)&&{borderTopWidth:0}]}>
    <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:x.ok}} aria-checked={x.ok} accessibilityLabel={'Valider '+x.label} onPress={()=>setLignes(v=>v.map(y=>y.id===x.id?{...y,ok:!y.ok}:y))} style={l.cercleZone}><View style={[l.cercle,x.ok&&l.cercleFini]}>{x.ok?<Ionicons name="checkmark" size={18} color={Colors.canvas}/>:null}</View></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Modifier '+x.label} onPress={()=>setEdite(x.id)} style={l.ligne}><View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={l.nom}>{x.label}</Text><Text style={l.petit}>{x.ok?'Validé':'À valider'}{x.q!==1?' · '+nombre(x.q)+' × '+nombre(x.pu):''}{ajoutee?' · ajoutée':''}</Text></View></TouchableOpacity>
    <Text style={l.montant}>{nombre(x.n)}</Text></View></React.Fragment>;})}</ScrollView>
  {saisie?null:<PlusListe onPress={()=>{champ.current?.focus();setSaisie(true);}}/>}
  <View style={[l.pied,leve&&l.piedDiscret]}>{!coches.length?null:leve?<Discret label={libelle} onPress={renvoyer}/>:<Action label={libelle} onPress={renvoyer}/>}</View>
  {editee?<FeuilleLigne key={edite} simple garde={demande.lignes.some(o=>o.id===editee.id)} ligne={{id:editee.id,libelle:editee.label,quantite:editee.q,prix:editee.pu,montant:editee.n}} rang={rang+1} titre={demande.titre} connues={[]} prevues={[]} root={root} onChange={y=>setLignes(v=>v.map(z=>z.id===y.id?{...z,label:y.libelle,q:y.quantite,pu:y.prix,n:Math.max(1,Math.round(y.montant))}:z))} onSupprimer={()=>setLignes(v=>v.filter(y=>y.id!==editee.id))} onClose={()=>setEdite(undefined)}/>:null}
  {feuille==='rapport'?<FeuilleSuivi titre="Rapport des écarts" testID="f4-validation-rapport-feuille" onClose={()=>setFeuille(undefined)}><View style={{gap:8,paddingBottom:8}}><Rapport envoyees={demande.lignes} reponse={lignes}/><TextInput accessibilityLabel="Un mot facultatif" placeholder="Un mot (facultatif)" placeholderTextColor={Colors.gray400} value={mot} onChangeText={setMot} maxLength={200} style={u.champ}/><Action label="Valider et envoyer" onPress={()=>setFeuille('envoi')}/><Action secondaire label="Revoir la liste" onPress={()=>setFeuille(undefined)}/></View></FeuilleSuivi>:null}
  {feuille==='envoi'?<FeuilleSuivi titre="Envoyer la réponse" testID="f4-validation-envoi" onClose={()=>setFeuille(undefined)}><View style={{paddingBottom:8}}><Envoyer url={url} texte={'Ma réponse à « '+demande.titre+' » : '+url} copie="Copier la réponse"/></View></FeuilleSuivi>:null}
 </View>;
}
/** Lien de réponse ouvert directement : il rejoint la liste si elle est dans ce F4. */
export function ReponseRecue({message}:{message:string}){
 const [hydrate,setHydrate]=useState(useAppStore.persist.hasHydrated()),[resultat,setResultat]=useState<string>(),[copie,setCopie]=useState('');
 useEffect(()=>{const fin=useAppStore.persist.onFinishHydration(()=>setHydrate(true));setHydrate(useAppStore.persist.hasHydrated());return fin;},[]);
 useEffect(()=>{if(!hydrate||resultat!==undefined)return;try{const x=useAppStore.getState(),r=recevoirReponse(x.validationsListes,message);x.suivreValidation(r.cle,r.suivi);setResultat('');}catch(e){setResultat((e as Error).message);}},[hydrate]);
 if(resultat===undefined)return <View style={s.page}/>;
 if(!resultat)return <Message titre="Réponse reçue" detail="Ouvrez votre liste : le rapport des écarts vous attend."/>;
 return <Message titre="À coller dans votre F4" detail="La liste n’est pas ici, ou a déjà sa réponse. Copiez la réponse, ouvrez votre F4 puis la liste, et touchez « Coller la réponse »."><Action label={copie||'Copier la réponse'} onPress={async()=>{try{await navigator.clipboard.writeText(window.location.href);setCopie('Copiée');}catch{setCopie(window.location.href);}}}/></Message>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:Colors.canvas,width:'100%'},
 groupe:{fontSize:12,fontWeight:'700',color:Colors.accent,textTransform:'uppercase',marginTop:10},
});
