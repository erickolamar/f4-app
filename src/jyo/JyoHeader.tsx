import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Colors } from '../constants/theme';
export default function JyoHeader({ onLogo, onSettings, outils }: { outils?:React.ReactNode; onLogo?:()=>void; onSettings?:()=>void; contexte?:{titre:string;onRetour:()=>void;onChoisir:()=>void} }) {
 return <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:10,backgroundColor:Colors.canvas,borderBottomWidth:1,borderBottomColor:Colors.hairline}}>
 <TouchableOpacity onPress={onLogo} accessibilityLabel="Accueil général"><Text style={{fontSize:30,fontWeight:'600',color:Colors.accent}}>F4</Text></TouchableOpacity>
 <Text style={{flex:1,marginLeft:14,color:Colors.inkSoft,fontSize:13}}>Dessinons le futur de vos finances.</Text>{outils}
 <TouchableOpacity onPress={onSettings} accessibilityLabel="Réglages"><Text style={{color:Colors.accent,fontSize:22}}>⚙</Text></TouchableOpacity></View>;
}
