/** Feuille de route : tout vient du diagnostic et des écarts déjà calculés par F4. Aucun montant n'est inventé. */
import type {AppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from './resultats';
import type {EcartsPeriode} from './ecarts';
import {calculerEcartsPeriode} from './ecarts';
import {commencerAjustement,ajouterModificationPlan,simulerAjustement,type ModificationPlan,type PlanAjustement} from './ajustements';
import {arrondi,dateLocale,jourISO} from '../programmes/finance';

export const MOIS=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
export const COURT=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
export const jourCourt=(iso:string)=>Number(iso.slice(8,10))+' '+COURT[Number(iso.slice(5,7))-1];
export const nomMois=(iso:string)=>MOIS[Number(iso.slice(5,7))-1];

export interface LigneRoute {iso:string;montant:number}
export interface GroupeRoute {cle:string;libelle:string;entree:boolean;total:number;jours:LigneRoute[]}
export interface MoisRoute {cle:string;nom:string;court:string;fin:number;bas:number;entrees:number;sorties:number;groupes:GroupeRoute[]}
export interface Route {mois:MoisRoute[];premierRisque:string|null;pire:number;arrivee:number;joursDifficiles:number}

export function construireRoute(r:ResultatsFinanciers):Route {
 const mois=new Map<string,MoisRoute>();let premierRisque:string|null=null,difficiles=0,pire=r.diagnostic.soldeInitial;
 for(const j of r.diagnostic.serie){
  const cle=j.iso.slice(0,7);
  let m=mois.get(cle);
  if(!m){m={cle,nom:MOIS[Number(cle.slice(5))-1],court:COURT[Number(cle.slice(5))-1],fin:j.solde,bas:j.solde,entrees:0,sorties:0,groupes:[]};mois.set(cle,m);}
  m.fin=j.solde;m.bas=Math.min(m.bas,j.solde);pire=Math.min(pire,j.solde);
  if(j.solde<0){difficiles++;premierRisque=premierRisque||j.iso;}
  for(const d of j.details){
   if(!(d.montant>0))continue;
   const entree=d.type==='entree'||d.type==='programme'&&d.programme?.sens==='entree';
   if(entree)m.entrees=arrondi(m.entrees+d.montant);else m.sorties=arrondi(m.sorties+d.montant);
   const k=(entree?'+':'-')+d.type+'|'+d.libelle;
   let g=m.groupes.find(x=>x.cle===k);
   if(!g){g={cle:k,libelle:d.libelle,entree,total:0,jours:[]};m.groupes.push(g);}
   g.total=arrondi(g.total+d.montant);g.jours.push({iso:j.iso,montant:d.montant});
  }
 }
 const liste=[...mois.values()];
 for(const m of liste)m.groupes.sort((a,b)=>Number(b.entree)-Number(a.entree)||a.jours.length-b.jours.length||b.total-a.total);
 return {mois:liste,premierRisque,pire,arrivee:liste.length?liste[liste.length-1].fin:r.diagnostic.soldeInitial,joursDifficiles:difficiles};
}

/** Écart du mois en cours ; s'il n'y en a pas encore, celui du mois précédent. */
export function ecartsRecents(root:AppStore,referenceISO:string):EcartsPeriode|null {
 const d=dateLocale(referenceISO);
 for(const recul of [0,1]){
  const debut=jourISO(new Date(d.getFullYear(),d.getMonth()-recul,1)),fin=recul?jourISO(new Date(d.getFullYear(),d.getMonth(),0)):referenceISO;
  const e=calculerEcartsPeriode(root,debut,fin);
  if(e.horsPlan>0||e.depassements>0||e.economiesConfirmees>0)return e;
 }
 return null;
}
/** « Toujours un vendredi ou un samedi » : dit seulement si c'est vrai sur au moins trois jours. */
export function joursRepetes(dates:string[]):string|null {
 const uniques=[...new Set(dates)];if(uniques.length<3)return null;
 const noms=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
 const jours=[...new Set(uniques.map(d=>dateLocale(d).getDay()))].sort();
 return jours.length<=2?jours.map(j=>'un '+noms[j]).join(' ou '):null;
}

/** IMP : évolution des sorties et des entrées prévues depuis le plan de départ (le premier diagnostic conservé du mois). */
export interface IndiceMaitrise {niveau:0|1|2|3|4;entrees:number;sorties:number;reference:string|null;manque:boolean}
export function indiceMaitrise(root:AppStore,r:ResultatsFinanciers,contexte='personnel'):IndiceMaitrise {
 const mois=r.referenceISO.slice(0,7);
 const depart=(root.diagnosticsPlan||[]).find(d=>d.contexte===contexte&&d.referenceISO.slice(0,7)===mois);
 const manque=r.diagnostic.serie.some(j=>j.solde<0);
 if(!depart)return {niveau:2,entrees:0,sorties:0,reference:null,manque};
 const ancien=depart.resultats.diagnostic.serie,debut=r.referenceISO,derniers=[r.finISO,depart.finISO].sort()[0];
 // Les retards reportés sur aujourd'hui étaient déjà dans le plan : ce ne sont pas de nouvelles dépenses.
 const somme=(serie:{iso:string|Date;entrees:number;sorties:number;placements:number;epargne:number;details?:{libelle:string;montant:number;type:string}[]}[],cle:'entrees'|'sorties')=>arrondi(serie.filter(j=>String(j.iso)>=debut&&String(j.iso)<=derniers).reduce((n,j)=>n+(cle==='entrees'?j.entrees:j.sorties+j.placements+j.epargne-(j.details||[]).filter(x=>x.type!=='entree'&&x.libelle.endsWith(' · impayé')).reduce((t,x)=>t+x.montant,0)),0));
 const e0=somme(ancien,'entrees'),s0=somme(ancien,'sorties'),entrees=arrondi(somme(r.diagnostic.serie,'entrees')-e0),sorties=arrondi(somme(r.diagnostic.serie,'sorties')-s0);
 const te=e0?entrees/e0:0,ts=s0?sorties/s0:0,x=(te-ts)/Math.max(Math.abs(te),Math.abs(ts),.1);
 return {niveau:x<=-.5?0:x<-.1?1:x<=.1?2:x<.5?3:4,entrees,sorties,reference:depart.referenceISO,manque};
}

/** La feuille de route regarde sa propre durée, sans changer la période réglée dans F4. */
export const surHorizon=(root:AppStore,finISO:string):AppStore=>({...root,horizonResultats:{mode:'fixe',mois:6,finISO}});
export interface Proposition {id:string;titre:string;detail:string;modification:ModificationPlan;gain:number;report:boolean}
/** Propositions vérifiées par le moteur d'ajustement : une proposition refusée ou sans effet n'est pas montrée. */
export function proposerDecisions(root:AppStore,r:ResultatsFinanciers,now=new Date().toISOString()):Proposition[] {
 if(root.contexteMini)return [];
 let brouillon:PlanAjustement;
 const vue=surHorizon(root,r.finISO);
 try{brouillon=commencerAjustement(vue,'personnel','route-essai',now,'jours');}catch{return [];}
 const essais:Omit<Proposition,'gain'>[]=[],debut=brouillon.debutISO,motif='Décision prise depuis la feuille de route';
 const futures=r.plan.echeances.filter(e=>e.reste>0&&e.paye===0&&e.dateISO>=debut&&e.dateISO<=r.finISO&&!e.budget);
 // 1. Dépenses variables répétées : environ 8 % de moins.
 for(const c of root.charges.filter(c=>c.type==='Variable'&&!c.echelonne&&!['Ponctuel','N/A'].includes(c.periode))){
  // Le montant réellement prévu (tranches et ajustements compris), à partir du moment où il ne varie plus.
  const les=futures.filter(e=>e.source.type==='charge'&&e.source.id===c.id).sort((x,y)=>x.dateISO.localeCompare(y.dateISO));
  if(!les.length)continue;
  const actuel=les[les.length-1].reste;let i=les.length-1;while(i>0&&les[i-1].reste===actuel)i--;
  if(les.length-i<4||!(actuel>0))continue;
  const depuis=i===0?debut:les[i].dateISO,pas=actuel>=5000?500:actuel>=500?100:25,montant=Math.floor(actuel*.92/pas)*pas;
  if(montant<=0||montant>=actuel)continue;
  essais.push({id:'moins-'+c.id,titre:c.libelle+' '+montant.toLocaleString('fr-FR')+' au lieu de '+actuel.toLocaleString('fr-FR'),detail:(i===0?'Jusqu’au ':'Du '+jourCourt(depuis)+' au ')+jourCourt(r.finISO),report:false,
   modification:{id:'route-moins-'+c.id,cible:{type:'charge',id:c.id},libelle:c.libelle,montant,motif,regle:{type:'exception',debutISO:depuis,finISO:r.finISO,conserverPlanning:true}}});
 }
 // 2. La plus grosse dépense unique avant la difficulté, payée en deux fois.
 const risque=r.diagnostic.serie.find(j=>j.solde<0)?.iso;
 if(risque){
  const unique=futures.filter(e=>e.dateISO<=risque&&(e.source.type!=='charge'||root.charges.some(c=>c.id===e.source.id&&c.periode==='Ponctuel'&&!c.echelonne))).sort((a,b)=>b.reste-a.reste)[0];
  if(unique){
   const d=dateLocale(unique.dateISO);d.setMonth(d.getMonth()+1);const suite=jourISO(d),moitie=Math.ceil(unique.reste/2);
   if(suite<=r.finISO)essais.push({id:'deux-'+unique.cle,titre:unique.libelle+' en 2 fois',detail:(unique.reste-moitie).toLocaleString('fr-FR')+' payés le '+jourCourt(suite),report:true,
    modification:{id:'route-deux-'+unique.source.id,cible:{type:unique.source.type,id:unique.source.id,dateISO:unique.source.dateISO},libelle:unique.libelle,montant:unique.reste,motif,fractions:[{dateISO:unique.dateISO,montant:moitie},{dateISO:suite,montant:arrondi(unique.reste-moitie)}]}});
  }
 }
 const base=construireRoute(r);
 return essais.flatMap(e=>{
  try{const apres=construireRoute(simulerAjustement(vue,ajouterModificationPlan(brouillon,e.modification),now).resultats);
   const gain=arrondi(apres.arrivee-base.arrivee);
   return apres.pire>base.pire||gain>0?[{...e,gain}]:[];
  }catch{return [];}
 }).slice(0,4);
}
/** Le même brouillon d'ajustement que partout ailleurs, avec les décisions cochées. */
export function brouillonDecisions(root:AppStore,finISO:string,choix:Proposition[],now=new Date().toISOString()):PlanAjustement {
 let p:PlanAjustement=commencerAjustement(surHorizon(root,finISO),'personnel','route-'+Date.now().toString(36),now,'jours');
 for(const c of choix)p=ajouterModificationPlan(p,c.modification);
 return p;
}
