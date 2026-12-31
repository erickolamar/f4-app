import React from 'react';
import RapprochementUnique from './RapprochementUnique';

/** Rapprochement du solde : la même fenêtre, avec ou sans comptes. */
export default function RapprochementSolde(props:{visible:boolean;onClose:()=>void}){
 return props.visible?<RapprochementUnique onClose={props.onClose}/>:null;
}
