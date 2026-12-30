import React from 'react';
import BnkPulse,{usePulseActif} from './BnkPulse';
import {montantLisible as f} from '../domain/montants';

/** bnk Pulse hors de Saisir : il avertit seulement. Les boutons de l’écran restent la seule façon de confirmer. */
export default function PulseAlerte({session,titre,manque,precision,calme,relevement}:{session:string;titre:string;manque:number;precision:string;calme:{titre:string;precision:string};relevement?:number}){
 if(!usePulseActif())return null;
 const alerte=manque>0;
 return <BnkPulse replie tenir={alerte} relevement={relevement} session={session} message={alerte
  ?{id:session+'|'+manque,titre:'Vérifier l’impact',resume:titre+' '+f(manque)+'.',precision,alerte:true}
  :{id:session+'|calme',titre:calme.titre,resume:'Rien à signaler.',precision:calme.precision}}/>;
}
