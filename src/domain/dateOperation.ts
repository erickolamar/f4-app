import {dateValide,jourISO} from '../programmes/finance';
/** Une date métier reste telle quelle ; un instant UTC est regroupé au jour local. */
export function dateOperationLocale(valeur:string,dateISO?:string):string {
 if(dateValide(dateISO))return dateISO!;
 if(dateValide(valeur))return valeur;
 const instant=new Date(valeur);
 return Number.isNaN(instant.getTime())?'':jourISO(instant);
}
