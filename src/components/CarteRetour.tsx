import React from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import type {lireRetour} from '../domain/course';

export type Retour=Extract<NonNullable<ReturnType<typeof lireRetour>>,{type:'course'}>;
export type ChoixRetour='cout'|'du'|'nouvelle'|undefined;
/** Ce que F4 fera, selon la phrase et le choix. */
export function decider(r:Retour,choix:ChoixRetour){
 const {c}=r;
 if(r.cout!==undefined&&r.rendu!==undefined)return {cout:r.cout,rendu:r.rendu};
 if(r.rendu!==undefined){if(r.rendu>=c.du)return {cout:c.cout,rendu:r.rendu};return choix==='cout'?{cout:c.cout+c.du-r.rendu,rendu:r.rendu}:choix==='du'?{cout:c.cout,rendu:r.rendu}:undefined;}
 return choix==='cout'?{cout:r.cout!,rendu:0}:undefined;
}
export default function CarteRetour({r,choix,onChoix}:{r:Retour;choix:ChoixRetour;onChoix:(c:ChoixRetour)=>void}){
 const {c}=r,d=decider(r,choix),f=(n:number)=>formatMontant(n).replace(/\s*FCFA$/,'');
 const reste=d?c.du-(d.cout-c.cout)-d.rendu:undefined;
 const option=(v:ChoixRetour,titre:string,detail:string)=><TouchableOpacity accessibilityRole="button" accessibilityState={{selected:choix===v}} onPress={()=>onChoix(v)} style={{flexDirection:'row',alignItems:'center',gap:10,padding:11,borderRadius:14,borderWidth:1,borderColor:choix===v?Colors.accent:Colors.hairline,backgroundColor:choix===v?'#f1c77718':Colors.darkSoft}}><Ionicons name={choix===v?'radio-button-on':'radio-button-off'} size={18} color={Colors.accent}/><View style={{flex:1}}><Text style={{color:Colors.ink,fontSize:14.5,fontWeight:'700'}}>{titre}</Text><Text style={{color:Colors.inkMuted,fontSize:12.5}}>{detail}</Text></View></TouchableOpacity>;
 const chiffre=(label:string,v:string)=><View style={{flex:1}}><Text style={{color:Colors.inkMuted,fontSize:12}}>{label}</Text><Text style={{color:Colors.ink,fontSize:17,fontWeight:'700'}}>{v}</Text></View>;
 return <View testID="f4-saisie-course" style={{borderRadius:18,padding:13,gap:10,backgroundColor:'#ffffff0d'}}>
  <Text style={{color:Colors.accent,fontSize:19,fontWeight:'700'}}>{c.objet} · {c.nom}</Text>
  <Text style={{color:Colors.inkMuted,fontSize:13}}>Remis {formatMontant(c.remis)} · prévu {formatMontant(c.cout)} · à rendre {formatMontant(c.du)}</Text>
  {r.rendu!==undefined&&r.cout===undefined&&r.rendu<c.du?<>{option('cout','La course a coûté '+f(c.cout+c.du-r.rendu),'La ligne est soldée.')}{option('du','Il me doit encore '+f(c.du-r.rendu),'La course reste à '+f(c.cout)+'.')}</>:null}
  {r.rendu===undefined?<>{option('cout','Corriger la course : '+f(r.cout!),c.remis>=r.cout!?c.nom+' doit rendre '+f(c.remis-r.cout!):'Vous devez '+f(r.cout!-c.remis)+' à '+c.nom)}{option('nouvelle','C’est une nouvelle dépense','La course en attente ne change pas.')}</>:null}
  {d?<View style={{flexDirection:'row',gap:8,paddingTop:4}}>{chiffre(d.cout!==c.cout?'Course '+f(c.cout)+' →':'Course',f(d.cout))}{chiffre('Vous recevez',f(d.rendu))}{chiffre(reste!<0?'Vous devez':'Reste à rendre',f(Math.abs(reste!)))}</View>:null}
 </View>;
}
