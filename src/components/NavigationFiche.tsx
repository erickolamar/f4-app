import {TouchableDepense} from './ActionsDepense';
import type {CibleAjustement} from '../domain/exploration';
import Icone from './Icone';
import {iconeContexte} from './iconeContexte';
import React,{useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {Colors} from '../constants/theme';
export function LienFiche({label,detail,onPress,accessibilityLabel,cible}:{cible?:CibleAjustement;label:string;detail?:string;onPress:()=>void;accessibilityLabel?:string}){
 return <TouchableDepense cible={cible} accessibilityRole="button" accessibilityLabel={accessibilityLabel||label} onPress={onPress} testID="f4-navigation-card" style={s.lien}><Icone nom={iconeContexte(label)} decorative taille={22} couleur={Colors.accent}/><View style={{flex:1}}><Text style={s.texte}>{label}</Text>{detail?<Text style={s.detail}>{detail}</Text>:null}</View><Text style={s.chevron}>›</Text></TouchableDepense>;
}
export type FiltrePeriode='jour'|'semaine'|'mois'|'periode';
export function FiltreFiche({valeur,onChange,prefixe='Filtrer par'}:{valeur:FiltrePeriode;onChange:(v:FiltrePeriode)=>void;prefixe?:string}){
 const [ouvert,setOuvert]=useState(false),nom={jour:'Jour',semaine:'Semaine',mois:'Mois',periode:'Période'};
 return <View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Choisir la vue des mouvements" accessibilityState={{expanded:ouvert}} onPress={()=>setOuvert(!ouvert)} style={s.filtre}><Text style={s.detail}>Vue : {nom[valeur]} ⌄</Text></TouchableOpacity>{ouvert?<View style={s.choix}>{(['jour','semaine','mois','periode'] as const).map(v=><TouchableOpacity key={v} accessibilityRole="button" accessibilityLabel={prefixe+' '+v} accessibilityState={{selected:v===valeur}} aria-pressed={v===valeur} onPress={()=>{onChange(v);setOuvert(false);}} style={[s.option,v===valeur&&s.actif]}><Text style={s.texte}>{nom[v]}</Text></TouchableOpacity>)}</View>:null}</View>;
}
const s=StyleSheet.create({lien:{minHeight:56,paddingVertical:12,paddingHorizontal:12,marginVertical:4,borderWidth:1,borderColor:Colors.hairline,borderRadius:16,backgroundColor:Colors.darkSoft,flexDirection:'row',alignItems:'center',gap:12},texte:{fontSize:16,lineHeight:23,color:Colors.ink,fontWeight:'500'},detail:{fontSize:14,lineHeight:21,color:Colors.inkSoft},chevron:{fontSize:22,color:Colors.inkSoft},filtre:{minHeight:44,justifyContent:'center',alignSelf:'flex-start'},choix:{flexDirection:'row',flexWrap:'wrap',gap:8},option:{minHeight:48,paddingHorizontal:12,justifyContent:'center',borderRadius:16},actif:{backgroundColor:Colors.accentSoft}});
