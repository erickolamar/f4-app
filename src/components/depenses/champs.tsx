import React,{useState} from 'react';
import {Text,TextInput,TouchableOpacity,View,StyleSheet} from 'react-native';
import {Colors} from '../../constants/theme';
import {lireCalcul} from '../../domain/langageSaisie';
import {montantComplet} from '../../domain/montants';

export const or=Colors.accent,encre=Colors.ink,doux=Colors.inkSoft,vert=Colors.positive;
export const st=StyleSheet.create({
 titre:{color:or,fontSize:13,fontWeight:'700',marginTop:10,marginBottom:4},
 texte:{color:encre,fontSize:15,lineHeight:22},note:{color:doux,fontSize:13,lineHeight:19,marginTop:4},
 rang:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:6},ligne:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,marginTop:8},
 puce:{minHeight:36,paddingHorizontal:12,borderRadius:18,borderWidth:1,borderColor:'#f1c77744',alignItems:'center',justifyContent:'center'},puceA:{backgroundColor:or,borderColor:or},
 champ:{minHeight:44,borderWidth:1,borderColor:'#f1c77744',borderRadius:12,paddingHorizontal:12,color:encre,fontSize:16},
 nombre:{minWidth:110,textAlign:'right',borderBottomWidth:1,borderColor:or,color:encre,fontSize:18,fontWeight:'700',paddingVertical:4},
 bouton:{minHeight:48,borderRadius:14,backgroundColor:or,alignItems:'center',justifyContent:'center',marginTop:14},boutonTexte:{color:Colors.black==='#FFFFFF'?'#03121f':'#03121f',fontSize:16,fontWeight:'700'},
 lien:{minHeight:36,justifyContent:'center'},lienTexte:{color:or,fontSize:14},
});
export const Puce=({texte,actif,onPress,label}:{texte:string;actif?:boolean;onPress:()=>void;label?:string})=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label||texte} accessibilityState={{selected:!!actif}} onPress={onPress} style={[st.puce,actif&&st.puceA]}><Text style={{color:actif?'#03121f':encre,fontSize:13,fontWeight:actif?'700':'400'}}>{texte}</Text></TouchableOpacity>;
export function Puces<T extends string>({valeur,choix,onChange}:{valeur:T;choix:[T,string][];onChange:(v:T)=>void}){return <View style={st.rang}>{choix.map(([v,l])=><Puce key={v} texte={l} actif={v===valeur} onPress={()=>onChange(v)}/>)}</View>;}
export const Bouton=({texte,onPress,inactif}:{texte:string;onPress:()=>void;inactif?:boolean})=><TouchableOpacity accessibilityRole="button" accessibilityLabel={texte} disabled={inactif} onPress={onPress} style={[st.bouton,inactif&&{opacity:.4}]}><Text style={st.boutonTexte}>{texte}</Text></TouchableOpacity>;
export const Lien=({texte,onPress,label}:{texte:string;onPress:()=>void;label?:string})=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label||texte} onPress={onPress} style={st.lien}><Text style={st.lienTexte}>{texte}</Text></TouchableOpacity>;
/** Montant saisi librement (300K et 1,5M compris), toujours réaffiché en entier. */
export function Montant({label,valeur,onChange}:{label:string;valeur:number;onChange:(n:number)=>void}){
 const [brut,setBrut]=useState<string>();
 return <View style={st.ligne}><Text style={st.texte}>{label}</Text><TextInput accessibilityLabel={label} inputMode="text" keyboardType="default" selectTextOnFocus style={st.nombre}
  value={brut??(valeur?montantComplet(valeur):'')} onChangeText={t=>{setBrut(t);let n=0;try{n=lireCalcul(t.replace(/(\d)[ \u00a0](?=\d)/g,'$1'));}catch{n=0;}onChange(n);}} onBlur={()=>setBrut(undefined)}/></View>;
}
export const Entier=({label,valeur,onChange}:{label:string;valeur:number;onChange:(n:number)=>void})=><View style={st.ligne}><Text style={st.texte}>{label}</Text><TextInput accessibilityLabel={label} inputMode="numeric" keyboardType="number-pad" selectTextOnFocus style={st.nombre} value={valeur?String(valeur):''} onChangeText={t=>onChange(Math.min(31,Number(t.replace(/\D/g,''))||0))}/></View>;
