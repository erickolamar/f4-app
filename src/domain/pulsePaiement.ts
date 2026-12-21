import type {AppStore} from '../store/useAppStore';
import type {CommandeFinanciere} from './resultatsTypes';
import {configurationChargePourDate,enumererEcheances,type EcheanceResultat} from './echeances';
import {nonConsommationsPourPaiement} from './suiviEcheances';
import {periodesBudgets} from './budgetsFinanciers';

export type PaiementPulse=Extract<CommandeFinanciere,{type:'payer'}>;
export type NaturePaiementPulse='partiel'|'exception'|'avance'|'depassement';
export interface ChoixPaiementPulse {empreinte:string;source?:EcheanceResultat['source'];nature?:NaturePaiementPulse;distinct?:boolean}

/** Lecture seule, commune à l'aperçu Pulse et à l'enregistrement traditionnel. */
export function candidatsPaiement(s:AppStore,c:PaiementPulse,echeances:EcheanceResultat[]):EcheanceResultat[]{
 const disponibles=c.source?(s.echeancesMini||enumererEcheances(s,c.source.dateISO,c.source.dateISO)):echeances;
 const es=disponibles.filter(e=>e.reste>0&&(!!c.source||e.dateISO>=c.dateISO||e.paye>0||e.source.type!=='charge'||s.charges.some(x=>x.id===e.source.id&&(x.echelonne||['Mensuel','Ponctuel'].includes(x.periode))))&&(c.source?e.source.id===c.source.id&&e.source.type===c.source.type&&e.source.dateISO===c.source.dateISO:e.libelle.trim().toLocaleLowerCase()===c.libelle.trim().toLocaleLowerCase())).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
 for(const e of nonConsommationsPourPaiement(s,c.source?.dateISO||c.dateISO,c.source?undefined:c.libelle)){
  if(c.source&&(c.source.type!==e.source.type||c.source.id!==e.source.id))continue;
  if(!es.some(x=>x.cle===e.cle))es.push(e);
 }
 if(!c.source){const lib=c.libelle.trim().toLocaleLowerCase();for(const {configuration:b,etat:e} of periodesBudgets(s,c.dateISO,c.dateISO,c.dateISO)){
  const nom=b.libelle.trim().toLocaleLowerCase();if(lib!==nom&&!lib.startsWith(nom+' '))continue;
  if(es.some(x=>x.source.type==='charge'&&x.source.id===b.id))continue;
  es.push({cle:'budget|'+b.id+'|'+e.debutISO,source:{type:'charge',id:b.id,dateISO:c.dateISO},dateISO:c.dateISO,dateInitialeISO:c.dateISO,libelle:b.libelle,prevu:e.plafond,paye:e.depense,reste:e.reste,economie:0,statut:e.reste>0?'a_venir':'reglee',imprevuOrigine:false,budget:{chargeId:b.id,debutISO:e.debutISO,finISO:e.finISO,reserve:false}});
 }}
 return es;
}

/** Une décision est attachée à un brouillon et à l'état des échéances concernées.
 * Une modification du montant, de la date, du compte ou du reste dû l'invalide.
 * Aucun consentement financier n'est mémorisé comme préférence générale. */
export function empreintePaiement(c:PaiementPulse,es:EcheanceResultat[],contexte='personnel',compteId?:string){
 return JSON.stringify([c.id,contexte,c.montant,c.dateISO,c.libelle.trim().toLocaleLowerCase(),c.compteId||compteId,c.source,es.map(e=>[e.cle,e.reste,e.paye,e.budget])]);
}
export function appliquerChoixPulse(c:PaiementPulse,es:EcheanceResultat[],choix:ChoixPaiementPulse|undefined,contexte='personnel',compteId?:string):PaiementPulse{
 if(!choix||choix.empreinte!==empreintePaiement(c,es,contexte,compteId))return c;
 return {...c,source:choix.distinct?undefined:choix.source||c.source,
  ...(choix.nature==='partiel'?{soldeOccurrence:false}:choix.nature==='exception'?{soldeOccurrence:true}:choix.nature==='avance'?{avancerSurplus:true}:choix.nature==='depassement'?{avancerSurplus:false}:{})};
}
export function budgetPaiement(s:AppStore,c:PaiementPulse){return c.source?.type==='charge'&&configurationChargePourDate(s,c.source.id,c.source.dateISO)?.budget;}
