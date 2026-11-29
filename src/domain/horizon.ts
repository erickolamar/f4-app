import {MAX_JOURS_PROJECTION} from './limitesProjection';
import {dateLocale,dateValide,jourISO} from '../programmes/finance';
/** Compatibilité : une ancienne fin explicite reste fixe ; aucune intention n'est inventée. */
export interface HorizonAnalyse {mode?:'mobile'|'fixe';mois:1|3|6;finISO?:string;debutISO?:string}
export const modeHorizon=(h?:HorizonAnalyse):'mobile'|'fixe'=>h?.mode||(h?.finISO?'fixe':'mobile');
export function finHorizon(mois:number,reference=new Date()):string {
 const date=new Date(reference.getFullYear(),reference.getMonth()+mois,reference.getDate());
 if(date.getDate()!==reference.getDate())date.setDate(0);
 return jourISO(date);
}
export function resoudreHorizon(h?:HorizonAnalyse,referenceISO=jourISO(),finProjet?:string):string {
 const demandee=h?(modeHorizon(h)==='fixe'?h.finISO:finHorizon(h.mois,dateLocale(referenceISO))):finProjet||finHorizon(1,dateLocale(referenceISO));
 const limite=dateLocale(referenceISO);limite.setDate(limite.getDate()+MAX_JOURS_PROJECTION-1);
 const dates=[dateValide(demandee)?demandee!:referenceISO,jourISO(limite),...(finProjet?[finProjet]:[])];
 return dates.sort()[0]<referenceISO?referenceISO:dates.sort()[0];
}
