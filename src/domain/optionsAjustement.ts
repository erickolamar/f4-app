import type {CibleAjustement} from './exploration';
import type {EcheanceResultat} from './echeances';

export type OutilAjustement='montant'|'pourcentage'|'moyenne'|'maximum'|'exception'|'exclusion'|'decaler'|'fractionner'|'dateSure'|'durable'|'supprimer'|'remplacement';
/** Une seule politique pour le menu, la fiche et l'éditeur, sans changer le calendrier. */
export function optionsAjustement(cible:CibleAjustement,cfg:any,echeances:EcheanceResultat[],reference:string,comparables=0){
 const futures=echeances.filter(e=>e.source.type===cible.type&&e.source.id===cible.id&&e.dateISO>=reference&&e.reste>0&&e.paye===0&&(!cible.dateISO||e.source.dateISO===cible.dateISO));
 const recurrente=cible.type==='charge'&&!!cfg&&!cfg.echelonne&&!!cfg.periode&&!['Ponctuel','N/A'].includes(cfg.periode);
 const quotidienne=recurrente&&['Tous les jours','Lun-Ven','Sam-Dim'].includes(cfg.periode);
 const outils:OutilAjustement[]=futures.length&&!cfg?.budget?['montant','decaler','fractionner','dateSure','pourcentage',...(recurrente?['exception','exclusion'] as OutilAjustement[]:[]),...(comparables>=2&&cfg?.type==='Variable'?['moyenne','maximum'] as OutilAjustement[]:[]),...(futures.some(e=>e.statut==='impayee')?[]:['supprimer'] as OutilAjustement[])]:[];
 return{futures,recurrente,quotidienne,outils,courants:outils.filter(o=>['montant','decaler',recurrente?'exclusion':'fractionner'].includes(o)).slice(0,3),joursDisponibles:quotidienne};
}
