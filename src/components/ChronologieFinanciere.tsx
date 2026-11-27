import {TouchableDepense} from './ActionsDepense';
import type {CibleAjustement} from '../domain/exploration';
import {IconeCategorie} from './Icone';
import React from 'react';
import {Platform,ScrollView,StyleSheet,Text,TouchableOpacity,useWindowDimensions,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Modal from '../jyo/FinancialModal';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {titreJour} from '../domain/chronologie';

// Sur le web, le socle JYO applique déjà les zones sûres à son overlay.
/** Fenêtre immersive du socle JYO : une seule surface, en-tête stable et liste défilante. */
export function FenetreChronologie({titre,onClose,filtre,children,testID}:{titre:string;onClose:()=>void;filtre:React.ReactNode;children:React.ReactNode;testID:string}){
 const insets=useSafeAreaInsets();
 return <Modal visible transparent={false} animationType="slide" onRequestClose={onClose}>
  <View testID={testID} style={[c.fenetre,{paddingTop:Platform.OS==='web'?0:insets.top,paddingBottom:Platform.OS==='web'?0:insets.bottom}]}>
   <View style={c.entete}><Text accessibilityRole="header" style={c.titre}>{titre}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la fiche" onPress={onClose} style={c.fermer}><Ionicons name="close-outline" size={30} color={Colors.ink}/></TouchableOpacity></View>
   <View style={c.filtres}>{filtre}</View>
   <ScrollView testID="f4-chronologie-scroll" showsVerticalScrollIndicator={false} contentContainerStyle={c.contenu}>{children}</ScrollView>
  </View>
 </Modal>;
}
export function FiltreChronologie({label,detail,onPress,onOptions}:{label:string;detail?:string;onPress:()=>void;onOptions?:()=>void}){
 const lecture=label.replace(/ (\d{4}) → (.* \1)$/,' → $2');
 return <View testID="f4-chronologie-barre" style={c.filtre}><TouchableOpacity testID="f4-chronologie-filtre" accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{flex:1,minWidth:0,minHeight:48,flexDirection:'row',alignItems:'center',gap:12}}><Ionicons name="calendar-outline" size={22} color={Colors.inkSoft}/><View style={{flex:1,minWidth:0}}><Text numberOfLines={1} adjustsFontSizeToFit style={c.filtreLabel}>{lecture}</Text>{detail?<Text numberOfLines={1} style={c.secondaire}>{detail}</Text>:null}</View>{!onOptions?<Ionicons name="chevron-down" size={16} color={Colors.inkSoft}/>:null}</TouchableOpacity>{onOptions?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Filtrer et explorer l’historique" onPress={onOptions} style={{width:48,height:48,alignItems:'center',justifyContent:'center'}}><Ionicons name="options-outline" size={22} color={Colors.ink}/></TouchableOpacity>:null}</View>;
}
export const signeMontant=(n:number)=>(n>0?'+ ':n<0?'− ':'')+formatMontant(Math.abs(n));
export function GroupeChronologie({dateISO,montant,solde,description,children}:{dateISO:string;montant:number;solde?:number;description?:string;children:React.ReactNode}){
 const {width}=useWindowDimensions();
 return <View testID="f4-chronologie-groupe" style={c.groupe}>
  <View testID="f4-chronologie-jour" style={c.jour}><View style={c.jourLigne}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.75} style={[c.date,{fontSize:width<360?12:14}]}><Text style={c.jourNom}>{titreJour(dateISO)}</Text>{dateISO?' · '+formaterDate(dateISO):''}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.75} style={c.net}>{signeMontant(montant)}</Text></View>{solde!==undefined?<Text style={[c.solde,solde<0&&{color:Colors.negative}]}>Solde fin de journée : <Text style={{fontWeight:'600'}}>{signeMontant(solde).replace(/^\+ /,'')}</Text></Text>:description?<Text style={c.secondaire}>{description}</Text>:null}</View>
  {children}
 </View>;
}
function icone(categorie:string,sens:'entree'|'sortie'):keyof typeof Ionicons.glyphMap{
 const v=categorie.toLowerCase();
 if(/repas|aliment|restaurant/.test(v))return 'restaurant-outline';
 if(/transport|taxi|voiture/.test(v))return 'car-outline';
 if(/loyer|logement|maison/.test(v))return 'home-outline';
 if(/course|achat/.test(v))return 'cart-outline';
 if(/internet|wifi|téléphone/.test(v))return 'wifi-outline';
 if(/épargne/.test(v))return 'shield-checkmark-outline';
 if(/invest|placement/.test(v))return 'trending-up-outline';
 return sens==='entree'?'arrow-up-outline':'wallet-outline';
}
export function LigneChronologie({libelle,categorie,detail,montant,sens,solde,soldeLabel='Solde',onPress,accessibilityLabel,cible}:{libelle:string;categorie?:string;detail?:string;montant:number;sens:'entree'|'sortie';solde?:number|null;soldeLabel?:string;cible?:CibleAjustement;onPress:()=>void;accessibilityLabel?:string}){
 const couleur=sens==='entree'?Colors.positive:Colors.ink;
 return <TouchableDepense cible={cible} operation={!cible&&sens==='sortie'?{libelle,montant}:undefined} testID="f4-chronologie-operation" accessibilityRole="button" accessibilityLabel={accessibilityLabel||libelle} onPress={onPress} style={c.operation}>
  <View style={[c.icone,{backgroundColor:sens==='entree'?Colors.positiveSoft:Colors.darkSoft}]}><IconeCategorie categorie={categorie||libelle} taille={25} couleur={couleur}/></View>
  <View style={c.ligneContenu}><View style={c.jourLigne}><Text numberOfLines={1} ellipsizeMode="tail" style={c.libelle}>{libelle}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.65} style={[c.montant,{color:sens==='entree'?Colors.positive:Colors.ink}]}>{signeMontant(sens==='entree'?montant:-montant)}</Text></View><View style={c.jourLigne}>{detail?<Text numberOfLines={1} ellipsizeMode="tail" style={c.detail}>{detail}</Text>:null}{solde!==undefined&&solde!==null?<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.65} style={[c.soldeLigne,solde<0&&{color:Colors.negative}]}>{soldeLabel} : {signeMontant(solde).replace(/^\+ /,'')}</Text>:null}</View></View>
 </TouchableDepense>;
}
const c=StyleSheet.create({
 fenetre:{flex:1,minHeight:0,backgroundColor:Colors.canvas},entete:{flexDirection:'row',alignItems:'flex-start',paddingLeft:20,paddingRight:12,paddingTop:20,paddingBottom:16,gap:8},titre:{flex:1,fontSize:30,lineHeight:36,fontWeight:'600',letterSpacing:-.8,color:Colors.ink},fermer:{minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center'},filtres:{paddingHorizontal:16,paddingBottom:12,gap:8},filtre:{flexDirection:'row',alignItems:'center',minHeight:52,gap:12,borderRadius:16,borderWidth:1,borderColor:Colors.gray300,backgroundColor:Colors.card,paddingHorizontal:14,paddingVertical:8},filtreLabel:{fontSize:16,lineHeight:22,color:Colors.ink},secondaire:{fontSize:14,lineHeight:20,color:Colors.inkSoft},contenu:{paddingHorizontal:16,paddingTop:8,paddingBottom:32,gap:24},groupe:{gap:2},jour:{paddingHorizontal:12,paddingVertical:12,borderRadius:16,borderWidth:1,borderColor:Colors.gray300,backgroundColor:Colors.darkSoft,gap:4},jourLigne:{flexDirection:'row',flexWrap:'nowrap',alignItems:'baseline',justifyContent:'space-between',columnGap:10,rowGap:3},date:{flexBasis:0,minWidth:0,fontSize:16,lineHeight:23,color:Colors.ink,flexGrow:1,flexShrink:1},jourNom:{fontWeight:'600',color:Colors.ink},net:{fontSize:17,lineHeight:24,fontWeight:'600',color:Colors.ink},solde:{fontSize:14,lineHeight:21,color:Colors.inkSoft,textAlign:'right'},operation:{flexDirection:'row',alignItems:'center',minHeight:82,gap:12,paddingTop:12},icone:{width:42,height:46,borderRadius:13,borderWidth:1,borderColor:Colors.hairline,alignItems:'center',justifyContent:'center',alignSelf:'flex-start'},ligneContenu:{flex:1,minWidth:0,borderBottomWidth:1,borderBottomColor:Colors.gray300,paddingBottom:14,gap:4},libelle:{flexBasis:0,minWidth:0,flexGrow:1,flexShrink:1,fontSize:17,lineHeight:24,fontWeight:'600',color:Colors.ink},montant:{maxWidth:'70%',fontSize:17,lineHeight:24,fontWeight:'600'},detail:{flex:1,minWidth:0,fontSize:14,lineHeight:21,color:Colors.inkSoft},soldeLigne:{maxWidth:'70%',fontSize:14,lineHeight:21,color:Colors.inkSoft},
});
