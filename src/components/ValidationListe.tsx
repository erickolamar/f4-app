import React,{useState} from 'react';
import {Linking,StyleSheet,Text,TextInput,View} from 'react-native';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import {Action,u} from '../programmes/ui';
import FeuilleSuivi from './FeuilleSuivi';
import {codeDemande,lireReponse,recevoirReponse} from '../domain/lienListe';
import {ecartsValidation,totalValidation,type LigneReponse,type LigneValidation} from '../domain/validationListe';

const nombre=(n:number)=>String(Math.round(n*1000)/1000).replace(/\B(?=(\d{3})+(?!\d))/g,' ').replace('.',',');
export const lienValidation=(code:string)=>window.location.origin+'/#validation='+code;
export const lienReponse=(code:string)=>window.location.origin+'/#reponse='+code;
export const jetonValidation=()=>typeof window!=='undefined'&&window.location?.hash.startsWith('#validation=')?window.location.hash.slice(12):'';
export const jetonReponse=()=>typeof window!=='undefined'&&window.location?.hash.startsWith('#reponse=')?window.location.hash:'';

export function Rapport({envoyees,reponse,mot,besoins}:{envoyees:LigneValidation[];reponse:LigneReponse[];mot?:string;besoins?:boolean}){
 const e=ecartsValidation(envoyees,reponse),avant=totalValidation(envoyees),apres=totalValidation(reponse.filter(l=>l.ok));
 return <View testID="f4-validation-rapport">{mot?<Text style={[s.petit,{marginBottom:8}]}>« {mot} »</Text>:null}
  {e.length?e.map(x=><View key={x.id} style={s.rang}><View style={{flex:1}}><Text style={s.nom}>{x.label}</Text><Text style={[s.petit,{color:x.sorte==='Ajoutée'?Colors.positive:'#f0a35e'}]}>{x.sorte}</Text><Text style={s.petit}>{x.detail}{besoins&&x.sorte==='Non validée'?' · le besoin reste inchangé':besoins&&x.sorte==='Ajoutée'?' · deviendra un nouveau besoin':''}</Text></View></View>):<Text style={s.nom}>Aucun écart.</Text>}
  <View style={{marginVertical:12}}>{([['Liste envoyée',avant],['Liste validée',apres],['Écart',apres-avant]] as const).map(([l,n])=><View key={l} style={s.bilan}><Text style={s.nom}>{l}</Text><Text style={s.montant}>{n>0&&l==='Écart'?'+':''}{nombre(n)}</Text></View>)}</View></View>;
}
const prenom=()=>{try{const e=JSON.parse(localStorage.getItem('f4-entree-v1')||'{}'),c=JSON.parse(localStorage.getItem('f4-compte-v1')||'{}');return String(e.prenom||c.nom||'');}catch{return '';}};
export const nouveauJeton=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');

/** Envoyer un lien, dans un sens comme dans l’autre. */
export function Envoyer({url,texte,copie,onPartage}:{url:string;texte:string;copie:string;onPartage?:()=>void}){
 const [note,setNote]=useState('');
 const copier=async()=>{onPartage?.();try{await navigator.clipboard.writeText(texte);setNote('Copié.');}catch{setNote(texte);}};
 const autre=async()=>{if(!navigator.share)return copier();onPartage?.();try{await navigator.share({text:texte});}catch{}};
 return <View testID="f4-envoyer" {...({dataSet:{lien:url}} as object)} style={{gap:9}}><Action label="Envoyer par WhatsApp" onPress={()=>{onPartage?.();void Linking.openURL('https://wa.me/?text='+encodeURIComponent(texte));}}/><Action secondaire label="Autre moyen" onPress={autre}/><Action secondaire label={copie} onPress={copier}/>
  {note?<Text selectable style={s.petit}>{note}</Text>:null}</View>;
}
export function PartagerLien({token,titre,lignes,onPartage}:{token:string;titre:string;lignes:LigneValidation[];onPartage?:()=>void}){
 const url=lienValidation(codeDemande({k:token,titre,de:prenom(),lignes}));
 return <View style={{gap:9}}><Envoyer url={url} texte={'Validez ma liste « '+titre+' » dans F4 : '+url} copie="Copier le lien" onPartage={onPartage}/><Text style={s.petit}>La première réponse collée compte. Votre solde n’est pas visible.</Text></View>;
}
export const nomLocal=prenom;
/** Coller le message reçu : la réponse rejoint la liste qui l’attend. */
export function CollerReponse({cle,onClose}:{cle:string;onClose:()=>void}){
 const [t,setT]=useState(''),[erreur,setErreur]=useState('');
 const coller=(message:string)=>{try{const s=useAppStore.getState(),r=recevoirReponse(s.validationsListes,message,cle);onClose();s.suivreValidation(r.cle,r.suivi);}catch(e){setErreur((e as Error).message);}};
 return <FeuilleSuivi titre="Coller la réponse" testID="f4-coller-reponse" onClose={onClose}><View style={{gap:9,paddingBottom:8}}><TextInput accessibilityLabel="Réponse reçue" multiline value={t} onChangeText={v=>{setT(v);setErreur('');if(lireReponse(v))coller(v);}} placeholder="Collez ici le message reçu" placeholderTextColor={Colors.gray400} style={[u.champ,{height:90,textAlignVertical:'top'}]}/>{erreur?<Text style={[s.petit,{color:Colors.negative}]}>{erreur}</Text>:null}<Action label="Coller" disabled={!t.trim()} onPress={()=>coller(t)}/></View></FeuilleSuivi>;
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
