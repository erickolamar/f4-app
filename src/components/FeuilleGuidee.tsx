import React from 'react';
import {Text,View} from 'react-native';
import type FicheInfo from './FicheInfo';
import ModaleCorrection,{mc} from './ModaleCorrection';
import type {NomIcone} from './Icone';
/** Même feuille visuelle que Comprendre / Solution / Résultat, avec un seul formulaire actif. */
export default function FeuilleGuidee({visible,onClose,onRetour,titre,valeur,unite='',explication,contenuAvant,contenuApres,pied,cleContenu,details,icone='ajustement',compact=false}:React.ComponentProps<typeof FicheInfo>&{icone?:NomIcone;compact?:boolean}){
 return <ModaleCorrection compact={compact} visible={visible} titre={titre} sousTitre="" icone={icone} onClose={onClose} onRetour={onRetour} etape={'guide-'+(cleContenu||titre)} pied={pied||null}>
 {contenuAvant}{valeur?<View style={mc.carte}><Text style={mc.section}>{valeur}{unite?' '+unite:''}</Text></View>:null}{explication?<Text style={mc.sousTitre}>{explication}</Text>:null}
 {details?.map((d,i)=><Text key={i} style={mc.label}>{d.label} : {d.valeur}</Text>)}{contenuApres}
 </ModaleCorrection>;
}
