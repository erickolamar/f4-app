import React from 'react';
import SuiviEcheancesFenetre from './SuiviEcheancesFenetre';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {jourISO} from '../programmes/finance';
/** Même parcours guidé depuis le Focus, le bilan et les échéances en attente. */
export default function ImpayesSheet({visible,onClose}:{visible:boolean;onClose:()=>void}){const r=useResultatsFinanciers(),today=jourISO(),dates=r.plan.impayesEcheances.map(e=>e.dateInitialeISO).sort();return visible?<SuiviEcheancesFenetre debutISO={dates[0]||today} finISO={today} onClose={onClose}/>:null;}
