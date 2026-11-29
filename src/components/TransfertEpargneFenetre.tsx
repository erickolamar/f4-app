import React,{useState} from 'react';
import {useAppStore} from '../store/useAppStore';
import {BottomSheet} from '../shared/UI';
import FicheInfo from './FicheInfo';
import {LienFiche} from './NavigationFiche';
import {EpargneTransfertForm} from './ConsultationScreen';
/** Même formulaire et mêmes commandes depuis le solde, + et les réglages. */
export default function TransfertEpargneFenetre({onClose}:{onClose:()=>void}){
 const store=useAppStore(),[sens,setSens]=useState<'vers_epargne'|'vers_solde'>();
 if(store.contexteMini||store.contexteRevision)return null;
 if(sens)return <BottomSheet visible fullScreen contenuFixe title="Transférer mon argent" onClose={onClose}><EpargneTransfertForm sens={sens} soldeDisponible={store.soldeActuel} soldeEpargne={store.epargne.solde} onClose={onClose} onSave={(m,t,c,o)=>sens==='vers_epargne'?store.transfererVersEpargne(m,t,c,o):store.transfererVersDisponible(m,c,o)}/></BottomSheet>;
 return <FicheInfo visible onClose={onClose} titre="Transférer mon argent" valeur="" unite="" explication="" contenuApres={<><LienFiche label="Du solde vers l’épargne" detail="Mettre une somme de côté" onPress={()=>setSens('vers_epargne')}/><LienFiche label="De l’épargne vers le solde" detail="Rendre une somme disponible" onPress={()=>setSens('vers_solde')}/></>}/>;
}
