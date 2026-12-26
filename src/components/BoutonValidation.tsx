import React,{useRef} from 'react';
import {Platform,StyleSheet,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {Action,Choix} from '../programmes/ui';
import FeuilleSuivi from './FeuilleSuivi';

export type TypeValidation='rond'|'long'|'sans';
export const TYPES_VALIDATION:[TypeValidation,string][]=[['rond','Rond volant, à droite'],['long','Bouton long, en bas'],['sans','Sans bouton (Entrée suffit)']];
export const useTypeValidation=():TypeValidation=>useAppStore().preferencesSaisie?.validation||'rond';

/** Un seul réglage, proposé dans « Ma saisie » et par appui long sur le bouton. */
export function ChoixValidation({apres}:{apres?:()=>void}){
 const choisi=useTypeValidation();
 return <>{TYPES_VALIDATION.map(([k,label])=><Choix key={k} label={label} actif={choisi===k} onPress={()=>{useAppStore.getState().setPreferencesSaisie({validation:k});apres?.();}}/>)}</>;
}

/** Entrée valide toujours ; ce bouton fait exactement la même chose. */
export default function BoutonValidation({label,accessibilityLabel,onPress,onReglage}:{label:string;accessibilityLabel?:string;onPress:()=>void;onReglage:()=>void}){
 const type=useTypeValidation(),minuteur=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),long=useRef(false);
 const relacher=()=>clearTimeout(minuteur.current),appuyer=()=>{relacher();long.current=false;minuteur.current=setTimeout(()=>{long.current=true;onReglage();},550);};
 const toucher=()=>{relacher();if(!long.current)onPress();};
 if(type==='sans')return null;
 const gestes={onTouchStart:appuyer,onTouchEnd:relacher,onTouchCancel:relacher,...(Platform.OS==='web'?{onMouseDown:appuyer,onMouseUp:relacher,onMouseLeave:relacher,onContextMenu:(e:{preventDefault:()=>void})=>e.preventDefault()}:{})} as object;
 return <View {...gestes} style={[s.sansSelection,type==='rond'&&s.place]}>{type==='long'?<Action label={label} accessibilityLabel={accessibilityLabel} onPress={toucher}/>
  :<TouchableOpacity testID="f4-validation-rond" accessibilityRole="button" accessibilityLabel={accessibilityLabel||label} accessibilityHint="Appui long pour choisir le type de bouton" onPress={toucher} activeOpacity={.85} style={s.rond}><Ionicons name="checkmark" size={30} color={Colors.canvas}/></TouchableOpacity>}</View>;
}
export function FenetreValidation({onClose}:{onClose:()=>void}){return <FeuilleSuivi titre="Bouton de validation" testID="f4-validation-choix" onClose={onClose}><View style={{gap:8}}><ChoixValidation apres={onClose}/></View></FeuilleSuivi>;}
const s=StyleSheet.create({
 sansSelection:{userSelect:'none'} as object,place:{alignSelf:'flex-end'},
 rond:{width:60,height:60,borderRadius:30,alignItems:'center',justifyContent:'center',backgroundColor:Colors.accent,shadowColor:'#000',shadowOpacity:.5,shadowRadius:12,shadowOffset:{width:0,height:6},elevation:8},
});
