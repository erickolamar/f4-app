import React from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Colors} from '../constants/theme';
import SaisieOperation from './SaisieOperation';
/** Le bouton + partage une seule saisie pour entrées/sorties, réalisées/prévues. */
export default function SuiviScreen({onRetour,ecoute,prevoir}:{onRetour?:()=>void;onEntree?:()=>void;ecoute?:boolean;prevoir?:boolean}){
 return <SafeAreaView style={{flex:1,minHeight:0,backgroundColor:Colors.canvas}} edges={['top','bottom']}><SaisieOperation onClose={onRetour} ecoute={ecoute} prevoir={prevoir}/></SafeAreaView>;
}
