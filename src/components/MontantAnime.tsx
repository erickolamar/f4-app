import React from 'react';
import {StyleSheet,Text,View,type TextProps} from 'react-native';
import {useMontantVivant} from '../ui/useMontantVivant';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';

type Props=TextProps&{valeur:number;identite?:string;actif?:boolean;rouleau?:boolean;leger?:boolean;favorableSiHausse?:boolean;format?:(n:number)=>string};
/** Présentation uniquement : la valeur enregistrée ne passe jamais par l’effet. */
export default function MontantAnime({valeur,identite='',actif=true,rouleau,leger,favorableSiHausse,format=formatMontant,children,style,...props}:Props){
 const ref=useMontantVivant(valeur,{identite,actif,rouleau,leger,favorableSiHausse});
 return <Text {...props} ref={ref} accessibilityLabel={props.accessibilityLabel||(Number.isFinite(valeur)?format(valeur):'Montant indisponible')} style={[{fontVariant:['tabular-nums']},style]}>{Number.isFinite(valeur)?format(valeur):'—'}{children}</Text>;
}

/** Adaptateur strict pour les fiches existantes : aucun pourcentage, date ou texte n'est animé. */
export function TexteMontantAnime({valeur,identite,actif,...props}:TextProps&{valeur:string;identite?:string;actif?:boolean}){
 const match=valeur.trim().match(/^([+−-]?\s*\d[\d\s\u00a0\u202f]*(?:[.,]\d{1,2})?)(\s*FCFA)?$/);
 if(!match)return <Text {...props}>{valeur}</Text>;
 const n=Number(match[1].replace(/[\s\u00a0\u202f]/g,'').replace('−','-').replace(',','.'));
 if(!Number.isFinite(n))return <Text {...props}>{valeur}</Text>;
 const format=(v:number)=>(match[1].trim().startsWith('+')&&v>=0?'+ ':'')+Math.round(v).toLocaleString('fr-FR')+(match[2]?' FCFA':'');
 return <MontantAnime {...props} valeur={n} identite={identite} actif={actif} format={format}/>;
}

/** Un seul repère au-dessus d'une liste, calculé sur la sélection entière, jamais sa page. */
export function MontantListe({valeur,label,identite,couleur=Colors.ink}:{valeur:number;label:string;identite?:string;couleur?:string}){
 return <View testID="f4-list-summary" style={s.resume}><Text style={s.label}>{label}</Text><MontantAnime testID="f4-list-total" valeur={valeur} identite={identite} style={[s.total,{color:couleur}]}/></View>;
}
const s=StyleSheet.create({resume:{gap:3,paddingVertical:4},label:{fontSize:13,lineHeight:19,color:Colors.inkSoft},total:{fontSize:34,lineHeight:43,fontWeight:'600',letterSpacing:-.8,color:Colors.ink,flexShrink:1}});
