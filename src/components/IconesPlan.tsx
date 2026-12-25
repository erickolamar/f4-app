import React,{useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import Svg,{Circle,Path,Rect} from 'react-native-svg';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import Modal from '../jyo/FinancialModal';
import FeuilleTuiles,{type Tuile} from './FeuilleTuiles';
import FeuilleDeRoute from './FeuilleDeRoute';
import type {RubriqueFinanciere} from './DossierFinancier';
import {demanderOptionPlan} from './optionsPlan';

const noms=(l:{libelle:string}[])=>l.length?l.slice(0,2).map(x=>x.libelle).join(', ')+(l.length>2?'…':''):'aucune ligne';
const trait={width:22,height:22,viewBox:'0 0 24 24',fill:'none',stroke:Colors.accent,strokeWidth:1.8,strokeLinecap:'round' as const,strokeLinejoin:'round' as const};
const bouton={width:44,height:44,borderRadius:22,alignItems:'center' as const,justifyContent:'center' as const};
/** Les deux icônes de la première ligne du Plan : plan de dépense global et feuille de route. */
export default function IconesPlan({onRubrique}:{onRubrique:(r:RubriqueFinanciere)=>void}){
 const store=useAppStore(),[plan,setPlan]=useState(false),[route,setRoute]=useState(false);
 const aller=(r:RubriqueFinanciere)=>()=>{setPlan(false);onRubrique(r);};
 const option=(o:Parameters<typeof demanderOptionPlan>[0])=>()=>{setPlan(false);demanderOptionPlan(o);};
 const tuiles:Tuile[]=[
  {label:'Charges',valeur:noms(store.charges),ton:'or',onPress:aller('CHARGES')},
  {label:'Engagements',valeur:noms(store.engagements),ton:'blanc',onPress:aller('ENGAGEMENT')},
  {label:'Besoins',valeur:noms(store.besoins),ton:'bien',onPress:aller('BESOINS')},
  {label:'Épargne',valeur:'Voir ›',ton:'or',onPress:aller('EPARGNE')},
  {label:'Rapport de la période',valeur:'Voir ›',ton:'blanc',onPress:option('rapport')},
  {label:'Écarts non justifiés',valeur:'Vérifier ›',ton:'manque',onPress:option('ecarts')},
 ];
 return <>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Plan de dépense global" onPress={()=>setPlan(true)} style={bouton}><Svg {...trait}><Rect x={4} y={3} width={16} height={18} rx={2}/><Path d="M8 8h8M8 12h8M8 16h5"/></Svg></TouchableOpacity>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Feuille de route" onPress={()=>setRoute(true)} style={bouton}><Svg {...trait}><Circle cx={6} cy={19} r={2.5}/><Circle cx={18} cy={5} r={2.5}/><Path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5"/></Svg></TouchableOpacity>
  {plan?<FeuilleTuiles titre="Plan de dépense global" tuiles={tuiles} onClose={()=>setPlan(false)}/>:null}
  {route?<Modal visible animationType="slide" onRequestClose={()=>setRoute(false)}><View style={{flex:1,backgroundColor:Colors.canvas}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la feuille de route" onPress={()=>setRoute(false)} style={[bouton,{alignSelf:'flex-end'}]}><Text style={{color:Colors.accent,fontSize:20}}>✕</Text></TouchableOpacity><FeuilleDeRoute onTerminer={()=>setRoute(false)}/></View></Modal>:null}
 </>;
}
