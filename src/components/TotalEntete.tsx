import React from 'react';
import {StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Colors} from '../constants/theme';
/** Version hors web : le total occupe la première ligne du Suivi. */
export default function TotalEntete({nom,montant,positif,onPress}:{nom:string;montant:string;positif:boolean;onPress:()=>void}){
 return <View style={{alignItems:'center'}}><TouchableOpacity testID="f4-suivi-total" accessibilityRole="button" accessibilityLabel={nom+' : '+montant+'. Voir le détail'} onPress={onPress} style={s.total}><Text style={s.nom}>{nom}</Text><Text style={[s.montant,positif&&{color:Colors.positive}]}>{montant}</Text></TouchableOpacity></View>;
}
const s=StyleSheet.create({total:{alignItems:'center',minHeight:44,justifyContent:'center'},nom:{fontSize:12,color:Colors.inkMuted},montant:{fontSize:18,fontWeight:'700',color:Colors.accent}});
