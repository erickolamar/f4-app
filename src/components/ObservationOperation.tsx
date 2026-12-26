import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import FicheInfo from './FicheInfo';
import {LienFiche} from './NavigationFiche';
import {u} from '../programmes/ui';
/** Lecture à la demande : l’observation est une métadonnée, jamais un mouvement. */
export default function ObservationOperation({id,contexte,libelle}:{id:string;contexte?:string;libelle?:string}){const s=useAppStore(),ctx=contexte||s.contexteMini?.id||'personnel',calcul=s.detailsOperations?.[ctx+'|'+id]?.calcul,note=[s.detailsOperations?.[ctx+'|'+id]?.texteComplet,s.detailsOperations?.[ctx+'|'+id]?.commentaire].filter(Boolean).join('\n\n')||s.charges.find(c=>c.id===id)?.commentaire||s.entrees.find(e=>e.id===id)?.commentaire,[ouvert,setOuvert]=useState(false);if(!note&&!calcul)return null;return <><LienFiche label={note?'Voir l’observation':'Voir le calcul saisi'} onPress={()=>setOuvert(true)}/><FicheInfo visible={ouvert} onClose={()=>setOuvert(false)} titre={note?'Observation':'Calcul de cette opération'} valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>{libelle?<Text style={u.meta}>{libelle}</Text>:null}{calcul?<Text style={u.texte}>{calcul}</Text>:null}{note?<Text testID="f4-observation-enregistree" style={u.texte}>{note}</Text>:null}</View>}/></>;}
