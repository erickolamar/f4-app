import type {AppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from './resultats';
import {arrondi,budgetProgramme,dateLocale,dateValide,fondsProgramme,jourISO} from '../programmes/finance';
import {calculerEcartsPeriode} from './ecarts';
import {fluxExplication} from './exploration';
import {historiqueSolde} from './historiqueSolde';
import {capitalAuJour,epargneAuJour} from './patrimoine';
/**
 * Richesse nette = disponible + épargne + placements constatés + fonds des projets − dettes.
 * Lecture seule : tout est reconstitué depuis les écritures, rien n’est enregistré.
 * L’ISF, les scénarios et la projection de trésorerie gardent leurs propres formules.
 */
export interface StocksRichesse {disponible:number;epargne:number;placements:number;projets:number;dettes:number;richesse:number}
export interface PointRichesse extends StocksRichesse {dateISO:string}
export interface VariationRichesse {debutISO:string;finISO:string;entrees:number;courantes:number;imprevus:number;placements:number;projets:number;dettes:number;ajustements:number;epargneNette:number;versProjets:number;dettesRemboursees:number;total:number}
export interface HabitudeImprevus {montantMensuel:number;origine:'declaree'|'constatee';jours:number;nombre:number}
export interface EtatRichesse {referenceISO:string;points:PointRichesse[];mois:VariationRichesse[];bilan?:VariationRichesse;aPreciser:string[];habitude?:HabitudeImprevus;joursObserves:number;depenseQuotidienne?:number;epargneBloquee:number;autonomie?:number;autonomieDepart?:number}
export interface ProjectionRichesse {finISO:string;jours:PointRichesse[];mois:VariationRichesse[]}
export const JOURS_PAR_MOIS=30.4;
const JOURS_MINIMUM=28,IMPREVUS_MINIMUM=4;
const somme=(ns:number[])=>arrondi(ns.reduce((n,x)=>n+x,0));
export const joursEntreDates=(a:string,b:string)=>Math.round((dateLocale(b).getTime()-dateLocale(a).getTime())/86400000);
export const finDeMois=(reference:string,decalage:number)=>{const d=dateLocale(reference);return jourISO(new Date(d.getFullYear(),d.getMonth()+decalage+1,0));};
const veille=(iso:string)=>{const d=dateLocale(iso);d.setDate(d.getDate()-1);return jourISO(d);};
const stocks=(s:Omit<StocksRichesse,'richesse'>):StocksRichesse=>({...s,richesse:arrondi(s.disponible+s.epargne+s.placements+s.projets-s.dettes)});
/** Ce qui reste à rembourser aujourd’hui, d’après les engagements eux-mêmes. */
export const dettesRestantes=(s:AppStore)=>somme(s.engagements.map(e=>e.echelonne?somme((e.echeances||[]).filter(x=>!x.payee).map(x=>x.montant)):e.montant));
/** Un projet ne compte que pour l’argent que vous y avez mis, jamais pour les apports d’autrui. */
function fondsPropres(s:AppStore,fluxProjets:Map<string,{dateISO:string;montant:number}[]>,dateISO:string){
 return somme([...fluxProjets].map(([id,flux])=>{
  const verses=somme(s.programmes.mouvements.filter(m=>m.statut==='confirme'&&m.dateISO<=dateISO).map(m=>m.source==='principal'&&m.destination===id?m.montant:m.source===id&&m.destination==='principal'?-m.montant:0));
  const fonds=arrondi(fondsProgramme(s.programmes,id)-somme(flux.filter(f=>f.dateISO>dateISO).map(f=>f.montant)));
  return Math.max(0,Math.min(fonds,verses));
 }));
}
/** Une valeur constatée plus tard est reprise en arrière : la découvrir n’est pas s’enrichir. */
function placementsAuJour(s:AppStore,dateISO:string){
 const constats=s.constatsPlacements||[];
 return somme([...new Set(constats.map(v=>v.investissementId))].map(id=>{
  const liste=constats.filter(v=>v.investissementId===id).slice().sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.dateHeure.localeCompare(b.dateHeure));
  const v=liste.filter(v=>v.dateISO<=dateISO).slice(-1)[0]||liste[0];
  return v.inclusEpargne?0:v.montant;
 }));
}
/** Jours tenables sans aucune entrée ; les placements ne sont pas immédiatement disponibles. */
export const joursAvance=(p:StocksRichesse,depenseQuotidienne:number,epargneBloquee=0)=>Math.max(0,Math.floor((p.disponible+Math.max(0,p.epargne-epargneBloquee))/depenseQuotidienne));
export function etatRichesse(s:AppStore,referenceISO=jourISO(),r?:ResultatsFinanciers,nbMois=6):EtatRichesse{
 const flux=historiqueSolde(s,'personnel'),projets=s.programmes.items.filter(p=>s.programmes.mouvements.some(m=>m.statut==='confirme'&&m.source==='principal'&&m.destination===p.id));
 const fluxProjets=new Map(projets.map(p=>[p.id,historiqueSolde(s,p.id)]));
 const remboursements=s.validations.filter(v=>!v.annulePar&&!v.annulationDe&&!v.programmeId).flatMap(v=>(v.affectations?.length?v.affectations.filter(a=>a.source.type==='engagement').map(a=>a.montant):v.typeSource==='engagement'?[v.montantReel]:[]).map(montant=>({dateISO:v.date,montant})));
 const ajoutees=s.journal.filter(j=>j.typeObjet==='engagement'&&!j.ancienneValeur&&j.nouvelleValeur?.id&&s.engagements.some(e=>e.id===j.nouvelleValeur.id)).map(j=>{const e=s.engagements.find(e=>e.id===j.nouvelleValeur.id)!;return{dateISO:jourISO(new Date(j.dateHeure)),montant:e.echelonne?somme((e.echeances||[]).map(x=>x.montantInitial??x.montant)):e.montantInitial??e.montant};});
 const dettes=dettesRestantes(s);
 const photo=(dateISO:string):PointRichesse=>({dateISO,...stocks({
  // Inclure un compte existant élargit le suivi, sans enrichir : le périmètre reste constant.
  disponible:arrondi(s.soldeActuel-somme(flux.filter(m=>m.dateISO>dateISO&&m.nature!=='perimetre').map(m=>m.montant))),
  epargne:epargneAuJour(s,dateISO),placements:placementsAuJour(s,dateISO),projets:fondsPropres(s,fluxProjets,dateISO),
  dettes:Math.max(0,arrondi(dettes+somme(remboursements.filter(x=>x.dateISO>dateISO).map(x=>x.montant))-somme(ajoutees.filter(x=>x.dateISO>dateISO).map(x=>x.montant))))
 })});
 const variation=(a:PointRichesse,b:PointRichesse):VariationRichesse=>{
  const dans=flux.filter(m=>m.dateISO>a.dateISO&&m.dateISO<=b.dateISO),de=(...n:string[])=>somme(dans.filter(m=>n.includes(m.nature)).map(m=>m.montant));
  const debut=(()=>{const d=dateLocale(a.dateISO);d.setDate(d.getDate()+1);return jourISO(d);})();
  const imprevus=somme(calculerEcartsPeriode(s,debut,b.dateISO).observations.filter(o=>!o.programmeId).map(o=>o.horsPlan+o.depassement));
  const entrees=de('entree'),courantes=arrondi(-de('charge','besoin','imprevu')-imprevus),payeDettes=-de('engagement');
  const total=arrondi(b.richesse-a.richesse),placements=arrondi(b.placements-a.placements+de('investissement')),projets=arrondi(b.projets-a.projets+de('mini')),dettes=arrondi(a.dettes-b.dettes-payeDettes);
  return{debutISO:a.dateISO,finISO:b.dateISO,entrees,courantes,imprevus,placements,projets,dettes,ajustements:arrondi(total-entrees+courantes+imprevus-placements-projets-dettes),epargneNette:arrondi(b.epargne-a.epargne),versProjets:-de('mini'),dettesRemboursees:payeDettes,total};
 };
 const traces=[...flux.filter(m=>m.nature!=='perimetre').map(m=>m.dateISO),...s.epargne.transferts.map(t=>(t.dateISO||t.date).slice(0,10))].filter(d=>dateValide(d)&&d<=referenceISO).sort();
 const depart=traces[0]?veille(traces[0]):referenceISO,fins=Array.from({length:nbMois},(_,i)=>finDeMois(referenceISO,i-nbMois)).filter(d=>d>=depart);
 const dates=[...new Set([...(fins.length<nbMois&&depart<referenceISO&&joursEntreDates(depart,fins[0]||referenceISO)>0?[depart]:[]),...fins,referenceISO])];
 const points=dates.map(photo),mois=points.slice(1).map((p,i)=>variation(points[i],p)),bilan=points.length>1?variation(points[0],points[points.length-1]):undefined;
 const joursObserves=bilan?joursEntreDates(bilan.debutISO,bilan.finISO):0;
 const capital=capitalAuJour(s,referenceISO),fin=points[points.length-1];
 const aPreciser=[...new Set([...capital.aActualiser,...s.engagements.filter(e=>e.echelonne?!e.echeances?.length:!(e.montant>=0)).map(e=>e.libelle)])];
 // Habitude : période déclarée complète d’abord, sinon constat signalé comme tel, sinon rien.
 const central=r?.imprevus.fiable?r.imprevus.scenarios.find(x=>x.nom==='Central'):undefined;
 const observations=bilan?calculerEcartsPeriode(s,bilan.debutISO,bilan.finISO).observations.filter(o=>!o.programmeId&&o.dateISO>bilan.debutISO&&o.horsPlan+o.depassement>0):[];
 const habitude:HabitudeImprevus|undefined=central&&r?{montantMensuel:Math.round(central.montant/(joursEntreDates(r.referenceISO,r.finISO)+1)*JOURS_PAR_MOIS),origine:'declaree',jours:r.imprevus.joursObserves,nombre:r.imprevus.observationStatistique?.nombre||0}
  :bilan&&joursObserves>=JOURS_MINIMUM&&observations.length>=IMPREVUS_MINIMUM?{montantMensuel:Math.round(bilan.imprevus/joursObserves*JOURS_PAR_MOIS),origine:'constatee',jours:joursObserves,nombre:observations.length}:undefined;
 const depense=bilan?bilan.courantes+bilan.imprevus:0,depenseQuotidienne=joursObserves>=JOURS_MINIMUM&&depense>0?depense/joursObserves:undefined;
 const bloque=somme(capital.valeurs.filter(v=>v.inclusEpargne).map(v=>v.montant)),tenir=(p:PointRichesse)=>depenseQuotidienne?joursAvance(p,depenseQuotidienne,bloque):undefined;
 return{referenceISO,points,mois,bilan,aPreciser,habitude,joursObserves,depenseQuotidienne,epargneBloquee:bloque,autonomie:tenir(fin),autonomieDepart:tenir(points[0])};
}
/** Suite jour par jour du moteur de trésorerie, sans imprévu ni rendement supposé. */
export function projeterRichesse(s:AppStore,depart:PointRichesse,r:ResultatsFinanciers):ProjectionRichesse{
 const flux=fluxExplication(s,r),parJour=new Map<string,typeof flux>();for(const f of flux)parJour.set(f.dateISO,[...(parJour.get(f.dateISO)||[]),f]);
 const projets=s.programmes.items.filter(p=>p.statut!=='termine'&&s.programmes.mouvements.some(m=>m.source==='principal'&&m.destination===p.id)).flatMap(p=>budgetProgramme(s.programmes,p).occurrences.filter(o=>o.ligne.nature==='depense'&&o.ligne.payeur==='programme'&&o.reste>0));
 let {epargne,placements,projets:fonds,dettes}=depart;const jours:PointRichesse[]=[],mois:VariationRichesse[]=[];
 let precedent=depart,cumul={entrees:0,courantes:0,rembourse:0,epargne:0,projets:0,versProjets:0,placements:0};
 r.diagnostic.serie.forEach((j,index)=>{
  for(const f of parJour.get(j.iso)||[]){
   const entree=f.sens==='entree'?s.entrees.find(e=>e.id===f.source?.id||!f.source&&e.libelle===f.libelle):undefined;
   if(f.compartiment==='epargne'){epargne+=f.montant;cumul.epargne+=f.montant;}
   else if(f.rubrique==='programme'&&f.compartiment==='placements'){fonds+=f.montant;cumul.versProjets+=f.montant;}
   else if(f.rubrique==='programme'&&f.sens==='entree'){fonds=Math.max(0,fonds-f.montant);cumul.versProjets-=f.montant;}
   else if(f.compartiment==='placements'){placements+=f.montant;cumul.placements+=f.montant;}
   else if(f.sens==='entree'&&!entree&&s.investissements.some(i=>f.libelle==='Retour '+i.libelle)){
    // Un retour rend d’abord le capital versé ; seul l’excédent annoncé sûr enrichit.
    const rendu=Math.min(placements,f.montant);placements-=rendu;cumul.placements-=rendu;cumul.entrees+=f.montant-rendu;}
   else if(f.sens==='entree'&&entree?.financement?.nature==='epargne'){epargne-=f.montant;cumul.epargne-=f.montant;}
   else if(f.sens==='entree'&&entree?.financement?.nature==='emprunt'){if(!s.engagements.some(e=>e.id===entree.financement!.engagementId||e.financementEntreeId===entree.id))dettes+=f.montant;cumul.entrees+=f.montant;}
   else if(f.sens==='entree')cumul.entrees+=f.montant;
   else if(f.rubrique==='engagement'){dettes=Math.max(0,dettes-f.montant);cumul.rembourse+=f.montant;}
   else cumul.courantes+=f.montant;
  }
  for(const o of projets)if(o.dateISO===j.iso||index===0&&o.dateISO<j.iso){const part=Math.min(fonds,o.reste);fonds-=part;}
  const point:PointRichesse={dateISO:j.iso,...stocks({disponible:j.solde,epargne:arrondi(epargne),placements:arrondi(placements),projets:arrondi(fonds),dettes:arrondi(dettes)})};jours.push(point);
  if(j.iso===finDeMois(j.iso,0)&&j.iso>r.referenceISO||index===r.diagnostic.serie.length-1){
   const total=arrondi(point.richesse-precedent.richesse),entrees=arrondi(cumul.entrees),courantes=arrondi(cumul.courantes),variationDettes=arrondi(precedent.dettes-point.dettes-cumul.rembourse),variationPlacements=arrondi(point.placements-precedent.placements-cumul.placements),variationProjets=arrondi(point.projets-precedent.projets-cumul.versProjets);
   mois.push({debutISO:precedent.dateISO,finISO:j.iso,entrees,courantes,imprevus:0,placements:variationPlacements,projets:variationProjets,dettes:variationDettes,ajustements:arrondi(total-entrees+courantes-variationPlacements-variationProjets-variationDettes),epargneNette:arrondi(cumul.epargne+cumul.placements),versProjets:arrondi(cumul.versProjets),dettesRemboursees:arrondi(cumul.rembourse),total});
   precedent=point;cumul={entrees:0,courantes:0,rembourse:0,epargne:0,projets:0,versProjets:0,placements:0};
  }
 });
 return{finISO:r.finISO,jours,mois};
}
/** Effet d’imprévus réguliers sur la projection, à dépense étalée jour par jour. */
export function avecImprevus(p:ProjectionRichesse,referenceISO:string,mensuel:number,finISO=p.finISO){
 const jours=p.jours.filter(j=>j.dateISO<=finISO).map(j=>{const perte=Math.round(mensuel/JOURS_PAR_MOIS*joursEntreDates(referenceISO,j.dateISO));return{...j,disponible:arrondi(j.disponible-perte),richesse:arrondi(j.richesse-perte)};});
 return{jours,fin:jours[jours.length-1],aSecISO:jours.find(j=>j.disponible<0)?.dateISO||null};
}
/** Imprévus mensuels au-delà desquels la période appauvrit. Négatif : le plan seul appauvrit déjà. */
export function pointBascule(p:ProjectionRichesse,depart:PointRichesse,finISO=p.finISO){
 const fin=p.jours.filter(j=>j.dateISO<=finISO).slice(-1)[0],n=fin?joursEntreDates(depart.dateISO,fin.dateISO):0;
 return n>0?Math.floor((fin.richesse-depart.richesse)/n*JOURS_PAR_MOIS):0;
}
