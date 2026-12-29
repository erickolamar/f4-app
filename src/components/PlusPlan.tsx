/** Le « + » du Plan : il ouvre « Saisir », seule saisie de F4. Au retour, la ligne ajoutée est mise en évidence. */
import React,{useEffect,useRef} from 'react';
import {StyleSheet,Text,TouchableOpacity} from 'react-native';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';

const lignes=()=>{const s=useAppStore.getState();return [...s.charges,...s.engagements,...s.besoins,...s.entrees];};
export default function PlusPlan({onSaisir,saisieOuverte,onAjoute}:{onSaisir:()=>void;saisieOuverte:boolean;onAjoute:(nom:string)=>void}){
 const avant=useRef<Set<string>|undefined>(undefined);
 useEffect(()=>{if(saisieOuverte||!avant.current)return;const n=lignes().filter(x=>!avant.current!.has(x.id)).pop();avant.current=undefined;if(n)onAjoute(n.libelle);},[saisieOuverte]);
 return <TouchableOpacity testID="f4-add-expense-toggle" accessibilityRole="button" accessibilityLabel="Ajouter une dépense" activeOpacity={0.85} style={s.plus} onPress={()=>{avant.current=new Set(lignes().map(x=>x.id));onSaisir();}}><Text style={s.texte}>+</Text></TouchableOpacity>;
}
const s=StyleSheet.create({plus:{position:'absolute',right:16,bottom:14,width:54,height:54,borderRadius:27,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center',zIndex:3,elevation:8,shadowColor:'#000',shadowOpacity:.55,shadowRadius:12,shadowOffset:{width:0,height:8}},texte:{fontSize:30,lineHeight:34,color:Colors.canvas}});
