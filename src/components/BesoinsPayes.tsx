import React,{useState} from 'react';
import {StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {useAppStore,useRacineF4,type Besoin} from '../store/useAppStore';
import Modal from '../jyo/FinancialModal';
import {CadreListe,ListeEnregistree} from './ListeDepenses';
import {listeDuBesoin} from '../domain/validationGroupe';
import {sansMontant} from '../domain/aPlanifier';
import {formatMontant} from '../utils/finance';

/** Les besoins réglés restent consultables, repliés en bas : ils ne comptent plus dans le reste à payer. */
export default function BesoinsPayes(){
 const root=useRacineF4().getState();useAppStore();
 const [vu,setVu]=useState(false),[ouvert,setOuvert]=useState<string>();
 const payes=root.besoins.filter(b=>b.realise||b.montant<=0&&!sansMontant(root,'besoin',b)).map(b=>{
  const v=root.validations.filter(v=>!v.annulePar&&!v.annulationDe&&v.typeSource==='besoin'&&v.chargeId==='besoin:'+b.id),paye=v.reduce((n,x)=>n+x.montantReel,0),lignes=listeDuBesoin(root,b.id)?.lignes.length||0;
  return{b,montant:paye||b.montantInitial||b.montant,date:v.map(x=>x.date).sort().pop()?.slice(0,10),lignes};
 }).sort((x,y)=>(y.date||'').localeCompare(x.date||''));
 if(!payes.length)return null;
 const detail=({date,lignes,b}:{date?:string;lignes:number;b:Besoin})=>(date?'Payé le '+date.split('-').reverse().join('/'):b.realise?'Couvert':'Payé')+(lignes>1?' · '+lignes+' lignes':'');
 return <View testID="f4-besoins-payes" style={{marginTop:8}}>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Payés ('+payes.length+')'} accessibilityState={{expanded:vu}} onPress={()=>setVu(!vu)} style={s.tete}><View style={{flex:1}}><Text style={s.nom}>Payés ({payes.length})</Text><Text style={s.petit}>{formatMontant(payes.reduce((n,x)=>n+x.montant,0))}</Text></View><Ionicons name={vu?'chevron-up':'chevron-down'} size={18} color={Colors.inkSoft}/></TouchableOpacity>
  {vu?payes.map(x=><TouchableOpacity key={x.b.id} testID="f4-besoin-paye" accessibilityRole="button" accessibilityLabel={x.b.libelle} disabled={!x.lignes} onPress={()=>setOuvert(x.b.id)} style={s.rang}><View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={s.nom}>{x.b.libelle}</Text><Text style={[s.petit,{color:Colors.positive}]}>{detail(x)}</Text></View><Text style={s.montant}>{formatMontant(x.montant)}{x.lignes?' ›':''}</Text></TouchableOpacity>):null}
  {ouvert?<Modal visible animationType="slide" onRequestClose={()=>setOuvert(undefined)}><CadreListe><ListeEnregistree contexte="personnel" cible={{posteId:ouvert}} onClose={()=>setOuvert(undefined)}/></CadreListe></Modal>:null}
 </View>;
}
const s=StyleSheet.create({
 tete:{flexDirection:'row',alignItems:'center',minHeight:52},rang:{flexDirection:'row',alignItems:'center',gap:12,minHeight:56,borderTopWidth:StyleSheet.hairlineWidth,borderColor:'#ffffff33'},
 nom:{fontSize:15,fontWeight:'600',color:Colors.ink},petit:{fontSize:12.5,color:Colors.inkSoft},montant:{fontSize:15,fontWeight:'600',color:Colors.inkSoft},
});
