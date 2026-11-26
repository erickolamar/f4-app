import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import FicheInfo from './FicheInfo';
import {LienFiche} from './NavigationFiche';
import {u} from '../programmes/ui';
/** Lecture à la demande : l’observation est une métadonnée, jamais un mouvement. */
export default function ObservationOperation({id,contexte,libelle}:{id:string;contexte?:string;libelle?:string}){const s=useAppStore(),ctx=contexte||s.contexteMini?.id||'personnel',note=s.detailsOperations?.[ctx+'|'+id]?.commentaire||s.charges.find(c=>c.id===id)?.commentaire||s.entrees.find(e=>e.id===id)?.commentaire,[ouvert,setOuvert]=useState(false);if(!note)return null;return <><LienFiche label="Voir l’observation" onPress={()=>setOuvert(true)}/><FicheInfo visible={ouvert} onClose={()=>setOuvert(false)} titre="Observation" valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>{libelle?<Text style={u.meta}>{libelle}</Text>:null}<Text testID="f4-observation-enregistree" style={u.texte}>{note}</Text></View>}/></>;}
