import React from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {encre,or} from './champs';

/** Dans le parcours de départ : la place de la rubrique et le passage à la suivante. */
export interface Etape{rang:number;total:number;suite:()=>void;sur?:string;bouton?:string}
export default function EnteteRubrique({titre,etape,onRetour}:{titre:string;etape?:Etape;onRetour?:()=>void}){
 return <View style={{flexDirection:'row',alignItems:'center',padding:16,gap:12,borderBottomWidth:1,borderColor:'#f1c77755'}}>
  <View style={{flex:1,minWidth:0}}><Text style={{color:or,fontSize:12,fontWeight:'700',letterSpacing:.5}}>{etape?etape.sur||'MES SORTIES · '+etape.rang+' / '+etape.total:'MES INFORMATIONS'}</Text><Text style={{color:encre,fontSize:22,lineHeight:27,fontWeight:'700'}}>{titre}</Text></View>
  {onRetour?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" onPress={onRetour} style={{minHeight:44,paddingHorizontal:14,borderRadius:24,backgroundColor:'#2c2d26',justifyContent:'center'}}><Text style={{color:or,fontSize:14,fontWeight:'700'}}>Retour</Text></TouchableOpacity>:null}
  {etape?<TouchableOpacity accessibilityRole="button" accessibilityLabel={etape.bouton||'Continuer'} onPress={etape.suite} style={{minHeight:44,paddingHorizontal:14,borderRadius:24,backgroundColor:or,justifyContent:'center'}}><Text style={{color:'#03121f',fontSize:14,fontWeight:'700'}}>{etape.bouton||'Continuer ›'}</Text></TouchableOpacity>:null}
 </View>;
}
