import {rouleaux} from '../ui/effets';
import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
/** Sur le web, le total se place dans l’en-tête F4, entre le nom et les outils. */
export default function TotalEntete({nom,montant,positif,onPress}:{nom:string;montant:string;positif:boolean;onPress:()=>void}){
 const [cible,setCible]=useState<HTMLElement|null>(null);
 useEffect(()=>{setCible(document.getElementById('f4-entete-total'));},[]);
 const chiffre=React.useRef<HTMLElement>(null);
 useEffect(()=>{if(!cible)return;const t=setTimeout(()=>rouleaux(chiffre.current),120);return()=>clearTimeout(t);},[cible]);
 return cible?createPortal(<button type="button" data-testid="f4-suivi-total" className={'f4-total'+(positif?' positif':'')} aria-label={nom+' : '+montant+'. Voir le détail'} onClick={onPress}><small>{nom}</small><b ref={chiffre}>{montant}</b></button>,cible):null;
}
