/** Le rappel automatique du plan : ce qui n’a pas de date ou de montant, et ce dont la date est passée. */
import type {AppStore} from '../store/useAppStore';
import {jourISO} from '../programmes/finance';
import {aPlanifier,type APlanifier} from './aPlanifier';
import {enumererEcheances,type EcheanceResultat} from './echeances';
import {entreeApplicable} from './versionsFinancieres';

/** `echeance` : une date passée se reporte comme partout ailleurs (« Reporter cette échéance »), sans réécrire le passé. */
export type ARappeler=Omit<APlanifier,'type'>&{type:APlanifier['type']|'charge';retard:boolean;echeance?:EcheanceResultat};
export function rappelsPlan(root:AppStore,jour=jourISO(),sauf:string[]=[]):ARappeler[]{
 const incomplets=aPlanifier(root),vus=new Set(incomplets.map(e=>e.type+e.id));
 // Dépenses prévues une fois (besoins, engagements, reports) dont la date est passée et qui restent à payer.
 const unique=(e:EcheanceResultat)=>e.source.type!=='charge'||root.charges.some(c=>c.id===e.source.id&&c.periode==='Ponctuel');
 const debut=plus(jour,-730);
 const passes:ARappeler[]=enumererEcheances(root,debut,plus(jour,-1),jour)
  .filter(e=>unique(e)&&!e.budget&&e.reste>0&&e.statut!=='reportee'&&e.statut!=='annulee'&&!vus.has(e.source.type+e.source.id))
  .map(e=>({type:e.source.type as ARappeler['type'],id:e.source.id,libelle:e.libelle,montant:e.reste,dateISO:e.dateISO,retard:true,echeance:e}));
 // Lignes de coffre et prêts dont la date est passée.
 const autres:ARappeler[]=aPlanifier(root,true).filter(e=>(e.type==='coffre'||e.type==='entree')&&!vus.has(e.type+e.id)&&!!e.dateISO&&e.dateISO<jour).map(e=>({...e,retard:true}));
 return [...passes,...autres,...incomplets.map(e=>({...e,retard:!!e.dateISO&&e.dateISO<jour}))].filter(e=>!(e.type==='engagement'&&sauf.includes(e.id)));
}
const plus=(d:string,n:number)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return jourISO(x);};
/** La date proposée en un toucher : après la prochaine entrée certaine, sinon dans une semaine. */
export function dateProposee(root:Pick<AppStore,'entrees'>,jour=jourISO()){
 for(let n=1;n<=62;n++){const d=plus(jour,n);if(root.entrees.some(e=>e.certain!==false&&e.montant>0&&entreeApplicable(e,d)))return{date:d,apresEntree:true};}
 return{date:plus(jour,7),apresEntree:false};
}
