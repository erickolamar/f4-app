import {restesDusEcheances} from '../domain/consultationActualisee';
import {useAppStore} from '../store/useAppStore';
import React,{useState} from 'react';
import {View,Text} from 'react-native';
import type {EcheanceResultat} from '../domain/echeances';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {LienFiche} from './NavigationFiche';
import {u} from '../programmes/ui';
import BilanEcheances from './BilanEcheances';
/** Vue de la dette déjà portée par l'échéance : aucune seconde obligation créée. */
export const restesPaiements=(es:EcheanceResultat[])=>es.filter(e=>e.source.type!=='engagement'&&e.paye>0&&e.reste>0&&e.statut!=='reportee');
export default function RestesEngagements({echeances}:{echeances:EcheanceResultat[]}){
 const store=useAppStore();
 const [explication,setExplication]=useState(false),[limite,setLimite]=useState(5);
 const [cle,setCle]=useState<string>(),partiels=restesDusEcheances(store,echeances);
 return <>{partiels.length?<View style={{paddingHorizontal:16,paddingTop:16}}><Text style={u.section}>Autres sommes encore dues</Text>{partiels.slice(0,limite).map(e=><LienFiche key={e.cle} label={e.libelle} detail={formatMontant(e.reste)+' encore dus · '+formaterDate(e.dateISO)} onPress={()=>setCle(e.cle)}/>)}{partiels.length>limite?<LienFiche label="Voir les autres restes dus" onPress={()=>setLimite(n=>n+5)}/>:null}<LienFiche label="Comprendre ces restes dus" onPress={()=>setExplication(!explication)}/>{explication?<Text style={u.meta}>Chaque reste est rattaché à son paiement d’origine. Il figure déjà dans la projection et n’est pas ajouté une seconde fois.</Text>:null}</View>:null}<BilanEcheances visible={!!cle} echeances={echeances} initialCle={cle} onClose={()=>setCle(undefined)}/></>;
}
