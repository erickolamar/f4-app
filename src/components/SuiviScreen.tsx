import React from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Colors} from '../constants/theme';
import SaisieOperation from './SaisieOperation';
/** Le bouton + partage une seule saisie pour entrées/sorties, réalisées/prévues. */
export default function SuiviScreen({onRetour}:{onRetour?:()=>void;onEntree?:()=>void}){
 return <SafeAreaView style={{flex:1,minHeight:0,backgroundColor:Colors.canvas}} edges={['top','bottom']}><SaisieOperation onClose={onRetour}/></SafeAreaView>;
}
