/** Prise en main après le premier parcours : suivre le plan, fenêtre par fenêtre. */
import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {Colors} from '../constants/theme';
import type {Phase} from './NavigationF4';

const CLE='f4-guide-v1';
export function demanderGuide(){try{if(!globalThis.localStorage?.getItem(CLE))globalThis.localStorage?.setItem(CLE,'a-voir');}catch{/* sans stockage, pas de guide */}}
export function guideAVoir(){try{return globalThis.localStorage?.getItem(CLE)==='a-voir';}catch{return false;}}
const terminerGuide=()=>{try{globalThis.localStorage?.setItem(CLE,'vu');}catch{/* rien à retenir */}};

const ETAPES:{phase:Phase;place:number;titre:string;texte:string}[]=[
 {phase:'home',place:0,titre:'Focus',texte:'Votre point du jour : la tenue du plan et ce qui demande votre attention.'},
 {phase:'consultation',place:1,titre:'Plan',texte:'Ce qui reste à payer et jusqu’à quand vous êtes couvert. S’il manque de l’argent, touchez « Que faire ? ».'},
 {phase:'consultation',place:2,titre:'Saisir',texte:'Le bouton + : notez chaque paiement au moment où vous le faites. C’est lui qui garde le plan juste.'},
 {phase:'analyse',place:3,titre:'Suivi',texte:'Historique : ce que vous avez réellement payé et reçu. Prévision : ce qui arrive.'},
 {phase:'ajustement',place:4,titre:'Rapports',texte:'Le bilan de la période, pour voir ce qui a changé.'},
];

export default function GuidePrise({onAller,bas,onFin}:{onAller:(p:Phase)=>void;bas:number;onFin:()=>void}){
 const [i,setI]=useState(0),e=ETAPES[i],dernier=i===ETAPES.length-1;
 useEffect(()=>{onAller(e.phase);},[i]);
 const finir=()=>{terminerGuide();onAller('home');onFin();};
 return <View style={{position:'absolute',left:0,right:0,top:0,bottom:0,justifyContent:'flex-end',backgroundColor:'rgba(2,10,20,0.45)'}}>
  <View accessibilityRole="summary" style={{margin:12,marginBottom:bas,alignSelf:'center',width:'94%',maxWidth:420,borderWidth:1,borderColor:Colors.accent,borderRadius:18,backgroundColor:Colors.card,padding:16,gap:10}}>
   <Text style={{color:Colors.inkMuted,fontSize:12}}>PRISE EN MAIN · {i+1} / {ETAPES.length}</Text>
   <Text style={{color:Colors.accent,fontSize:20,fontWeight:'700'}}>{e.titre}</Text>
   <Text style={{color:Colors.ink,fontSize:15,lineHeight:21}}>{e.texte}</Text>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
    <TouchableOpacity accessibilityRole="button" onPress={finir} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:Colors.inkMuted}}>{dernier?' ':'Passer'}</Text></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" onPress={dernier?finir:()=>setI(i+1)} style={{minHeight:44,paddingHorizontal:24,borderRadius:12,justifyContent:'center',backgroundColor:Colors.accent}}><Text style={{color:Colors.dark,fontWeight:'700'}}>{dernier?'Commencer':'Suivant'}</Text></TouchableOpacity>
   </View>
  </View>
  <View pointerEvents="none" style={{position:'absolute',bottom:bas-22,left:(e.place*20+7)+'%' as any,width:'6%',height:4,borderRadius:2,backgroundColor:Colors.accent}}/>
 </View>;
}
