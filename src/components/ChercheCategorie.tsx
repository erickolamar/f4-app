import React from 'react';
import {ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {LONGUEUR_CATEGORIE,type RechercheCategorie} from '../domain/categoriesSaisie';
import {cleCategorie} from '../domain/icones';
import {IconeCategorie} from './Icone';
import FeuilleSuivi from './FeuilleSuivi';

/** Prend la place exacte des pastilles : rien d’autre ne bouge. */
export function ChampCategorie({valeur,onChange,onValider,onFermer}:{valeur:string;onChange:(v:string)=>void;onValider:()=>void;onFermer:()=>void}){
 return <View testID="f4-recherche-categorie" style={s.champ}><Ionicons name="pricetag-outline" size={16} color={Colors.accent}/><TextInput autoFocus accessibilityLabel="Chercher ou écrire une catégorie" value={valeur} maxLength={LONGUEUR_CATEGORIE} onChangeText={onChange} returnKeyType="done" blurOnSubmit={false} onSubmitEditing={onValider} onKeyPress={e=>{if(e.nativeEvent.key==='Escape')onFermer();}} placeholder="Chercher ou en écrire une" placeholderTextColor={Colors.gray400} style={s.saisie}/><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la recherche de catégorie" onPress={onFermer} style={s.croix}><Ionicons name="close" size={18} color={Colors.inkMuted}/></TouchableOpacity></View>;
}
export function ResultatsCategorie({recherche,actuelle,choisie,aide,enLigne,hauteur,onChoisir,onAutomatique}:{recherche:RechercheCategorie;actuelle?:string;choisie:boolean;aide:string;enLigne:boolean;hauteur?:number;onChoisir:(c:string)=>void;onAutomatique:()=>void}){
 const cle=actuelle?cleCategorie(actuelle):'';
 const puce=(c:string,nouvelle=false)=>{const oui=!nouvelle&&cleCategorie(c)===cle,entree=recherche.entree===c;return <TouchableOpacity key={(nouvelle?'+':'')+c} testID={nouvelle?'f4-nouvelle-categorie':'f4-resultat-categorie'} accessibilityRole="button" accessibilityLabel={(nouvelle?'Créer la catégorie ':'Catégorie ')+c} aria-pressed={oui} accessibilityState={{selected:oui}} onPress={()=>onChoisir(c)} style={[s.puce,nouvelle&&{borderStyle:'dashed'},(oui||entree)&&{borderColor:Colors.accent},entree&&{backgroundColor:Colors.accentSoft}]}>{nouvelle?<Ionicons name="add" size={14} color={Colors.accent}/>:<IconeCategorie categorie={c} taille={14}/>}<Text numberOfLines={1} style={[s.texte,oui&&{color:Colors.accent}]}>{c}</Text>{entree?<Ionicons name="return-down-back" size={13} color={Colors.accent}/>:null}</TouchableOpacity>;};
 const puces=<>{choisie?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Revenir à la catégorie automatique" onPress={onAutomatique} style={s.puce}><Ionicons name="refresh" size={14} color={Colors.accent}/><Text style={s.texte}>Automatique</Text></TouchableOpacity>:null}{recherche.resultats.map(c=>puce(c))}{recherche.nouvelle?puce(recherche.nouvelle,true):null}{aide?<Text accessibilityLiveRegion="polite" style={s.aide}>{aide}</Text>:null}</>;
 return <ScrollView testID="f4-resultats-categorie" horizontal={enLigne} nestedScrollEnabled showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always" style={enLigne?{flexGrow:0}:{height:hauteur}} contentContainerStyle={enLigne?s.ligne:s.grille}>{puces}</ScrollView>;
}
export function FenetreCategories({connues,actuelle,choisie,onChoisir,onAutomatique,onNouvelle,onClose}:{connues:string[];actuelle?:string;choisie:boolean;onChoisir:(c:string)=>void;onAutomatique:()=>void;onNouvelle:()=>void;onClose:()=>void}){
 const cle=actuelle?cleCategorie(actuelle):'',rang=(icone:React.ComponentProps<typeof Ionicons>['name'],label:string,onPress:()=>void)=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.rang}><Ionicons name={icone} size={20} color={Colors.accent}/><Text style={s.rangTexte}>{label}</Text></TouchableOpacity>;
 return <FeuilleSuivi titre="Classer cette opération" detail="Une catégorie non classée ne signifie pas une dépense imprévue." testID="f4-categories" part={.75} onClose={onClose}>{rang('add','Écrire une nouvelle catégorie',onNouvelle)}{choisie?rang('refresh','Revenir à la catégorie automatique',onAutomatique):null}{connues.map(c=>{const oui=cleCategorie(c)===cle;return <TouchableOpacity key={c} accessibilityRole="button" accessibilityLabel={'Catégorie '+c} aria-pressed={oui} accessibilityState={{selected:oui}} onPress={()=>onChoisir(c)} style={s.rang}><IconeCategorie categorie={c} taille={20}/><Text numberOfLines={1} style={[s.rangTexte,oui&&{color:Colors.accent}]}>{c}</Text>{oui?<Ionicons name="checkmark" size={18} color={Colors.accent}/>:null}</TouchableOpacity>;})}</FeuilleSuivi>;
}
const s=StyleSheet.create({
 champ:{height:46,flexDirection:'row',alignItems:'center',gap:8,paddingLeft:14,borderRadius:23,borderWidth:1.5,borderColor:Colors.accent,backgroundColor:Colors.darkSoft},saisie:{flex:1,minWidth:0,height:42,padding:0,fontSize:16,color:Colors.ink,borderWidth:0,...({outlineStyle:'none'} as object)},croix:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 ligne:{gap:7,alignItems:'center',paddingVertical:5},grille:{flexDirection:'row',flexWrap:'wrap',gap:8,alignContent:'flex-start',paddingVertical:6},
 puce:{height:36,maxWidth:260,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:12,borderRadius:18,borderWidth:1,borderColor:Colors.hairline},texte:{flexShrink:1,fontSize:13,lineHeight:19,color:Colors.inkSoft},aide:{fontSize:13,lineHeight:36,color:Colors.inkMuted},
 rang:{minHeight:52,flexDirection:'row',alignItems:'center',gap:12,borderTopWidth:1,borderColor:Colors.hairline},rangTexte:{flex:1,fontSize:15,lineHeight:21,fontWeight:'500',color:Colors.ink},
});
