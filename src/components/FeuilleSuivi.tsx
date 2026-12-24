import React,{useState} from 'react';
import {Platform,Pressable,ScrollView,StyleSheet,Text,TouchableOpacity,View,useWindowDimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Modal from '../jyo/FinancialModal';
import {Colors} from '../constants/theme';
// Sur le web, le socle JYO fournit déjà la surface, le défilement et les zones sûres.
/** Feuille basse de la fenêtre Suivi : poignée, titre, contenu, fermeture au toucher extérieur. */
/** `part` limite la hauteur à une fraction de l’écran : l’en-tête et `fixe` restent en place, seul le contenu défile. */
export default function FeuilleSuivi({titre,detail,testID,onClose,onRetour,children,fixe,pied,actions,part,plein=false}:{titre:string;detail?:string;testID:string;onClose:()=>void;onRetour?:()=>void;children:React.ReactNode;pied?:React.ReactNode;fixe?:React.ReactNode;actions?:React.ReactNode;part?:number;plein?:boolean}){
 const [tete,setTete]=useState(0);
 const insets=useSafeAreaInsets(),{height}=useWindowDimensions();
 return <Modal visible transparent animationType="slide" onRequestClose={onRetour||onClose}>
  <View testID={part?testID+'-cadre'+(plein?'-plein':''):undefined} style={f.fond}>
   <Pressable accessible={false} focusable={false} importantForAccessibility="no" onPress={onClose} style={StyleSheet.absoluteFill}/>
   <View testID={testID} style={[f.feuille,Platform.OS==='web'?f.web:{maxHeight:Math.round(height*.92),paddingBottom:Math.max(20,insets.bottom)}]}>
    <View onLayout={part?e=>setTete(e.nativeEvent.layout.height):undefined}>
    <View style={f.poignee}/>
    <View style={f.entete}>
     {onRetour?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" onPress={onRetour} style={[f.rond,{marginLeft:-12}]}><Ionicons name="chevron-back" size={22} color={Colors.inkSoft}/></TouchableOpacity>:null}
     <View style={{flex:1,minWidth:0}}><Text accessibilityRole="header" style={f.titre}>{titre}</Text>{detail?<Text style={f.detail}>{detail}</Text>:null}</View>
     {actions}
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la fiche" onPress={onClose} style={[f.rond,{marginRight:-12}]}><Ionicons name="close" size={22} color={Colors.inkSoft}/></TouchableOpacity>
    </View>
    {fixe}
    </View>
    <ScrollView testID={part?testID+'-liste':undefined} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={[{flexShrink:1},!!part&&{maxHeight:Math.max(120,Math.round(height*(plein?1:part))-tete-(Platform.OS==='web'?34:30)-insets.top*(plein?1:0)-(pied?82:0)),...(plein?{height:Math.max(120,height-tete-34-insets.top)}:{})}]}>{children}</ScrollView>
    {pied}
   </View>
  </View>
 </Modal>;
}
const f=StyleSheet.create({
 fond:{flex:1,justifyContent:'flex-end',alignItems:'center',backgroundColor:'rgba(1,8,14,.72)'},
 feuille:{width:'100%',maxWidth:560,backgroundColor:Colors.card,borderTopLeftRadius:24,borderTopRightRadius:24,borderTopWidth:1,borderTopColor:Colors.gray300,paddingTop:10,paddingHorizontal:20},
 web:{backgroundColor:'transparent',borderTopWidth:0,borderTopLeftRadius:0,borderTopRightRadius:0,paddingBottom:24,maxWidth:'100%'},
 poignee:{alignSelf:'center',width:36,height:4,borderRadius:2,backgroundColor:Colors.gray300,marginBottom:6},
 entete:{flexDirection:'row',alignItems:'center',minHeight:48,gap:4,paddingBottom:6},
 titre:{fontSize:20,lineHeight:26,fontWeight:'600',letterSpacing:-.3,color:Colors.ink},detail:{fontSize:13,lineHeight:19,color:Colors.inkMuted},
 rond:{width:44,height:44,alignItems:'center',justifyContent:'center'}
});
