import type {AppStore} from '../store/useAppStore';
import {configurationChargePourDate} from './echeances';
import {configurationEntreePourDate} from './versionsFinancieres';
import {totalDepensesNormalise,totalEntreesNormalise} from './diagnostic';

/** Même formule F4, configurations applicables à la date examinée. */
export function habitudes(store:AppStore,dateISO:string){
 const charges=store.charges.map(c=>configurationChargePourDate(store,c.id,dateISO,c)||c);
 const sorties=totalDepensesNormalise(charges,'mois'),entrees=totalEntreesNormalise(store.entrees.map(e=>configurationEntreePourDate(store,e,dateISO)),'mois');
 return {dateISO,sorties,entrees,ratio:entrees>0?100*sorties/entrees:null};
}
