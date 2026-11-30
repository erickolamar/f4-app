import type {AppStore} from '../store/useAppStore';
import type {ReferenceEcheance} from './resultatsTypes';
import {enumererEcheances,type EcheanceResultat,cleEcheance} from './echeances';
import {calculerEcartsPeriode,type ObservationEcart,type EcartsPeriode,qualificationPaiement} from './ecarts';
import {periodesBudgets,paiementsBudgets,type PeriodeBudgetFinanciere} from './budgetsFinanciers';
import {etatBudgetPeriode,type ChargeBudget} from './budgets';
import {configurationChargePourDate} from './versionsCharges';
import {arrondi,budgetProgramme,dateLocale,dateValide,jourISO} from '../programmes/finance';
import {MAX_JOURS_PROJECTION} from './limitesProjection';

export interface PaiementAnalyse {id:string;libelle:string;dateISO:string;montant:number;programmeId?:string}
export interface PosteAnalyseDepenses {
 id:string;libelle:string;nature:ReferenceEcheance['type']|'budget'|'programme'|'hors_plan'|'a_qualifier';
 source?:ReferenceEcheance;programmeId?:string;
 reel:number;prevu?:number;affecte?:number;restePlanifie?:number;
 depassement:number;economieConfirmee:number;previsionFin?:number;
 etat:'depasse'|'rythme'|'a_verifier'|'en_cours'|'termine'|'hors_plan';
 paiements:PaiementAnalyse[];echeances:EcheanceResultat[];budgets:PeriodeBudgetFinanciere[];
}
export interface AnalyseDepenses {
 debutISO:string;finISO:string;referenceISO:string;reel:number;economiesConfirmees:number;
 postes:PosteAnalyseDepenses[];qualite:string[];economies:EcartsPeriode['economies'];
}
const clePoste=(s:Pick<ReferenceEcheance,'type'|'id'>)=>s.type+'|'+s.id;
const somme=(ns:number[])=>arrondi(ns.reduce((a,b)=>a+b,0));

/** Lecture seule du registre commun. Les dates de paiement restent celles de l'historique ;
 * les échéances et enveloppes servent uniquement à comprendre le rythme et ce qui reste. */
export function analyserDepenses(root:AppStore,debutISO:string,finISO:string,referenceISO=jourISO()):AnalyseDepenses {
 if(!dateValide(debutISO)||!dateValide(finISO)||!dateValide(referenceISO)||finISO<debutISO)throw Error('Choisissez une période valide.');
 if(Math.round((dateLocale(finISO).getTime()-dateLocale(debutISO).getTime())/86400000)>=MAX_JOURS_PROJECTION)throw Error('Limitez l’analyse à deux ans.');
 const finReelle=finISO<referenceISO?finISO:referenceISO;
 const ecarts=finReelle>=debutISO?calculerEcartsPeriode(root,debutISO,finReelle):undefined;
 const map=new Map<string,PosteAnalyseDepenses>(),qualite=new Set(ecarts?.alertesQualite||[]);
 const poste=(id:string,libelle:string,nature:PosteAnalyseDepenses['nature'],source?:ReferenceEcheance)=>{
  let p=map.get(id);if(!p){p={id,libelle,nature,source,reel:0,depassement:0,economieConfirmee:0,etat:'en_cours',paiements:[],echeances:[],budgets:[]};map.set(id,p);}return p;
 };
 const pourSource=(s:ReferenceEcheance,libelle:string)=>poste(clePoste(s),(s.type==='charge'?root.charges:s.type==='besoin'?root.besoins:root.engagements).find(c=>c.id===s.id)?.libelle||libelle,s.type,s);
 const paiements=root.validations.filter(v=>!v.annulePar&&!v.annulationDe);
 const echeances=root.echeancesMini||enumererEcheances(root,debutISO,finISO,referenceISO);
 const retrouvees=[...echeances];
 // Un report entrant dans la fenêtre conserve sa source, même située hors de ces dates.
 if(!root.contexteMini)for(const d of root.suiviFinancier.decisions.filter(d=>d.type==='reportee'&&!d.annulePar&&d.nouvelleDateISO&&d.nouvelleDateISO>=debutISO&&d.nouvelleDateISO<=finISO)){
  if(!retrouvees.some(e=>e.cle===cleEcheance(d.source)))retrouvees.push(...enumererEcheances(root,d.source.dateISO,d.source.dateISO,referenceISO).filter(e=>e.cle===cleEcheance(d.source)));
 }
 for(const e of retrouvees){if(e.budget||e.statut==='annulee'||e.dateISO<debutISO||e.dateISO>finISO)continue;pourSource(e.source,e.libelle).echeances.push(e);}

 const enveloppes=new Map<string,PeriodeBudgetFinanciere>();
 const ajouter=(p:PeriodeBudgetFinanciere)=>enveloppes.set(p.etat.chargeId+'|'+p.etat.debutISO+'|'+p.etat.finISO,p);
 if(!root.contexteMini){
  for(const p of periodesBudgets(root,debutISO,finISO,referenceISO))ajouter(p);
  const faits=paiementsBudgets(root).filter(p=>p.dateISO<=referenceISO),clotures=root.suiviFinancier.cloturesBudget||[];
  const autres=new Map<string,{chargeId:string;debutISO:string;finISO:string}>();
  for(const c of clotures)if(c.debutISO<=finISO&&c.finISO>=debutISO)autres.set(c.chargeId+'|'+c.debutISO+'|'+c.finISO,c);
  // Un paiement tardif ou anticipé reste relié à sa vraie enveloppe, sans la proratiser.
  for(const f of faits)if(f.dateISO>=debutISO&&f.dateISO<=finISO)autres.set(f.chargeId+'|'+f.debutISO+'|'+f.finISO,f);
  for(const [k,p]of autres){if(enveloppes.has(k))continue;const cloture=clotures.filter(c=>c.chargeId===p.chargeId&&c.debutISO===p.debutISO&&c.finISO===p.finISO&&c.dateValidation<=referenceISO).slice(-1)[0],cfg=configurationChargePourDate(root,p.chargeId,p.debutISO),c=cfg?.budget?cfg as ChargeBudget:cloture?.configuration;if(!c){qualite.add('Une ancienne enveloppe doit être vérifiée avant de comparer son plafond.');continue;}ajouter({configuration:c,cloture,etat:etatBudgetPeriode(c,p,referenceISO<p.debutISO?p.debutISO:referenceISO,faits,cloture)});}
  for(const p of enveloppes.values())poste('budget|'+p.configuration.id,p.configuration.libelle,'budget',{type:'charge',id:p.configuration.id,dateISO:p.etat.debutISO}).budgets.push(p);
  for(const p of root.programmes.items.filter(p=>p.liaison!=='independant')){
   const es=budgetProgramme(root.programmes,p).occurrences.filter(o=>o.ligne.nature==='depense'&&o.dateISO>=debutISO&&o.dateISO<=finISO);
   if(es.length){const a=poste('programme|'+p.id,p.titre,'programme');a.programmeId=p.id;a.prevu=somme(es.map(e=>e.prevu));a.affecte=somme(es.map(e=>e.paye));a.restePlanifie=somme(es.map(e=>e.reste));}
  }
 }
 const ajouterPaiement=(p:PosteAnalyseDepenses,o:ObservationEcart,montant:number,depassement=0)=>{
  p.reel=arrondi(p.reel+montant);p.depassement=arrondi(p.depassement+depassement);
  const a=p.paiements.find(a=>a.id===o.id);if(a)a.montant=arrondi(a.montant+montant);else p.paiements.push({id:o.validationId||o.imprevuId||o.id,libelle:o.libelle,dateISO:o.dateISO,montant,programmeId:o.programmeId});
 };
 for(const o of ecarts?.observations||[]){
  if(o.programmeId){const pr=root.programmes.items.find(p=>p.id===o.programmeId),p=poste('programme|'+o.programmeId,pr?.titre||o.libelle,'programme');p.programmeId=o.programmeId;ajouterPaiement(p,o,o.montant,o.depassement);continue;}
  const v=paiements.find(v=>v.id===o.validationId);
  if(v?.affectationBudget){const id=v.affectationBudget.chargeId,p=poste('budget|'+id,root.charges.find(c=>c.id===id)?.libelle||o.libelle,'budget',{type:'charge',id,dateISO:v.affectationBudget.debutISO});ajouterPaiement(p,o,o.montant);continue;}
  const q=v?qualificationPaiement(v):o.reference;
  if(q?.origine==='prevu'&&q.affectations.length&&Math.abs(somme(q.affectations.map(a=>a.montant))-o.montant)<.005){
   // Répartir par poste conserve un seul montant réel, même avec une avance multi-échéances.
   for(const a of q.affectations)ajouterPaiement(pourSource(a.source,o.libelle),o,a.montant);
   // Le dépassement consolidé est attribuable si les affectations portent sur un seul poste.
   const ids=[...new Set(q.affectations.map(a=>clePoste(a.source)))];if(ids.length===1)map.get(ids[0])!.depassement=arrondi(map.get(ids[0])!.depassement+o.depassement);
   else if(o.depassement>0)qualite.add('Un paiement réparti sur plusieurs postes comporte un dépassement à détailler.');
  }else ajouterPaiement(poste(o.statut==='hors_plan'?'hors_plan':'a_qualifier',o.statut==='hors_plan'?'Dépenses hors plan':'Paiements à qualifier',o.statut==='hors_plan'?'hors_plan':'a_qualifier'),o,o.montant,o.depassement);
 }
 for(const e of ecarts?.economies||[]){const p=e.programmeId?map.get('programme|'+e.programmeId):map.get('budget|'+e.source.id)||map.get(clePoste(e.source));if(p)p.economieConfirmee=arrondi(p.economieConfirmee+e.montant);}
 for(const p of map.values()){
  p.paiements.sort((a,b)=>b.dateISO.localeCompare(a.dateISO)||a.id.localeCompare(b.id));
  if(p.nature==='budget'){
   p.budgets.sort((a,b)=>b.etat.debutISO.localeCompare(a.etat.debutISO));
   p.etat=p.budgets.some(b=>b.etat.depassement>0)?'depasse':p.budgets.some(b=>b.etat.clotureARevoir||b.etat.termine&&!b.cloture)?'a_verifier':p.budgets.some(b=>b.etat.alerte==='rythme')?'rythme':p.budgets.length&&p.budgets.every(b=>b.etat.termine)?'termine':'en_cours';
   p.depassement=somme(p.budgets.map(b=>b.etat.depassement));continue;
  }
  if(p.echeances.length){p.prevu=somme(p.echeances.map(e=>e.prevu));p.affecte=somme(p.echeances.map(e=>e.paye));p.restePlanifie=somme(p.echeances.map(e=>e.reste));
   const passe=p.echeances.filter(e=>e.dateISO<referenceISO),attendu=somme(passe.map(e=>e.prevu)),consomme=somme(passe.map(e=>e.paye));
   if(referenceISO<=finISO&&attendu>0)p.previsionFin=arrondi(Math.max((p.affecte||0)+(p.restePlanifie||0),consomme/attendu*p.prevu));
  }
  p.etat=p.nature==='hors_plan'?'hors_plan':p.nature==='a_qualifier'?'a_verifier':p.depassement>0?'depasse':p.echeances.some(e=>e.verification==='a_verifier'&&e.reste>0)?'a_verifier':p.previsionFin!==undefined&&p.prevu!==undefined&&p.previsionFin>p.prevu?'rythme':finISO<referenceISO?'termine':'en_cours';
 }
 const postes=[...map.values()].sort((a,b)=>b.reel-a.reel||a.libelle.localeCompare(b.libelle));
 if(Math.abs(somme(postes.map(p=>p.reel))-(ecarts?.depensesReelles||0))>.005)throw Error('La répartition des dépenses doit être vérifiée.');
 return {debutISO,finISO,referenceISO,reel:ecarts?.depensesReelles||0,economiesConfirmees:ecarts?.economiesConfirmees||0,postes,qualite:[...qualite],economies:ecarts?.economies||[]};
}

/** Les anciennes clôtures restent consultables ; seule la dernière version est appréciée. */
export function bilansBudgets(root:AppStore,referenceISO=jourISO()):PeriodeBudgetFinanciere[]{
 const map=new Map<string,NonNullable<AppStore['suiviFinancier']['cloturesBudget']>[number]>();
 for(const c of root.suiviFinancier.cloturesBudget||[])if(c.dateValidation<=referenceISO)map.set(c.chargeId+'|'+c.debutISO+'|'+c.finISO,c);
 const faits=paiementsBudgets(root).filter(p=>p.dateISO<=referenceISO);
 return [...map.values()].map(c=>({configuration:c.configuration,cloture:c,etat:etatBudgetPeriode(c.configuration,c,referenceISO,faits,c)})).sort((a,b)=>b.etat.finISO.localeCompare(a.etat.finISO)||a.configuration.libelle.localeCompare(b.configuration.libelle));
}
