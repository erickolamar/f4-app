import React,{useId} from 'react';
import Svg,{Defs,LinearGradient,Stop,Rect} from 'react-native-svg';
import {StyleSheet} from 'react-native';
import {Colors,Shadow} from '../constants/theme';
/** ergo mobile: cartes partagées des dépenses ; palette F4, surfaces et montants lisibles. */
export const expenseList=StyleSheet.create({
 card:{minHeight:76,paddingHorizontal:14,paddingVertical:14,borderRadius:20,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,...Shadow.card},
 title:{fontSize:16,lineHeight:23,fontWeight:'600',color:Colors.ink},
 amount:{fontSize:18,lineHeight:25,fontWeight:'600',color:Colors.accent,fontVariant:['tabular-nums']},
 meta:{fontSize:14,lineHeight:20,color:Colors.inkSoft},
 badge:{backgroundColor:Colors.accent,borderRadius:7,paddingHorizontal:6,paddingVertical:2},
 badgeText:{fontSize:12,lineHeight:16,fontWeight:'700',color:Colors.canvas},
});

/** Dégradé commun au web et au natif, avec les couleurs déjà présentes dans F4. */
export function ExpenseSurface({solde=false}:{solde?:boolean}){const id='f4surface'+useId().replace(/[^a-z0-9]/gi,'');return <Svg pointerEvents="none" style={StyleSheet.absoluteFillObject} width="100%" height="100%"><Defs><LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="80%"><Stop offset="0%" stopColor={solde?Colors.darkSoft:Colors.gray200}/><Stop offset="55%" stopColor={solde?Colors.card:Colors.darkSoft}/><Stop offset="100%" stopColor={Colors.card}/></LinearGradient></Defs><Rect width="100%" height="100%" rx={solde?0:20} fill={'url(#'+id+')'}/></Svg>;}
