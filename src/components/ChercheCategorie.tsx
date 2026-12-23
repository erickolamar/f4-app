import React from 'react';
import {StyleSheet,Text,TouchableOpacity} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {cleCategorie} from '../domain/icones';
import {IconeCategorie} from './Icone';
import FeuilleSuivi from './FeuilleSuivi';

export function FenetreCategories({connues,actuelle,choisie,onChoisir,onAutomatique,onNouvelle,onClose}:{connues:string[];actuelle?:string;choisie:boolean;onChoisir:(c:string)=>void;onAutomatique:()=>void;onNouvelle:()=>void;onClose:()=>void}){
 const cle=actuelle?cleCategorie(actuelle):'',rang=(icone:React.ComponentProps<typeof Ionicons>['name'],label:string,onPress:()=>void)=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.rang}><Ionicons name={icone} size={20} color={Colors.accent}/><Text style={s.rangTexte}>{label}</Text></TouchableOpacity>;
 return <FeuilleSuivi titre="Classer cette opération" detail="Une catégorie non classée ne signifie pas une dépense imprévue." testID="f4-categories" part={.75} onClose={onClose}>{rang('add','Écrire une nouvelle catégorie',onNouvelle)}{choisie?rang('refresh','Revenir à la catégorie automatique',onAutomatique):null}{connues.map(c=>{const oui=cleCategorie(c)===cle;return <TouchableOpacity key={c} accessibilityRole="button" accessibilityLabel={'Catégorie '+c} aria-pressed={oui} accessibilityState={{selected:oui}} onPress={()=>onChoisir(c)} style={s.rang}><IconeCategorie categorie={c} taille={20}/><Text numberOfLines={1} style={[s.rangTexte,oui&&{color:Colors.accent}]}>{c}</Text>{oui?<Ionicons name="checkmark" size={18} color={Colors.accent}/>:null}</TouchableOpacity>;})}</FeuilleSuivi>;
}
const s=StyleSheet.create({
 rang:{minHeight:52,flexDirection:'row',alignItems:'center',gap:12,borderTopWidth:1,borderColor:Colors.hairline},rangTexte:{flex:1,fontSize:15,lineHeight:21,fontWeight:'500',color:Colors.ink},
});
