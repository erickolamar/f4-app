import React from 'react';
import {Pressable,ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Colors} from '../constants/theme';
import Modal from '../jyo/FinancialModal';

export type Tuile={label:string;valeur:string;ton?:'or'|'blanc'|'bien'|'manque';onPress?:()=>void};
export const tons={or:Colors.accent,blanc:Colors.white,bien:Colors.positive,manque:Colors.negative};

/** Fiche montant depuis le bas : jamais d'une seule couleur, et au-delà de 4 lignes en 2 colonnes. */
export default function FeuilleTuiles({titre,tuiles,onClose,children}:{titre:string;tuiles:Tuile[];onClose:()=>void;children?:React.ReactNode}){
 const deux=tuiles.length>4;
 return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
  <View style={s.voile}><Pressable accessibilityLabel="Fermer" style={StyleSheet.absoluteFill} onPress={onClose}/>
   <View testID="f4-feuille-tuiles" style={s.feuille}>
    <View style={s.tete}><Text style={s.titre}>{titre}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la fiche" onPress={onClose} style={s.fermer}><Text style={{color:Colors.accent,fontSize:20}}>✕</Text></TouchableOpacity></View>
    <ScrollView contentContainerStyle={s.grille} {...({dataSet:{f4cascade:'1'}} as object)}>
     {tuiles.map((t,i)=><TouchableOpacity key={i} disabled={!t.onPress} accessibilityRole={t.onPress?'button':undefined} accessibilityLabel={t.label+' '+t.valeur} onPress={t.onPress} style={[s.tuile,deux?s.demie:s.pleine]}>
      <Text style={s.label}>{t.label}</Text><Text numberOfLines={2} style={[s.valeur,{color:tons[t.ton||'or']},!deux&&{textAlign:'right',flexShrink:1}]}>{t.valeur}</Text>
     </TouchableOpacity>)}
     {children}
    </ScrollView>
   </View>
  </View>
 </Modal>;
}
const s=StyleSheet.create({
 voile:{flex:1,justifyContent:'flex-end',backgroundColor:'#000000aa'},
 feuille:{width:'100%',maxWidth:480,alignSelf:'center',maxHeight:'82%',backgroundColor:Colors.darkSoft,borderTopLeftRadius:22,borderTopRightRadius:22,padding:16,paddingBottom:24},
 tete:{flexDirection:'row',alignItems:'center',marginBottom:8},titre:{flex:1,fontSize:19,fontWeight:'700',color:Colors.accent},fermer:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 grille:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:8},
 tuile:{borderWidth:1,borderColor:'#ffffff26',borderRadius:14,paddingHorizontal:14,paddingVertical:10,minHeight:52},
 pleine:{width:'100%',flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},demie:{width:'48.7%',gap:2},
 label:{fontSize:13,color:Colors.inkSoft},valeur:{fontSize:16,fontWeight:'700'},
});
