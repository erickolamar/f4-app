import {habitudes} from './habitudesFinancieres';
export {habitudes} from './habitudesFinancieres';
import {configurationEntreePourDate} from './versionsFinancieres';
import type {AppStore} from '../store/useAppStore';
import {calculerResultats,prochaineEntreeCertaine} from './resultats';
import {simulerAjustement,ajouterModificationPlan,cibleConfig,type PlanAjustement,type ModificationPlan} from './ajustements';
import {fluxExplication,type CibleAjustement} from './exploration';
import {configurationChargePourDate} from './echeances';
import {totalDepensesNormalise,totalEntreesNormalise,detecterJoursDifficiles} from './diagnostic';
import {jourISO,dateLocale,dateValide} from '../programmes/finance';

export type EtapeProgramme='tenir'|'avenir'|'isf'|'habitudes';
/** Classe les pistes, sans supposer qu'une obligation fixe peut être annulée. */
export function programmeAjustement(root:AppStore,p:PlanAjustement,now=new Date().toISOString()){
 const simulation=simulerAjustement(root,p,now),r=simulation.resultats,vue=simulation.vue;
 const prochaine=prochaineEntreeCertaine(vue.entrees,p.debutISO,p.finISO,vue),finCourt=prochaine||p.finISO;
 const court=r.diagnostic.serie.filter(j=>j.iso<=finCourt),risqueCourt=r.diagnostic.soldeInitial<0?{iso:p.debutISO,solde:r.diagnostic.soldeInitial}:court.find(j=>j.solde<0);
 const actuels=detecterJoursDifficiles(r.diagnostic.serie.filter(j=>j.iso>finCourt));
 const anciens=detecterJoursDifficiles(p.avant.soldesJournaliers.filter(([iso])=>iso>finCourt).map(([iso,solde])=>({iso,solde,date:dateLocale(iso),entrees:0,sorties:0,epargne:0,placements:0,details:[]}))).filter(j=>j.finISO>finCourt);
 const chevauche=(a:{debutISO:string;finISO:string},b:{debutISO:string;finISO:string})=>a.debutISO<=b.finISO&&b.debutISO<=a.finISO;
 // Chaque épisode simulé reste distinct, même si un essai scinde un ancien épisode.
 const episodes=[...actuels.map(courant=>{const points=p.avant.soldesJournaliers.filter(([d])=>d>=courant.debutISO&&d<=courant.finISO);return {...courant,montantNecessaire:Math.max(0,-Math.min(0,...points.map(([,s])=>s))),courant};}),...anciens.filter(a=>!actuels.some(b=>chevauche(a,b))).map(a=>({...a,courant:null}))].sort((a,b)=>a.debutISO.localeCompare(b.debutISO));
 const flux=fluxExplication(vue,r);
 const pistes=(jusqua:string)=>{
  const groupes=new Map<string,{cible:CibleAjustement;libelle:string;montant:number;premiereDate:string;raison:string}>();
  for(const f of flux){if(!f.source||f.compartiment==='entrees'||f.dateISO>jusqua)continue;
   const cle=f.source.type+'|'+f.source.id,actuel=groupes.get(cle);
   if(actuel)actuel.montant+=f.montant;else groupes.set(cle,{cible:{...f.source,dateISO:['charge','programme'].includes(f.source.type)?undefined:f.source.dateISO},libelle:f.libelle,montant:f.montant,premiereDate:f.dateISO,raison:f.source.type==='programme'?'Fonds du projet · à revoir dans sa Mini F4':'Sortie simulée avant la date examinée'});
  }
  return [...groupes.values()].sort((a,b)=>a.premiereDate.localeCompare(b.premiereDate)||b.montant-a.montant);
 };
 return {simulation,r,vue,prochaine,finCourt,risqueCourt,episodes,pistes,
  manqueCourt:Math.max(0,-Math.min(r.diagnostic.soldeInitial,...court.map(j=>j.solde))),
  avantHabitudes:p.contexte!=='personnel'?null:habitudes(root,p.finISO),apresHabitudes:vue.contexteMini?null:habitudes(vue,p.finISO),
 };
}

/** Une difficulté créée avant le curseur doit être revue ; une acceptation vaut pour son montant et ses dates. */
export function selectionnerEpisodeProgramme(episodes:ReturnType<typeof programmeAjustement>['episodes'],p:Pick<PlanAjustement,'episodeISO'|'acceptations'>){
 const exact=episodes.findIndex(e=>e.debutISO===p.episodeISO),suivant=p.episodeISO?episodes.findIndex(e=>e.debutISO>=p.episodeISO!):0;
 const index=exact>=0?exact:suivant>=0?suivant:Math.max(0,episodes.length-1);
 const nouveau=episodes.findIndex((e,i)=>i<index&&e.courant&&!p.acceptations?.includes('risque:'+e.debutISO+':'+e.courant.finISO+':'+e.courant.montantNecessaire));
 return nouveau>=0?nouveau:index;
}

export interface RechercheDate {debutISO:string;finISO:string;autorise:boolean;plancherISF?:number;joursAutorises?:number[];signal?:AbortSignal;onProgress?:(nombre:number)=>void}
/** Recherche exacte, bornée et annulable. Aucun paiement ni plan réel n'est écrit. */
export async function chercherDateAdmissible(root:AppStore,p:PlanAjustement,cible:CibleAjustement,options:RechercheDate,now=new Date().toISOString()){
 if(!options.autorise)throw Error('Confirmez que cette échéance peut être déplacée.');
 if(!dateValide(options.debutISO)||!dateValide(options.finISO)||options.debutISO<p.debutISO||options.finISO>p.finISO||options.debutISO>options.finISO)throw Error('Choisissez des dates dans la période du plan.');
 if(options.plancherISF!==undefined&&(!Number.isFinite(options.plancherISF)||options.plancherISF< -100||options.plancherISF>100))throw Error('Plancher ISF invalide.');
 const base=simulerAjustement(root,p,now),cfg=cibleConfig(base.vue,cible),e=base.resultats.plan.echeances.find(e=>e.source.type===cible.type&&e.source.id===cible.id&&(!cible.dateISO||e.source.dateISO===cible.dateISO)&&e.reste>0&&e.paye===0);
 if(!e)throw Error('Aucune échéance sans paiement ne peut être déplacée ici.');
 const soldes=new Map(base.resultats.diagnostic.serie.map(j=>[j.iso,j.solde]));let testes=0;
 for(let d=dateLocale(options.debutISO);jourISO(d)<=options.finISO;d.setDate(d.getDate()+1)){
  if(options.signal?.aborted)throw Error('Recherche annulée.');
  const jours=options.joursAutorises||(cfg?.periode==='Lun-Ven'?[1,2,3,4,5]:cfg?.periode==='Sam-Dim'?[0,6]:undefined);if(jours&&!jours.includes(d.getDay()))continue;
  const dateISO=jourISO(d),m:ModificationPlan={id:'date-recherche-'+e.cle,cible:{...cible,dateISO:e.source.dateISO},libelle:e.libelle,montant:e.reste,nouvelleDateISO:dateISO,motif:'Date admissible recherchée sur le plan cumulé'};
  const test=simulerAjustement(root,ajouterModificationPlan(p,m),now);testes++;
  const nouveaux=test.resultats.diagnostic.serie.some(j=>j.solde<0&&j.solde<(Math.min(0,soldes.get(j.iso)??0))-.005);
  const indice=test.resultats.diagnostic.isfCalculable!==false?test.resultats.diagnostic.isf:null;
  const soutenable=(test.resultats.diagnostic.serie.find(j=>j.iso===dateISO)?.solde??-Infinity)>=0;
  if(soutenable&&!nouveaux&&(options.plancherISF===undefined||indice!==null&&indice>=options.plancherISF))return {dateISO,modification:m,testes,minimum:test.resultats.diagnostic.soldeMin,risquesRestants:test.resultats.diagnostic.joursDifficiles.length,horizon:p.finISO};
  if(testes%4===0){options.onProgress?.(testes);await new Promise(resolve=>setTimeout(resolve,0));}
 }
 return null;
}
