import React from 'react';
import {Text,type TextProps} from 'react-native';
import {useMontantVivant} from '../ui/useMontantVivant';
import {montantPetit} from '../domain/montants';
/** Un total de rubrique. Pour une sortie, une hausse s’envole en rouge. */
export default function TotalRubrique({valeur,identite,entree,...props}:TextProps&{valeur:number;identite:string;entree?:boolean}){
 const ref=useMontantVivant(valeur,{identite,rouleau:true,favorableSiHausse:!!entree});
 return <Text {...props} ref={ref}>{montantPetit(valeur)}</Text>;
}
