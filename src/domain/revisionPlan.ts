import {verifierPlanningFutur,verifierMiniPlanningFutur} from './protectionPlanning';
import type {AppStore,JournalEntry} from '../store/useAppStore';
import type {DiagnosticPlan,RevisionPlan} from './revisionTypes';
import {calculerResultats} from './resultats';
import {vueAjustement,empreinteAjustement} from './ajustements';
import {resoudreHorizon} from './horizon';
import {jourISO,fondsProgramme} from '../programmes/finance';
const copie=<T,>(v:T):T=>JSON.parse(JSON.stringify(v));
const uid=()=> 'revision-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
export function empreinteDiagnostic(root:AppStore,contexte='personnel',reference=jourISO()):string {
 const v=vueAjustement(root,contexte);
 if(contexte==='personnel')return JSON.stringify({reference,horizon:v.horizonResultats,fin:resoudreHorizon(v.horizonResultats,reference),finances:empreinteAjustement(root,contexte)});
 const p=root.programmes.items.find(p=>p.id===contexte)!;
 return JSON.stringify({reference,horizon:v.horizonResultats,p,lignes:root.programmes.lignes.filter(l=>l.programmeId===contexte),operations:root.programmes.operations.filter(o=>o.programmeId===contexte),mouvements:root.programmes.mouvements.filter(m=>m.source===contexte||m.destination===contexte),soldePrincipal:p.liaison==='independant'?undefined:root.soldeActuel});
}
export function diagnosticDuPlan(root:AppStore,contexte='personnel',format:DiagnosticPlan['format']='rapide',now=new Date().toISOString(),finAnalyse?:string):DiagnosticPlan {
 const reference=jourISO(new Date(now)),v=vueAjustement(root,contexte),fin=finAnalyse||resoudreHorizon(v.horizonResultats,reference,v.contexteMini?.finISO);
 return{id:uid(),contexte,dateHeure:now,referenceISO:reference,finISO:fin,empreinte:empreinteDiagnostic(root,contexte,reference),resultats:copie(calculerResultats(v,fin,reference)),format,horizon:copie(v.horizonResultats||{mois:1,mode:'mobile'})};
}
const rubriques=[['charges','charge'],['engagements','engagement'],['besoins','besoin'],['entrees','entree'],['epargnesRegulieres','epargne'],['investissements','investissement']] as const;
export function changementsPlan(avant:AppStore,apres:AppStore,contexte='personnel'):string[]{
 if(contexte!=='personnel'){const a=avant.programmes.lignes.filter(l=>l.programmeId===contexte),b=apres.programmes.lignes.filter(l=>l.programmeId===contexte);return[...new Set([...a,...b].filter(l=>JSON.stringify(a.find(x=>x.id===l.id))!==JSON.stringify(b.find(x=>x.id===l.id))).map(l=>l.libelle))];}
 const labels:string[]=[];for(const [cle]of rubriques){const a=avant[cle] as {id:string;libelle:string}[],b=apres[cle] as {id:string;libelle:string}[];for(const id of new Set([...a,...b].map(o=>o.id))){const x=a.find(o=>o.id===id),y=b.find(o=>o.id===id);if(JSON.stringify(x)!==JSON.stringify(y))labels.push((y||x)!.libelle);}}
 if(JSON.stringify(avant.horizonResultats)!==JSON.stringify(apres.horizonResultats))labels.push('Période d’analyse');return [...new Set(labels)];
}
/** Confirme la copie déjà diagnostiquée ; refuse une base périmée ou un faux mouvement d’argent. */
export function confirmerRevision(avant:AppStore,candidat:AppStore,actuel:AppStore,contexte='personnel',format:DiagnosticPlan['format']='rapide',libelle='Révision du plan',risqueAccepte=false,now=new Date().toISOString()):Partial<AppStore>{
 const reference=jourISO(new Date(now));
 if(empreinteDiagnostic(avant,contexte,reference)!==empreinteDiagnostic(actuel,contexte,reference)||empreinteAjustement(avant,'personnel')!==empreinteAjustement(actuel,'personnel')||JSON.stringify(avant.horizonsMini)!==JSON.stringify(actuel.horizonsMini)||JSON.stringify(avant.horizonResultats)!==JSON.stringify(actuel.horizonResultats))throw Error('Les données réelles ont changé. Actualisez le brouillon avant de confirmer.');
 if(candidat.soldeActuel!==avant.soldeActuel||JSON.stringify(candidat.validations.map(({qualificationInitiale,qualificationCourante,...v})=>v))!==JSON.stringify(avant.validations.map(({qualificationInitiale,qualificationCourante,...v})=>v))||JSON.stringify(candidat.suiviFinancier.encaissements)!==JSON.stringify(avant.suiviFinancier.encaissements)||candidat.programmes.items.some(p=>fondsProgramme(candidat.programmes,p.id)!==fondsProgramme(avant.programmes,p.id)))throw Error('Une révision de prévisions ne peut pas enregistrer un paiement, une réception ou un changement de solde. Enregistrez cette opération réelle séparément.');
 if(contexte==='personnel'){
  verifierPlanningFutur(avant,candidat,reference);
  const connus=calculerResultats(avant,resoudreHorizon(avant.horizonResultats,reference),reference).plan.echeances;
  for(const [cle,type]of [['charges','charge'],['engagements','engagement'],['besoins','besoin']] as const)for(const o of avant[cle])if(!candidat[cle].some(c=>c.id===o.id)&&connus.some(e=>e.source.type===type&&e.source.id===o.id&&e.reste>0&&e.statut!=='reportee'&&(e.dateISO<reference||e.paye>0)))throw Error('Ce poste porte encore une somme due. Conservez-le et gérez son échéance avant de supprimer ses prévisions.');
 }
 if(contexte!=='personnel')verifierMiniPlanningFutur(avant,candidat,contexte,reference);
 const id=uid(),dateHeure=now,travail={...candidat,journal:[...candidat.journal]},marque={etat:'confirmee' as const,revisionId:id,dateDecision:now};
 if(contexte==='personnel'){
  for(const [cle,typeObjet]of rubriques){const a=avant[cle] as any[],b=candidat[cle] as any[];const modifies=new Set([...a,...b].map(x=>x.id).filter(i=>JSON.stringify(a.find(x=>x.id===i))!==JSON.stringify(b.find(x=>x.id===i))));
   if(cle==='charges'||cle==='entrees'||cle==='besoins'||cle==='engagements')(travail as any)[cle]=b.map(x=>modifies.has(x.id)?{...x,planification:marque}:x);
   for(const i of modifies){const ancienne=a.find(x=>x.id===i),nouvelle=(travail[cle] as any[]).find(x=>x.id===i);if(!travail.journal.slice(avant.journal.length).some(j=>j.typeObjet===typeObjet&&(j.ancienneValeur?.id===i||j.nouvelleValeur?.id===i)))travail.journal.push({id:uid(),dateHeure,typeObjet,libelle:(nouvelle||ancienne)?.libelle||libelle,ancienneValeur:copie(ancienne||null),nouvelleValeur:copie(nouvelle||null),periodeDebut:now});}
  }
 }else{
  const precedentes=avant.programmes.lignes.filter(l=>l.programmeId===contexte);travail.programmes={...candidat.programmes,lignes:candidat.programmes.lignes.map(l=>l.programmeId===contexte&&JSON.stringify(precedentes.find(a=>a.id===l.id))!==JSON.stringify(l)?{...l,planification:marque,configuration:l.configuration?{...l.configuration,planification:marque}:l.configuration}:l)};
 }
 const b=diagnosticDuPlan(travail,contexte,format,now),a=diagnosticDuPlan(avant,contexte,format,now,b.finISO);
 if(b.resultats.analyse.dateRisqueISO&&!risqueAccepte)throw Error('Un risque reste signalé. Ajustez ou confirmez explicitement la poursuite avec ce risque.');
 const changements=changementsPlan(avant,travail,contexte),revision:RevisionPlan={id,contexte,dateHeure,format,libelle,avant:a,apres:b,changements,risqueAccepte};
 travail.journal.push({id,dateHeure,typeObjet:'validation',libelle,ancienneValeur:{finISO:a.finISO,isf:a.resultats.diagnostic.isf},nouvelleValeur:{contexte,finISO:b.finISO,isf:b.resultats.diagnostic.isf,revisionId:id,format,changements},commentaire:risqueAccepte?'Révision confirmée avec difficulté signalée.':'Révision confirmée après diagnostic.'});
 const patch:Partial<AppStore>={};for(const cle of Object.keys(travail) as (keyof AppStore)[]){if(cle!=='contexteRevision'&&typeof travail[cle]!=='function'&&JSON.stringify(avant[cle])!==JSON.stringify(travail[cle]))(patch as any)[cle]=travail[cle];}
 if(JSON.stringify(avant.plansAjustement)!==JSON.stringify(travail.plansAjustement)){
  const modifies=new Set((travail.plansAjustement||[]).filter(p=>JSON.stringify(p)!==JSON.stringify(avant.plansAjustement?.find(a=>a.id===p.id))).map(p=>p.id));
  for(const id of modifies)if(JSON.stringify(avant.plansAjustement?.find(p=>p.id===id))!==JSON.stringify(actuel.plansAjustement?.find(p=>p.id===id)))throw Error('Un ajustement a changé pendant la préparation. Recommencez avec les données actuelles.');
  patch.plansAjustement=[...(actuel.plansAjustement||[]).filter(p=>!modifies.has(p.id)),...(travail.plansAjustement||[]).filter(p=>modifies.has(p.id))];
 }
 patch.journal=[...actuel.journal,...travail.journal.filter(j=>!avant.journal.some(a=>a.id===j.id))];
 // Les rapports déjà conservés et les nouveaux faits éventuels ne sont jamais remplacés par une copie ancienne.
 patch.revisionsPlan=[...(actuel.revisionsPlan||[]),revision];patch.diagnosticsPlan=[...(actuel.diagnosticsPlan||[]),b];return patch;
}
