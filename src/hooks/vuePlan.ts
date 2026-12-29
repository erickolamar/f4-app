import type {PeriodeVue} from '../domain/periode';
/** La dernière vue ouverte dans le Plan, gardée le temps de l’utilisation seulement :
 * à chaque nouvelle ouverture de l’application, le Plan repart sur aujourd’hui. */
export interface VuePlan {vue:PeriodeVue;libre:boolean;du:string;au:string}
let memoire:VuePlan={vue:'jour',libre:false,du:'',au:''};
export const lireVuePlan=()=>memoire;
export function garderVuePlan(suite:Partial<VuePlan>){memoire={...memoire,...suite};}
