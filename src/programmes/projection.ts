import type {DonneesEcheances} from '../domain/echeances';
import {indicePlan} from '../domain/isfPlan';
import { construireDiagnostic, type EntreesDiagnostic } from '../domain/diagnostic';
import type { Programme, ProgrammesState } from './types';
import { budgetProgramme, dateLocale, dateValide, fondsProgramme, jourISO, reserveTotale, arrondi } from './finance';
export function diagnosticProgramme(state:ProgrammesState,p:Programme,soldePersonnel:number,reference=jourISO(),personnel?:Partial<EntreesDiagnostic>&Partial<DonneesEcheances>,finAnalyse?:string) {
 const b=budgetProgramme(state,p), fonds=fondsProgramme(state,p.id);
 const reserveMobilisable=Math.max(0,Math.min(p.reserve,soldePersonnel-(reserveTotale(state)-p.reserve)));
 const cible=finAnalyse&&finAnalyse<p.finISO?finAnalyse:p.finISO;
 const fin=cible<reference?reference:cible;
 const restes=b.occurrences.filter(o=>o.reste>0&&o.dateISO<=fin);
 const charges=restes.filter(o=>o.ligne.nature==='depense').map(o=>({id:o.ligne.id+'|'+o.dateISO,libelle:o.ligne.libelle,montant:o.reste,type:'Fixe' as const,periode:'Ponctuel',dateSpecifique:o.dateISO<reference?reference:o.dateISO}));
 const entrees=restes.filter(o=>o.ligne.nature==='entree'&&o.ligne.certain).map(o=>({id:o.ligne.id+'|'+o.dateISO,libelle:o.ligne.libelle,montant:o.reste,periode:'Ponctuel',dateSpecifique:o.dateISO<reference?reference:o.dateISO,certain:true}));
 const mouvements=state.mouvements.filter(m=>m.destination===p.id&&m.statut==='prevu'&&m.certain&&m.dateISO<=fin).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
 const restitutions=state.mouvements.filter(m=>m.source===p.id&&m.destination==='principal'&&m.statut==='prevu'&&m.certain&&m.dateISO<=fin);
 let reserveTransferee=reserveMobilisable;
 const datesFinancement=[...new Set([...mouvements.map(m=>m.dateISO<reference?reference:m.dateISO),...restes.map(o=>o.dateISO<reference?reference:o.dateISO)])].sort();
 for(const date of datesFinancement){
  for(const o of restes.filter(o=>o.ligne.nature==='entree'&&o.ligne.certain&&o.ligne.payeur==='principal'&&(o.dateISO<reference?reference:o.dateISO)===date))reserveTransferee+=o.reste;
  for(const m of mouvements.filter(m=>(m.dateISO<reference?reference:m.dateISO)===date)){
   const depuisReserve=m.source==='principal'?Math.min(Math.max(0,reserveTransferee),m.montant):0;
   reserveTransferee-=depuisReserve;const ajout=m.montant-depuisReserve;
   if(ajout>0)entrees.push({id:m.id,libelle:'Financement attendu',montant:ajout,periode:'Ponctuel',dateSpecifique:date,certain:true});
  }
  for(const o of restes.filter(o=>o.ligne.nature==='depense'&&o.ligne.payeur==='principal'&&(o.dateISO<reference?reference:o.dateISO)===date))reserveTransferee-=o.reste;
 }
 const diagnostic=construireDiagnostic({charges,entrees,engagements:[],besoins:[],soldeInitial:fonds+reserveMobilisable,fluxProgrammes:restitutions.map(m=>({dateISO:m.dateISO,montant:m.montant,sens:'sortie' as const,nature:'financement' as const,libelle:'Restitution prévue vers F4',programmeId:p.id}))},dateLocale(reference),dateLocale(fin));
 const horsDates=state.lignes.some(l=>l.programmeId===p.id&&!l.annulee&&(!dateValide(l.dateISO)||l.dateISO!<p.debutISO||l.dateISO!>p.finISO||!!l.finISO&&l.finISO>p.finISO));
 const horizonTronque=jourISO(diagnostic.fin)!==fin;
 const detailPresent=state.lignes.some(l=>l.programmeId===p.id&&!l.annulee&&l.nature==='depense');
 const complet=!horsDates&&(p.interfaceF4?detailPresent:b.nonVentile===0)&&!horizonTronque&&p.statut!=='brouillon';
 const depensesRealisees=arrondi(state.operations.filter(o=>o.programmeId===p.id&&o.nature==='depense'&&o.dateISO<=fin&&!o.annulationDe&&!state.operations.some(a=>a.annulationDe===o.id)).reduce((n,o)=>n+o.montant,0));
 const ressources=arrondi(fonds+reserveMobilisable+diagnostic.totalEntrees+depensesRealisees-diagnostic.totalPlacements);
 const isf=ressources>0?indicePlan({entrees:ressources,depenses:diagnostic.totalSorties+depensesRealisees,epargne:0,placements:0}):null;
 // Contrôle du compte payeur : un fonds détenu ne finance pas silencieusement un paiement personnel.
 let pool=fonds,reserve=reserveMobilisable;let compteRisque:string|null=null,manqueCompte=0;
 const restitutionsARevoir:{mouvementId:string;dateISO:string;montant:number;manque:number}[]=[];
 for(const jour of diagnostic.serie){
  for(const m of mouvements.filter(m=>(m.dateISO<reference?reference:m.dateISO)===jour.iso)){
   pool+=m.montant;if(m.source==='principal')reserve-=Math.min(reserve,m.montant);
  }
  for(const o of restes.filter(o=>o.ligne.nature==='entree'&&o.ligne.certain&&(o.dateISO<reference?reference:o.dateISO)===jour.iso)){if(o.ligne.payeur==='programme')pool+=o.reste;else reserve+=o.reste;}
  for(const o of restes.filter(o=>o.ligne.nature==='depense'&&(o.dateISO<reference?reference:o.dateISO)===jour.iso)){
   if(o.ligne.payeur==='programme')pool-=o.reste;else reserve-=o.reste;
  }
  for(const m of restitutions.filter(m=>(m.dateISO<reference?reference:m.dateISO)===jour.iso).sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.id.localeCompare(b.id))){
   const manque=arrondi(Math.max(0,m.montant-Math.max(0,pool)));
   if(manque>0)restitutionsARevoir.push({mouvementId:m.id,dateISO:jour.iso,montant:m.montant,manque});
   pool=arrondi(pool-m.montant);
  }
  const manque=Math.max(0,-pool,-reserve);
  if(manque>0&&!compteRisque)compteRisque=jour.iso;
  manqueCompte=Math.max(manqueCompte,manque);
 }
 const rupture=diagnostic.serie.find(j=>j.solde<0)?.iso||null;
 let risquePersonnel:string|null=null,manquePersonnel=0;
 if(personnel){
  const global=construireDiagnostic({contexteBudget:personnel.contexteBudget||(personnel.validations&&personnel.suiviFinancier&&personnel.reglements?personnel as DonneesEcheances:undefined),referenceBudgetISO:reference,charges:personnel.charges||[],entrees:personnel.entrees||[],engagements:personnel.engagements||[],besoins:personnel.besoins||[],investissements:personnel.investissements,epargnesRegulieres:personnel.epargnesRegulieres,soldeInitial:soldePersonnel,programmes:state},dateLocale(reference),dateLocale(fin));
  const dates=new Set([...mouvements.filter(m=>m.source==='principal').map(m=>m.dateISO<reference?reference:m.dateISO),...restes.filter(o=>o.ligne.nature==='depense'&&o.ligne.payeur==='principal').map(o=>o.dateISO<reference?reference:o.dateISO)]);
  const deficit=global.serie.find(j=>dates.has(j.iso)&&j.solde<0);
  if(deficit){risquePersonnel=deficit.iso;manquePersonnel=Math.abs(deficit.solde);}
 }
 const dateRisque=[rupture,compteRisque,risquePersonnel].filter(Boolean).sort()[0]||null;
 const retard=restes.filter(o=>o.ligne.nature==='depense'&&o.dateISO<reference);
 const statut=dateRisque?'risque':!complet?'partiel':ressources===0?'a_financer':'couvert';
 return {...diagnostic,...b,fonds,reserveMobilisable,ressources,isf,complet,horizonTronque,dateRisque,manque:Math.max(0,-diagnostic.soldeMin,manqueCompte,manquePersonnel),statut,retard,restitutionsARevoir,
  prevuADate:b.occurrences.filter(o=>o.ligne.nature==='depense'&&o.dateISO<=reference).reduce((n,o)=>n+o.prevu,0),
  rythmeEcart:arrondi(b.depense-b.occurrences.filter(o=>o.ligne.nature==='depense'&&o.dateISO<=reference).reduce((n,o)=>n+o.prevu,0)),
  verdict:dateRisque?(risquePersonnel===dateRisque?'Financement F4 à sécuriser le ':'Risque le ')+dateRisque:!complet?'Projection partielle':ressources===0?'À financer':'Fin du programme couverte'};
}
export function snapshotRapport(state:ProgrammesState,p:Programme,soldePersonnel:number,debutISO:string,finISO:string,personnel?:Partial<EntreesDiagnostic>&Partial<DonneesEcheances>) {
 const d=diagnosticProgramme(state,p,soldePersonnel,jourISO(),personnel);
 const operations=state.operations.filter(o=>o.programmeId===p.id&&o.dateISO>=debutISO&&o.dateISO<=finISO);
 const effectives=operations.filter(o=>!o.annulationDe&&!state.operations.some(a=>a.annulationDe===o.id));
 const depenses=effectives.filter(o=>o.nature==='depense').reduce((n,o)=>n+o.montant,0);
 const prevu=budgetProgramme(state,p).occurrences.filter(o=>o.ligne.nature==='depense'&&o.dateISO>=debutISO&&o.dateISO<=finISO).reduce((n,o)=>n+o.prevu,0);
 return {programme:{...p},debutISO,finISO,fonds:d.fonds,reserve:p.reserve,prevu:arrondi(prevu),reel:arrondi(depenses),ecart:arrondi(depenses-prevu),imprevus:arrondi(effectives.filter(o=>o.nature==='depense'&&o.imprevuOrigine).reduce((n,o)=>n+o.montant,0)),
 financementRecu:arrondi(state.mouvements.filter(m=>m.destination===p.id&&m.statut==='confirme').reduce((n,m)=>n+m.montant,0)+effectives.filter(o=>o.nature==='entree'&&o.compte==='programme').reduce((n,o)=>n+o.montant,0)),
 projectionHorizon:{du:jourISO(d.debut),au:jourISO(d.fin)},soldeMinimum:d.soldeMin,dateRisque:d.dateRisque,joursDifficiles:d.joursDifficiles,verdict:p.statut==='termine'?'Programme clôturé':d.verdict,resteNonRealise:budgetProgramme(state,p).occurrences.filter(o=>o.ligne.nature==='depense').reduce((n,o)=>n+o.reste,0),projectionComplete:d.complet,operations:operations.map(o=>({...o})),mouvements:state.mouvements.filter(m=>m.programmeId===p.id).map(m=>({...m})),lignes:state.lignes.filter(l=>l.programmeId===p.id).map(l=>({...l})),isf:d.isf};
}
