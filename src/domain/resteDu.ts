import type {AppStore,Engagement} from '../store/useAppStore';

/** Le reste d’un achat payé en partie est dû depuis le jour de l’achat tant qu’aucune date n’est choisie.
 * La date est lue, jamais écrite : les données enregistrées ne changent pas. */
export function dateEngagement(root:Partial<Pick<AppStore,'validations'>>,e:Engagement):string|undefined{
 return e.datePrevueRemb||(!e.echelonne&&e.id.startsWith('du-')?root.validations?.find(v=>v.id===e.id.slice(3))?.date:undefined);
}
export function engagementsDates(root:Pick<AppStore,'engagements'>&Partial<Pick<AppStore,'validations'>>):Engagement[]{
 let change=false;const l=root.engagements.map(e=>{const d=dateEngagement(root,e);if(d===e.datePrevueRemb)return e;change=true;return{...e,datePrevueRemb:d};});
 return change?l:root.engagements;
}
