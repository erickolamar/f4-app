/** Les options du Plan sont demandées depuis la première ligne et ouvertes par l'écran Plan. */
export type OptionPlan='rapport'|'ecarts';
let ecoute:((o:OptionPlan)=>void)|undefined;
export const demanderOptionPlan=(o:OptionPlan)=>ecoute?.(o);
export function ecouterOptionsPlan(f:(o:OptionPlan)=>void){ecoute=f;return()=>{if(ecoute===f)ecoute=undefined;};}
