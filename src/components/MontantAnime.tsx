import React,{useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,StyleSheet,Text,View,type TextProps} from 'react-native';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';

type Props=TextProps&{valeur:number;identite?:string;actif?:boolean;format?:(n:number)=>string};
/** Présentation uniquement : la valeur enregistrée ne passe jamais par le compteur. */
export default function MontantAnime({valeur,identite='',actif=true,format=formatMontant,children,style,...props}:Props){
 const cible=valeur;
 const [affiche,setAffiche]=useState(cible),[reduit,setReduit]=useState(true);
 const courant=useRef(cible),precedent=useRef(identite);
 useEffect(()=>{let present=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(present)setReduit(v);}).catch(()=>{});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduit);return()=>{present=false;sub.remove();};},[]);
 useEffect(()=>{
  const depart=courant.current,changementContexte=precedent.current!==identite;precedent.current=identite;
  if(!Number.isFinite(cible)||!Number.isFinite(depart)||reduit||!actif||changementContexte||depart===cible){courant.current=cible;setAffiche(cible);return;}
  let frame=0,debut:number|undefined,derniereImage=0;
  const avancer=(maintenant:number)=>{debut??=maintenant;const p=Math.min(1,(maintenant-debut)/420),n=Math.round(depart+(cible-depart)*(1-Math.pow(1-p,3)));if(p===1||maintenant-derniereImage>=32){courant.current=p===1?cible:n;setAffiche(courant.current);derniereImage=maintenant;}if(p<1)frame=requestAnimationFrame(avancer);};
  frame=requestAnimationFrame(avancer);return()=>cancelAnimationFrame(frame);
 },[cible,identite,actif,reduit]);
 // Une autre période ou un autre compte affiche immédiatement son propre montant.
 const nombre=precedent.current===identite?affiche:cible;
 return <Text {...props} accessibilityLabel={props.accessibilityLabel||(Number.isFinite(cible)?format(cible):'Montant indisponible')} style={[{fontVariant:['tabular-nums']},style]}>{Number.isFinite(nombre)?format(nombre):'—'}{children}</Text>;
}

/** Adaptateur strict pour les fiches existantes : aucun pourcentage, date ou texte n'est animé. */
export function TexteMontantAnime({valeur,identite,actif,...props}:TextProps&{valeur:string;identite?:string;actif?:boolean}){
 const match=valeur.trim().match(/^([+−-]?\s*\d[\d\s\u00a0\u202f]*(?:[.,]\d{1,2})?)(\s*FCFA)?$/);
 if(!match)return <Text {...props}>{valeur}</Text>;
 const n=Number(match[1].replace(/[\s\u00a0\u202f]/g,'').replace('−','-').replace(',','.'));
 if(!Number.isFinite(n))return <Text {...props}>{valeur}</Text>;
 const format=(v:number)=>(match[1].trim().startsWith('+')&&v>=0?'+ ':'')+Math.round(v).toLocaleString('fr-FR')+(match[2]?' FCFA':'');
 return <MontantAnime {...props} valeur={n} identite={identite} actif={actif} format={format}/>;
}

/** Un seul repère au-dessus d'une liste, calculé sur la sélection entière, jamais sa page. */
export function MontantListe({valeur,label,identite,couleur=Colors.ink}:{valeur:number;label:string;identite?:string;couleur?:string}){
 return <View testID="f4-list-summary" style={s.resume}><Text style={s.label}>{label}</Text><MontantAnime testID="f4-list-total" valeur={valeur} identite={identite} style={[s.total,{color:couleur}]}/></View>;
}
const s=StyleSheet.create({resume:{gap:3,paddingVertical:4},label:{fontSize:13,lineHeight:19,color:Colors.inkSoft},total:{fontSize:34,lineHeight:43,fontWeight:'600',letterSpacing:-.8,color:Colors.ink,flexShrink:1}});
