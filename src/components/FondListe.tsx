import React from 'react';
import {StyleSheet,View,useWindowDimensions} from 'react-native';
import Svg,{G,Path} from 'react-native-svg';
import {Colors} from '../constants/theme';
import {LOGO_4,LOGO_F} from './coffre/logoTraces';

const marque=(x:number,y:number,largeur:number,opacite:number)=><G transform={`translate(${x} ${y}) scale(${largeur/778}) translate(-172 -223)`} opacity={opacite}><Path d={LOGO_F} fill={Colors.ink} fillRule="evenodd"/><Path d={LOGO_4} fill={Colors.accent} fillRule="evenodd"/></G>;
/** Identité F4 derrière une liste : un F4 pâle et une fine courbe près du total ; en bas, filigrane et vague.
 * Décor seul : il ne reçoit aucun toucher et ne déplace rien. Le bas se retire quand le clavier est levé. */
export default function FondListe({bas=true}:{bas?:boolean}){
 const largeur=Math.min(700,useWindowDimensions().width),k=largeur/390;
 return <View {...({dataSet:{f4fond:'oui'}} as object)} pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
  <Svg width={largeur} height={100*k} viewBox="0 52 390 100" style={{position:'absolute',top:52,left:0}}>{marque(200,62,96,.06)}<Path d="M0 148C130 144 270 112 390 56" fill="none" stroke={Colors.accent} strokeWidth={1} opacity={.22}/></Svg>
  {bas?<Svg width={largeur} height={250*k} viewBox="0 516 390 250" style={{position:'absolute',bottom:78,left:0}}>{marque(96,520,350,.05)}<Path d="M0 766C125 755 226 747 293 712C351 681 378 655 390 624V766Z" fill={Colors.accent} opacity={.07}/><Path d="M0 755C121 741 222 728 285 692C339 660 370 636 390 602" fill="none" stroke={Colors.ink} strokeWidth={1} opacity={.15}/></Svg>:null}
 </View>;
}
