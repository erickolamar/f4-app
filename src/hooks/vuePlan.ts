import type {PeriodeVue} from '../domain/periode';
/** La dernière vue ouverte dans le Plan, gardée sur l’appareil. La première fois : aujourd’hui. */
export interface VuePlan {vue:PeriodeVue;libre:boolean;du:string;au:string}
const CLE='f4-plan-vue';
let memoire:VuePlan|undefined;
export function lireVuePlan():VuePlan{
 if(memoire)return memoire;
 let v:Partial<VuePlan>={};try{v=JSON.parse(globalThis.localStorage?.getItem(CLE)||'{}');}catch{}
 return memoire={vue:v.vue==='semaine'||v.vue==='mois'?v.vue:'jour',libre:v.libre===true,du:typeof v.du==='string'?v.du:'',au:typeof v.au==='string'?v.au:''};
}
export function garderVuePlan(suite:Partial<VuePlan>){memoire={...lireVuePlan(),...suite};try{globalThis.localStorage?.setItem(CLE,JSON.stringify(memoire));}catch{}}
