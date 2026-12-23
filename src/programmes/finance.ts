import {entreeApplicable} from '../domain/versionsFinancieres';
import type {ValidationSuivi,Charge} from '../store/useAppStore';
import type { LigneProgramme, Programme, ProgrammesState, OccurrenceProgramme, OperationProgramme } from './types';
import {getMontantChargePourDate} from '../domain/charges';
import { chargeEstApplicableLeJour } from '../domain/charges';
import {montantLie} from '../domain/resultatsTypes';
export const PROGRAMME_CALCUL_VERSION = 1;
export function programmesVides(): ProgrammesState { return {schemaVersion:1,items:[],lignes:[],mouvements:[],operations:[],evenements:[],rapports:[],commandes:[]}; }
export function normaliserProgrammes(value?: Partial<ProgrammesState> | null): ProgrammesState {
 if (!value) return programmesVides();
 if (value.schemaVersion && value.schemaVersion !== 1) throw new Error('Version des programmes non prise en charge. Les données sont conservées.');
 return {...programmesVides(),...value};
}
export function jourISO(date = new Date()): string { return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0'); }
export function dateLocale(iso: string): Date { const [y,m,d]=iso.split('-').map(Number); return new Date(y,m-1,d); }
export function dateValide(iso?: string): boolean { return !!iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) && jourISO(dateLocale(iso))===iso; }
export function arrondi(n: number): number { return Math.round((n+Number.EPSILON)*100)/100; }
export function montantValide(n: number): boolean { return Number.isFinite(n) && arrondi(n)>0 && n<=1e12; }
export function fondsProgramme(state: ProgrammesState, id: string): number {
 const fonds=state.mouvements.filter(m=>m.statut==='confirme').reduce((n,m)=>n+(m.destination===id?m.montant:0)-(m.source===id?m.montant:0),0);
 const operations=state.operations.filter(o=>o.programmeId===id&&o.compte==='programme').reduce((n,o)=>n+(o.nature==='entree'?o.montant:-o.montant),0);
 return arrondi(fonds+operations);
}
export function reserveTotale(state: ProgrammesState): number { return arrondi(state.items.reduce((n,p)=>n+p.reserve,0)); }
export function cleSource(source: Programme['source']): string { return source?source.type+'|'+source.id+'|'+source.dateISO:''; }
export function programmePourSource(state: ProgrammesState, type: string, id: string, date?: string): Programme | undefined {
 return state.items.find(p=>p.source?.type===type&&p.source.id===id&&(!date||p.source.dateISO===date));
}
/** Part d'un paiement affectée à une occurrence ; le montant global ne se répète jamais. */
export const partPropre=(o:Pick<OperationProgramme,'montant'|'liaisons'|'ligneId'>)=>o.ligneId?arrondi(o.montant-(o.liaisons||[]).reduce((n,l)=>n+(l.apart?l.montant:0),0)):o.montant;
export function partOperationProgramme(o:OperationProgramme,ligneId:string,dateISO:string){return (o.liaisons||[]).reduce((n,l)=>n+(l.source.id===ligneId&&l.source.dateISO===dateISO?l.montant:0),0)+(o.avancerSurplus?(o.qualificationInitiale?.affectations||[]).filter(a=>a.source.id===ligneId&&a.source.dateISO===dateISO).reduce((n,a)=>n+a.montant,0):o.ligneId===ligneId&&(o.occurrenceISO||o.dateISO)===dateISO?partPropre(o):0);}
export function ligneProgrammePourDate(ligne:LigneProgramme,iso:string):LigneProgramme{
 let cfg=ligne;const versions=ligne.versionsPlanning||[];for(let i=versions.length-1;i>=0;i--){if(iso>=versions[i].dateEffet)break;cfg=versions[i].avant as LigneProgramme;}return cfg;
}
export function occurrencesProgramme(state: ProgrammesState, p: Programme, debut = p.debutISO, fin = p.finISO): OccurrenceProgramme[] {
 if(p.reportsConnect&&Object.keys(p.reportsConnect).length){
  const reports=p.reportsConnect;
  return occurrencesProgramme(state,{...p,reportsConnect:undefined},p.debutISO,p.finISO).map(o=>{
   const date=reports[o.ligne.id+'@'+o.dateISO];
   return date?{...o,originalDate:o.dateISO,dateISO:date}:o;
  }).filter(o=>o.dateISO>=debut&&o.dateISO<=fin).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
 }
 const items: OccurrenceProgramme[]=[];
 if(!dateValide(debut)||!dateValide(fin))return items;
 const max=dateLocale(fin),start=dateLocale(debut); let count=0;
 for(let d=new Date(start);d<=max&&count<731;d.setDate(d.getDate()+1),count++){
  const iso=jourISO(d);
  for(const actuelle of state.lignes.filter(l=>l.programmeId===p.id)){
   const ligne=ligneProgrammePourDate(actuelle,iso);if(ligne.annulee||!ligne.dateISO)continue;
   if(iso<ligne.dateISO!||iso>(ligne.finISO||p.finISO))continue;
   let applicable=false,brut=ligne.montant;
   const cfg=ligne.configuration;
   if(cfg){
    if(ligne.rubrique==='charge'){
     const charge=cfg as import('../store/useAppStore').Charge;
     if(charge.echelonne){
      brut=(charge.echeances||[]).filter(x=>x.date.slice(0,10)===iso&&!x.payee).reduce((n,x)=>n+x.montant,0);applicable=brut>0;
     }else{
      const calendrier=charge.periode==='Hebdomadaire'?{...charge,dateDebut:ligne.dateISO}:charge;
      applicable=chargeEstApplicableLeJour(calendrier,d);
      brut=applicable?getMontantChargePourDate(charge,d):0;
     }
    }
    else if(ligne.rubrique==='engagement'){const e=cfg as import('../store/useAppStore').Engagement;brut=e.echelonne?(e.echeances||[]).filter(x=>x.date.slice(0,10)===iso&&!x.payee).reduce((n,x)=>n+x.montant,0):e.datePrevueRemb?.slice(0,10)===iso?e.montant:0;applicable=brut>0;}
    else if(ligne.rubrique==='besoin'){const b=cfg as import('../store/useAppStore').Besoin;applicable=!b.realise&&b.datePrevue?.slice(0,10)===iso;}
    else {const e=cfg as import('../store/useAppStore').EntreeFinanciere;applicable=entreeApplicable(e,iso);}
   }
   else if(ligne.frequence==='Hebdomadaire') applicable=Math.round((d.getTime()-dateLocale(ligne.dateISO!).getTime())/86400000)%7===0;
   else applicable=chargeEstApplicableLeJour({id:ligne.id,libelle:ligne.libelle,montant:ligne.montant,type:'Fixe',periode:ligne.frequence,jourDuMois:dateLocale(ligne.dateISO!).getDate(),dateSpecifique:ligne.dateISO,dateDebut:ligne.dateISO},d);
   if(!applicable)continue;
   const ops=state.operations.filter(o=>o.programmeId===p.id&&partOperationProgramme(o,ligne.id,iso)>0&&!o.annulationDe);
   const effectives=ops.filter(o=>!state.operations.some(a=>a.annulationDe===o.id));
   const paye=arrondi(effectives.reduce((n,o)=>n+partOperationProgramme(o,ligne.id,iso),0));
   const reference=effectives.flatMap(o=>o.qualificationInitiale?.affectations||[]).find(a=>a.source.id===ligne.id&&a.source.dateISO===iso);if(reference)brut=reference.plafond;
   const soldee=effectives.some(o=>o.soldeOccurrence);
   items.push({ligne,dateISO:iso,prevu:brut,paye,reste:soldee||paye===0&&ligne.verifications?.some(v=>v.dateISO===iso&&v.etat==='non_consomme')?0:Math.max(0,arrondi(brut-paye)),soldee});
  }
 }
 // Une nouvelle date de configuration ne réécrit pas une obligation déjà partiellement exécutée.
 const actives=state.operations.filter(o=>o.programmeId===p.id&&o.nature==='depense'&&!o.annulationDe&&!state.operations.some(a=>a.annulationDe===o.id));
 for(const op of actives)for(const a of op.qualificationInitiale?.affectations||[]){
  const dateISO=a.source.dateISO,ligne=state.lignes.find(l=>l.id===a.source.id&&l.programmeId===p.id);
  if(!ligne||dateISO<debut||dateISO>fin||items.some(x=>x.ligne.id===ligne.id&&x.dateISO===dateISO))continue;
  const ops=actives.filter(o=>partOperationProgramme(o,ligne.id,dateISO)>0),paye=arrondi(ops.reduce((n,o)=>n+partOperationProgramme(o,ligne.id,dateISO),0)),soldee=ops.some(o=>o.soldeOccurrence);
  items.push({ligne,dateISO,prevu:a.plafond,paye,reste:soldee?0:Math.max(0,arrondi(a.plafond-paye)),soldee});
 }
 return items.sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.ligne.libelle.localeCompare(b.ligne.libelle));
}
export function budgetProgramme(state: ProgrammesState,p: Programme) {
 const occurrences=occurrencesProgramme(state,p);
 const prevu=arrondi(occurrences.filter(o=>o.ligne.nature==='depense').reduce((n,o)=>n+o.prevu,0));
 const nonDates=state.lignes.filter(l=>l.programmeId===p.id&&!l.annulee&&!l.dateISO&&l.nature==='depense').reduce((n,l)=>n+l.montant,0);
 const total=arrondi(prevu+nonDates);
 const effectives=state.operations.filter(o=>o.programmeId===p.id&&!o.annulationDe&&!state.operations.some(a=>a.annulationDe===o.id));
 const depense=arrondi(effectives.filter(o=>o.nature==='depense').reduce((n,o)=>n+o.montant,0));
 const imprevus=arrondi(effectives.filter(o=>o.nature==='depense'&&o.imprevuOrigine).reduce((n,o)=>n+o.montant-montantLie(o.liaisons),0));
 const horsPlan=effectives.filter(o=>o.nature==='depense'&&!o.ligneId).reduce((n,o)=>n+o.montant-montantLie(o.liaisons),0);
 return {occurrences,prevu:total,depense,imprevus,nonDates,nonVentile:Math.max(0,arrondi(p.budget-total-horsPlan)),depassement:Math.max(0,arrondi(total+horsPlan-p.budget))};
}
export interface FluxProgramme {compteGestionId?:string;sourceCompte?:import('./types').SourceProgramme; dateISO: string; montant: number; sens: 'entree' | 'sortie'; nature: 'depense' | 'financement'; libelle: string; programmeId: string }
export interface DonneesPersonnelles { charges: any[]; engagements: any[]; besoins: any[]; entrees: any[]; soldeInitial: number; [key: string]: any }
/** Source conservée dans le store ; seule l'occurrence pilotée quitte la projection brute. */
export function preparerProjectionProgrammes<T extends DonneesPersonnelles>(inputs:T, namespace?:ProgrammesState):T & {fluxProgrammes?:FluxProgramme[]} {
 if(!namespace?.items.length&&!namespace?.connect?.attentes.length)return inputs;
 const state=normaliserProgrammes(namespace);
 const sources=state.items.map(p=>p.source).filter(Boolean) as NonNullable<Programme['source']>[];
 const charges=inputs.charges.map(c=>{
  const dates=sources.filter(s=>s.type==='charge'&&s.id===c.id).map(s=>s.dateISO);
  if(!dates.length)return c;
  return {...c,periodesExclusion:[...(c.periodesExclusion||[]),...dates.map(date=>({id:'programme-'+date,dateDebut:date,dateFin:date,recurrentAnnuel:false}))],echeances:c.echeances?.filter((e:any)=>!dates.includes(e.date.slice(0,10)))};
 });
 const engagements=inputs.engagements.flatMap(e=>{
  const dates=sources.filter(s=>s.type==='engagement'&&s.id===e.id).map(s=>s.dateISO);
  if(!dates.length)return[e];
  if(e.echelonne)return[{...e,echeances:e.echeances?.filter((x:any)=>!dates.includes(x.date.slice(0,10)))}];
  return dates.includes(e.datePrevueRemb?.slice(0,10))?[]:[e];
 });
 const besoins=inputs.besoins.filter(b=>!sources.some(s=>s.type==='besoin'&&s.id===b.id));
 const flux:FluxProgramme[]=[];
 // Un envoi en attente engage le disponible. À réception, seul le débit réel subsiste.
 for(const a of state.connect?.attentes||[])flux.push({dateISO:a.dateISO,montant:a.montant,sens:'sortie',nature:'financement',libelle:a.libelle,programmeId:'connect-'+a.id});
 const add=(p:Programme,dateISO:string,montant:number,libelle:string,nature:'depense'|'financement'='financement',compteGestionId?:string,sourceCompte?:import('./types').SourceProgramme)=>{if(montant>0)flux.push({dateISO,montant:arrondi(montant),sens:'sortie',nature,libelle,programmeId:p.id,...(compteGestionId?{compteGestionId}:{}),...(sourceCompte?{sourceCompte}:{})});};
 for(const p of state.items){
  if(p.statut==='termine')continue;
  const b=budgetProgramme(state,p),future=b.occurrences.filter(o=>o.ligne.nature==='depense'&&o.reste>0);
  for(const o of future.filter(o=>o.ligne.payeur==='principal'))add(p,o.dateISO,o.reste,p.titre+' · '+o.ligne.libelle,'depense',(o.ligne.configuration as Charge|undefined)?.compteDefaut);
  const transfers=state.mouvements.filter(m=>m.programmeId===p.id&&m.statut==='prevu'&&m.certain&&m.source==='principal');
  for(const m of transfers)add(p,m.dateISO,m.montant,'Transfert prévu · '+p.titre,'financement',m.compteGestionId);
   for(const o of b.occurrences.filter(o=>o.ligne.nature==='entree'&&o.ligne.certain&&o.ligne.payeur==='principal'&&o.reste>0))flux.push({dateISO:o.dateISO,montant:o.reste,sens:'entree',nature:'financement',libelle:p.titre+' · '+o.ligne.libelle,programmeId:p.id,compteGestionId:(o.ligne.configuration as Charge|undefined)?.compteDefaut});
   const restitutions=state.mouvements.filter(m=>m.source===p.id&&m.destination==='principal'&&m.statut==='prevu'&&m.certain);
   for(const m of restitutions)flux.push({dateISO:m.dateISO,montant:m.montant,sens:'entree',nature:'financement',libelle:'Restitution prévue · '+p.titre,programmeId:p.id,compteGestionId:m.compteGestionId});
   // Un projet autonome n'est pas financé implicitement par le personnel.
   // Ses mouvements personnels explicitement déclarés restent néanmoins réels.
   if(p.liaison==='independant')continue;
  const attendu=state.mouvements.filter(m=>m.destination===p.id&&m.statut==='prevu'&&m.certain&&m.dateISO<=p.finISO).reduce((n,m)=>n+m.montant,0)
   + b.occurrences.filter(o=>o.ligne.nature==='entree'&&o.ligne.certain&&o.ligne.payeur==='programme').reduce((n,o)=>n+o.reste,0);
  const aFinancer=future.filter(o=>o.ligne.payeur==='programme').reduce((n,o)=>n+o.reste,0);
   const manque=Math.max(0,aFinancer+b.nonDates+b.nonVentile+restitutions.reduce((n,m)=>n+m.montant,0)-fondsProgramme(state,p.id)-attendu);
   const dates=[p.source?.dateISO,future.find(o=>o.ligne.payeur==='programme')?.dateISO].filter((d):d is string=>dateValide(d)).sort();
   const date=dates[0]||p.finISO;
  add(p,date,manque,'Reste à financer · '+p.titre,'financement',undefined,p.source);
 }
 return {...inputs,charges,engagements,besoins,programmes:undefined,fluxProgrammes:flux};
}

/** Vue de consommation : l’affectation garde sa trace, sans devenir un achat. */
export function validationsConsommation(validations:ValidationSuivi[],state?:ProgrammesState):ValidationSuivi[] {
 if(!state?.items.length)return validations.some(v=>v.annulePar||v.annulationDe)?validations.filter(v=>!v.annulePar&&!v.annulationDe):validations;
 const affectations=new Set(state.mouvements.filter(m=>m.sourceF4&&m.statut==='confirme').flatMap(m=>m.reglementsSource||[]));
 const independants=new Set(state.items.filter(p=>p.liaison==='independant').map(p=>p.id));
 if(!affectations.size&&!independants.size)return validations.some(v=>v.annulePar||v.annulationDe)?validations.filter(v=>!v.annulePar&&!v.annulationDe):validations;
 return validations.filter(v=>!v.annulePar&&!v.annulationDe&&!affectations.has(v.id)&&(!v.programmeId||!independants.has(v.programmeId)));
}
