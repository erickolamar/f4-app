import type {AppStore} from '../store/useAppStore';
import {enumererEcheances} from './echeances';
import {verifierParametrageBudget} from './budgetsFinanciers';
import {jourISO,dateLocale,occurrencesProgramme} from '../programmes/finance';

/** Les prévisions ne peuvent réécrire les échéances passées, ni un paiement existant. */
export function verifierPlanningFutur(avant:AppStore,apres:AppStore,reference=jourISO()){
 for(const charge of apres.charges)if(JSON.stringify(charge)!==JSON.stringify(avant.charges.find(c=>c.id===charge.id)))verifierParametrageBudget(avant,charge,reference);
 const debut=dateLocale(reference);debut.setDate(debut.getDate()-730);
 const dates=new Set([jourISO(debut),...avant.engagements.flatMap(e=>[e.datePrevueRemb,...(e.echeances||[]).map(x=>x.date)]),...avant.besoins.map(b=>b.datePrevue),...avant.validations.flatMap(v=>[v.occurrenceISO,...(v.affectations||[]).map(a=>a.source.dateISO)])].filter((d):d is string=>!!d&&d.slice(0,10)<reference).map(d=>d.slice(0,10)));
 const verifier=(du:string,au:string)=>{
  const anciens=enumererEcheances(avant,du,au,reference),nouveaux=enumererEcheances(apres,du,au,reference);
  for(const e of anciens){const n=nouveaux.find(x=>x.cle===e.cle);if(!n||n.prevu!==e.prevu||n.paye!==e.paye)throw Error('Cette modification changerait une échéance passée. Conservez son montant d’origine et organisez le règlement futur ; une saisie erronée se corrige dans l’historique.');}
  for(const e of nouveaux)if(!anciens.some(x=>x.cle===e.cle))throw Error('Une modification du planning ne peut ajouter une échéance dans le passé.');
 };
 const hier=dateLocale(reference);hier.setDate(hier.getDate()-1);verifier(jourISO(debut),jourISO(hier));
 for(const d of dates)if(d<jourISO(debut))verifier(d,d);
 for(const cle of ['validations','reglements','ajustementsSolde','mouvementsSolde'] as const)if(JSON.stringify(avant[cle])!==JSON.stringify(apres[cle]))throw Error('Une révision du planning ne corrige pas les opérations réelles. Utilisez leur historique.');
 for(const cle of ['revisionsPlan','diagnosticsPlan'] as const)for(const ancien of avant[cle]||[])if(JSON.stringify(ancien)!==JSON.stringify((apres[cle]||[]).find(x=>x.id===ancien.id)))throw Error('Un diagnostic ou un rapport déjà conservé ne peut pas être remplacé par le nouveau planning.');
}

export function verifierMiniPlanningFutur(avant:AppStore,apres:AppStore,contexte:string,reference=jourISO()){
 const a=avant.programmes.items.find(p=>p.id===contexte),b=apres.programmes.items.find(p=>p.id===contexte);
 if(!a||!b)throw Error('Le projet à réviser est introuvable.');
 const hier=dateLocale(reference);hier.setDate(hier.getDate()-1);const fin=jourISO(hier);
 const signature=(root:AppStore,p:typeof a)=>occurrencesProgramme(root.programmes,p,p.debutISO,fin<p.finISO?fin:p.finISO).map(o=>({id:o.ligne.id,date:o.dateISO,prevu:o.prevu,paye:o.paye})).sort((x,y)=>(x.id+x.date).localeCompare(y.id+y.date));
 if(JSON.stringify(signature(avant,a))!==JSON.stringify(signature(apres,b)))throw Error('La consultation du projet ne peut modifier ses échéances passées. Conservez-les et paramétrez les échéances futures.');
 for(const cle of ['operations','mouvements','rapports'] as const)if(JSON.stringify(avant.programmes[cle])!==JSON.stringify(apres.programmes[cle]))throw Error('Les opérations et rapports du projet se corrigent ou se consultent dans leur historique.');
}
