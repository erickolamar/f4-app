import React from 'react';
import {StyleSheet,Text,TouchableOpacity,View,useWindowDimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
export type OptionGrille=[string,keyof typeof Ionicons.glyphMap,()=>void];
/** Options sur deux colonnes, communes à Suivi et Rapports. */
export default function GrilleOptions({options}:{options:OptionGrille[]}){
 const etroit=useWindowDimensions().width<360;
 return <View style={s.grille}>{options.map(([label,icone,onPress],i)=><View key={label} style={[s.cellule,i===options.length-1&&i%2===0&&{width:'100%'}]}><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.option,etroit&&{gap:8,paddingHorizontal:9}]}><Ionicons name={icone} size={21} color={Colors.accent}/><Text style={[s.texte,etroit&&{fontSize:12.5}]}>{label}</Text></TouchableOpacity></View>)}</View>;
}
const s=StyleSheet.create({
 grille:{flexDirection:'row',flexWrap:'wrap',marginHorizontal:-4},cellule:{width:'50%',padding:4},
 option:{flexGrow:1,minHeight:60,flexDirection:'row',alignItems:'center',gap:10,paddingVertical:8,paddingLeft:12,paddingRight:10,borderRadius:14,backgroundColor:Colors.darkSoft},texte:{flex:1,fontSize:13.5,lineHeight:18,fontWeight:'600',color:Colors.ink}
});
