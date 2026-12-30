import React from 'react';
import PulseAlerte from './PulseAlerte';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {montantLisible as f} from '../domain/montants';
import {jourISO} from '../programmes/finance';

/** La pastille du Plan : elle ne s’ouvre que si les dépenses du jour ne passent pas. */
export default function PulsePlan(){
 const r=useResultatsFinanciers(),jour=r.diagnostic.serie.find(j=>j.iso===jourISO()),manque=jour&&jour.solde<0?-jour.solde:0;
 return <PulseAlerte session="plan" titre="Avec les dépenses du jour, il vous manquera" manque={manque} precision={jour?'Dépenses du jour '+f(jour.sorties):''} calme={{titre:'Plan',precision:'Aucune difficulté avec les dépenses du jour.'}} relevement={62}/>;
}
