import CalendrierFocus from './CalendrierFocus';
import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import Svg,{Path,Line} from 'react-native-svg';
import {Colors} from '../constants/theme';
import type {ResultatsFinanciers} from '../domain/resultats';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {LienFiche} from './NavigationFiche';
/** Repères réels sous les cartes : trajectoire, écarts constatés et progrès, chacun ouvrant son détail. */
export default function ReperesFocus({r,onPlan,onProjection,onImprevus,onEconomies,onProgres,onExplorer,onProgrammes,programmes,avecProgres=true}:{avecProgres?:boolean;r:ResultatsFinanciers;onPlan:()=>void;onProjection:()=>void;onImprevus:()=>void;onEconomies:()=>void;onProgres:()=>void;onExplorer:()=>void;onProgrammes:()=>void;programmes:number}){
 const serie=r.diagnostic.serie,valeurs=serie.map(j=>j.solde),min=Math.min(0,...valeurs),max=Math.max(0,...valeurs),amplitude=Math.max(1,max-min),y=(v:number)=>74-(v-min)/amplitude*64;
 const trace=serie.map((j,i)=>(i?'L':'M')+(8+i/Math.max(1,serie.length-1)*304).toFixed(1)+','+y(j.solde).toFixed(1)).join(' ');
 return <View style={s.corps}>
  <View><View {...({dataSet:{f4repere:'carte'}} as object)}><LienFiche label="Tenue du plan" accessibilityLabel="Consulter la tenue du plan" detail={r.plan.conclusion} onPress={onPlan}/></View>
   <CalendrierFocus r={r}/>
   {serie.length>1?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir la trajectoire de mon solde" onPress={onProjection} style={s.trajectoire}>
    <Svg width="100%" height={84} viewBox="0 0 320 84" accessibilityLabel="Projection calculée du solde sur la période sélectionnée"><Line x1={8} x2={312} y1={y(0)} y2={y(0)} stroke={Colors.hairline} strokeWidth={1} strokeDasharray="3 4"/><Path d={trace} stroke={Colors.accent} strokeWidth={2.5} fill="none" strokeLinejoin="round"/></Svg>
    <View style={s.ligne}><Text style={s.meta}>Minimum prévu</Text><Text style={s.valeur}>{formatMontant(r.diagnostic.soldeMin)}</Text></View>
   </TouchableOpacity>:null}
  </View>
  <View style={s.section}><Text style={s.titre}>Les écarts constatés</Text><View style={s.duo}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Explorer les imprévus et économies" onPress={onImprevus} style={s.mesure}><Text style={s.meta}>Imprévus</Text><Text style={s.nombre}>{formatMontant(r.imprevus.ecarts.imprevusGlobaux)}</Text><Text style={s.meta}>Voir l’origine ›</Text></TouchableOpacity>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Détailler les économies confirmées" onPress={onEconomies} style={s.mesure}><Text style={s.meta}>Économies</Text><Text style={s.nombre}>{formatMontant(r.imprevus.ecarts.economiesConfirmees)}</Text><Text style={s.meta}>Voir les décisions ›</Text></TouchableOpacity>
  </View><Text style={s.date}>{formaterDate(r.imprevus.ecarts.debutISO)} → {formaterDate(r.imprevus.ecarts.finISO)}</Text></View>
  <View>{avecProgres?<LienFiche label="Mes progrès financiers" detail="Train de vie, épargne et investissements" onPress={onProgres}/>:null}{programmes>0?<LienFiche label="Mes programmes" detail={programmes+' projet(s) à suivre'} onPress={onProgrammes}/>:null}<LienFiche label="Comprendre ma situation" accessibilityLabel="Explorer les jours difficiles et les facteurs" detail="Dates difficiles, capacité à tenir et autres repères" onPress={onExplorer}/></View>
 </View>;
}
const s=StyleSheet.create({corps:{gap:20},section:{gap:12},titre:{fontSize:18,lineHeight:25,fontWeight:'600',color:Colors.ink},ligne:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},meta:{fontSize:14,lineHeight:21,color:Colors.inkSoft},date:{fontSize:12,lineHeight:18,color:Colors.inkMuted},valeur:{fontSize:16,lineHeight:23,fontWeight:'500',color:Colors.ink,flexShrink:1},trajectoire:{paddingTop:8,gap:4},duo:{flexDirection:'row',gap:12},mesure:{flex:1,minWidth:0,padding:14,gap:6,borderRadius:16,backgroundColor:Colors.card,minHeight:104},nombre:{fontSize:20,lineHeight:27,fontWeight:'600',color:Colors.ink}});
