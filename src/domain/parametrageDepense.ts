/** Réglages d'une dépense habituelle : lecture, écriture, texte et simulation. Fonctions pures. */
import type {Charge,PeriodeException,PeriodeExclusion,TrancheHebdo} from '../store/useAppStore';
import {chargeEstApplicableLeJour,getMontantChargePourDate,parseJourLocal,toISODate,repartitionPeriode,libelleRegleMensuelle,libelleCadence} from './charges';
import {montantLisible as f} from './montants';

export const JOURS_COURTS=['dim','lun','mar','mer','jeu','ven','sam'];
const JOURS_LONGS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const JOURS_TRANCHE=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'] as const;
const MOIS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
export const ORDRE_SEMAINE=[1,2,3,4,5,6,0],TOUS_LES_JOURS=[0,1,2,3,4,5,6];
export type TypeRythme='jours'|'semaine'|'mois'|'une'|'autre';
export interface LigneFrequence{montant:number;jours:number[];jour:number;date:string}

const d=(iso:string)=>parseJourLocal(iso)!;
export function plusJours(iso:string,n:number){const x=d(iso);x.setDate(x.getDate()+n);return toISODate(x);}
export function dateCourte(iso:string,reference:string){const x=d(iso);return JOURS_COURTS[x.getDay()]+' '+x.getDate()+' '+MOIS[x.getMonth()]+(iso.slice(0,4)!==reference.slice(0,4)?' '+iso.slice(0,4):'');}

export function libelleJours(j:number[]){
  const o=ORDRE_SEMAINE.filter(x=>j.includes(x));
  if(o.length===7)return'tous les jours';
  if(o.join()==='1,2,3,4,5')return'lun à ven';
  if(o.join()==='6,0')return'weekend';
  return o.map(x=>JOURS_COURTS[x]).join(', ')||'aucun jour';
}

export function rythme(c:Charge):TypeRythme{
  if(c.periode==='Ponctuel')return'une';
  if(c.cadence||c.regleMensuelle)return'autre';
  if(c.periode==='Hebdomadaire'&&!c.tranchesHebdo?.length)return'semaine';
  if(c.periode==='Mensuel'&&!c.regleMensuelle&&!c.tranchesHebdo?.length)return'mois';
  if(['Tous les jours','Lun-Ven','Sam-Dim'].includes(c.periode))return'jours';
  return'autre';
}
const joursTranche=(t:TrancheHebdo)=>t.jours==='Tous les jours'?TOUS_LES_JOURS:t.jours==='Lun-Ven'?[1,2,3,4,5]:t.jours==='Sam-Dim'?[6,0]:[JOURS_TRANCHE.indexOf(t.jours as typeof JOURS_TRANCHE[number])];
const ligne=(montant:number,reference:string,p:Partial<LigneFrequence>={}):LigneFrequence=>({montant,jours:TOUS_LES_JOURS,jour:d(reference).getDate(),date:reference,...p});

/** Montant de chaque jour de la semaine, regroupé par montant. */
function lignesDesTranches(tranches:TrancheHebdo[],reference:string){
  const parJour=TOUS_LES_JOURS.map(j=>tranches.filter(t=>joursTranche(t).includes(j)).reduce((n,t)=>n+t.montant,0));
  return [...new Set(ORDRE_SEMAINE.map(j=>parJour[j]).filter(Boolean))].map(m=>ligne(m,reference,{jours:ORDRE_SEMAINE.filter(j=>parJour[j]===m)}));
}
export function lignes(c:Charge,reference:string):LigneFrequence[]{
  const t=rythme(c),date=c.dateSpecifique?.slice(0,10)||c.dateDebut?.slice(0,10)||reference;
  if(t==='jours')return c.tranchesHebdo?.length?lignesDesTranches(c.tranchesHebdo,reference):[ligne(c.montant,reference,{jours:c.periode==='Lun-Ven'?[1,2,3,4,5]:c.periode==='Sam-Dim'?[6,0]:TOUS_LES_JOURS})];
  if(t==='semaine')return[ligne(c.montant,reference,{jours:[d(date).getDay()],date})];
  if(t==='mois')return c.joursMois?.length?c.joursMois.map(j=>ligne(j.montant,reference,{jour:j.jour})):[ligne(c.montant,reference,{jour:c.jourDuMois||d(reference).getDate()})];
  if(t==='autre'&&c.tranchesHebdo?.length)return lignesDesTranches(c.tranchesHebdo,reference);
  return[ligne(c.montant,reference,{date})];
}
const tranches=(l:LigneFrequence[],prefixe:string):TrancheHebdo[]=>l.flatMap((x,i):TrancheHebdo[]=>x.jours.length===7?[{id:prefixe+i,jours:'Tous les jours' as const,montant:x.montant}]:x.jours.map(j=>({id:prefixe+i+'-'+j,jours:JOURS_TRANCHE[j],montant:x.montant})));

/** Écrit un rythme et ses lignes dans les champs que tout F4 sait déjà lire. */
export function avecLignes(c:Charge,type:Exclude<TypeRythme,'autre'>,l:LigneFrequence[],reference:string):Charge{
  // Un rythme particulier (un sur deux, place dans le mois) garde sa forme : seul le montant change.
  if((type as TypeRythme)==='autre')return{...c,montant:l[0].montant,tranchesHebdo:c.tranchesHebdo?.map(t=>({...t,montant:l[0].montant}))};
  const x:Charge={...c,cadence:undefined,montant:l[0].montant,tranchesHebdo:undefined,joursMois:undefined,jourDuMois:undefined,dateSpecifique:undefined,dateDebut:undefined,regleMensuelle:undefined,type:'Fixe'};
  if(type==='une')return{...x,periode:'Ponctuel',dateSpecifique:l[0].date,dateFin:undefined};
  if(type==='semaine'){const j=l[0].jours[0],debut=c.dateEffet?.slice(0,10)||reference;return{...x,periode:'Hebdomadaire',dateDebut:plusJours(debut,(j-d(debut).getDay()+7)%7)};}
  if(type==='mois'){const tri=[...l].sort((a,b)=>a.jour-b.jour);return tri.length===1?{...x,periode:'Mensuel',montant:tri[0].montant,jourDuMois:tri[0].jour,...(tri[0].jour>28?{joursMois:[{jour:tri[0].jour,montant:tri[0].montant}]}:{})}:{...x,periode:'Mensuel',montant:tri[0].montant,jourDuMois:tri[0].jour,joursMois:tri.map(a=>({jour:a.jour,montant:a.montant}))};}
  const simple=l.length===1?l[0].jours.slice().sort().join():'';
  if(simple==='0,1,2,3,4,5,6')return{...x,periode:'Tous les jours'};
  if(simple==='1,2,3,4,5')return{...x,periode:'Lun-Ven'};
  if(simple==='0,6')return{...x,periode:'Sam-Dim'};
  return{...x,periode:'Tous les jours',type:'Variable',tranchesHebdo:tranches(l,'jours-')};
}

export function texteLigne(c:Charge,l:LigneFrequence,reference:string){
  const t=rythme(c),m=f(l.montant);
  if(t==='jours')return m+' '+libelleJours(l.jours);
  if(t==='semaine')return m+' chaque '+JOURS_LONGS[l.jours[0]];
  if(t==='mois')return m+' chaque mois, le '+(l.jour===1?'1er':l.jour);
  if(t==='une')return m+' le '+dateCourte(l.date,reference);
  const base=c.periode==='Hebdomadaire'&&!c.tranchesHebdo?.length?'chaque '+JOURS_LONGS[d(c.dateDebut?.slice(0,10)||reference).getDay()]:c.periode==='Mensuel'?(c.regleMensuelle?libelleRegleMensuelle(c).toLowerCase():'chaque mois, le '+(c.jourDuMois===1?'1er':c.jourDuMois)):libelleJours(l.jours);
  return m+' '+base+(c.cadence?', '+libelleCadence(c):'');
}
export function texteDuree(c:Charge,reference:string){
  if(rythme(c)==='une')return'';
  const debut=c.dateEffet?.slice(0,10);
  if(c.saison){const j=(x:string)=>Number(x.slice(3))+' '+MOIS[Number(x.slice(0,2))-1];return'chaque année '+(c.saison.debut===c.saison.fin?'le '+j(c.saison.debut):'du '+j(c.saison.debut)+' au '+j(c.saison.fin));}
  if(c.dateFin)return'jusqu’au '+dateCourte(c.dateFin,reference);
  return debut&&debut>reference?'dès le '+dateCourte(debut,reference)+', sans fin':'';
}

// ——— exceptions et exclusions ———
export type RegleDepense={type:'exception';regle:PeriodeException}|{type:'exclusion';regle:PeriodeExclusion};
/** Les ajustements et programmes ont leurs propres écrans : ils ne se règlent pas ici. */
const interne=(id:string)=>/^(ajustement|programme)-/.test(id);
export function regles(c:Charge):RegleDepense[]{
  const l:RegleDepense[]=[...(c.periodesExclusion||[]).filter(r=>!interne(r.id)).map(regle=>({type:'exclusion' as const,regle})),...(c.periodesException||[]).filter(r=>!interne(r.id)).map(regle=>({type:'exception' as const,regle}))];
  // Anciennes règles sans ordre : les exclusions passent devant, puis l'ordre d'écriture (comportement conservé).
  return l.map((x,i)=>({x,i})).sort((a,b)=>(b.x.regle.priorite??(b.x.type==='exclusion'?2e6:1e6)-b.i)-(a.x.regle.priorite??(a.x.type==='exclusion'?2e6:1e6)-a.i)).map(a=>a.x);
}
/** Réécrit la liste dans l'ordre donné (le premier est prioritaire). */
export function avecRegles(c:Charge,liste:RegleDepense[]):Charge{
  const rangees=liste.map((x,i)=>({type:x.type,regle:{...x.regle,priorite:liste.length-i}}));
  return{...c,periodesException:[...(c.periodesException||[]).filter(r=>interne(r.id)),...rangees.filter(x=>x.type==='exception').map(x=>x.regle as PeriodeException)],periodesExclusion:[...(c.periodesExclusion||[]).filter(r=>interne(r.id)),...rangees.filter(x=>x.type==='exclusion').map(x=>x.regle as PeriodeExclusion)]};
}
export function regleEnCours(r:RegleDepense,reference:string){return !!r.regle.recurrence||r.regle.recurrentAnnuel||r.regle.dateFin>=reference;}
export function texteQuand({regle}:RegleDepense,reference:string){
  const p=regle.recurrence;
  if(p?.type==='semaine')return'chaque '+ORDRE_SEMAINE.filter(j=>p.jours.includes(j)).map(j=>JOURS_LONGS[j]).join(', ');
  if(p?.type==='mois')return(p.du===p.au?'le '+p.du:'du '+(p.du===1?'1er':p.du)+' au '+p.au)+' de chaque mois';
  const court=(s:string)=>s.length===5?s.split('-').reverse().join('/'):dateCourte(s,reference);
  return(regle.dateDebut===regle.dateFin?court(regle.dateDebut):'du '+court(regle.dateDebut)+' au '+court(regle.dateFin))+(regle.recurrentAnnuel?', chaque année':'');
}
export function texteEffet(c:Charge,r:RegleDepense){
  if(r.type==='exclusion')return'aucune dépense';
  const e=r.regle;
  if(e.totalPeriode)return f(e.totalPeriode.montant)+' sur la période'+(e.totalPeriode.marge?', marge '+f(e.totalPeriode.marge):'');
  if(e.remplacement)return (e.tranches[0]?f(e.tranches[0].montant)+' ':'')+e.remplacement.periode.toLowerCase();
  return lignesDesTranches(e.tranches,'2000-01-01').map(l=>f(l.montant)+' '+libelleJours(l.jours)).join(' et ');
}

// ——— simulation ———
const jours=(a:string,b:string)=>{const l:Date[]=[];for(let x=d(a),n=0;toISODate(x)<=b&&n<800;x.setDate(x.getDate()+1),n++)l.push(new Date(x));return l;};
function total(c:Charge,a:string,b:string){
  let montant=0,n=0;
  for(const jour of jours(a,b)){if(!chargeEstApplicableLeJour(c,jour))continue;const m=getMontantChargePourDate({...c,avances:[]},jour);if(m>0){montant+=m;n++;}}
  return{montant,n};
}
export interface Simulation{total:number;jours:number;sans:number;exceptions:number;exclusions:number}
export function simuler(c:Charge,debut:string,fin:string):Simulation{
  const tout=total(c,debut,fin),sans=total({...c,periodesException:[],periodesExclusion:[]},debut,fin).montant,avecExceptions=total({...c,periodesExclusion:[]},debut,fin).montant;
  return{total:tout.montant,jours:tout.n,sans,exceptions:avecExceptions-sans,exclusions:tout.montant-avecExceptions};
}
export function apercuPeriode(c:Charge,p:PeriodeException,reference:string){return repartitionPeriode(c,p,d(p.dateDebut>reference?p.dateDebut:reference));}
