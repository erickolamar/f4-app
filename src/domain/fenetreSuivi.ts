import type {AppStore} from '../store/useAppStore';
import {dateLocale,dateValide,jourISO} from '../programmes/finance';
import {bornesPeriode} from './periode';
import {historiqueSolde} from './historiqueSolde';
import {historiqueOperations,type ActiviteF4} from './historiqueOperations';
/** Règles de lecture de la fenêtre Suivi. Aucune écriture, aucun montant recalculé. */
export type OngletSuivi='historique'|'prevision';
export type FiltreSuivi='tous'|'jour'|'semaine'|'mois'|'periode';
export type BornesSuivi={debutISO:string;finISO:string};
export const filtresSuivi:readonly (readonly [FiltreSuivi,string])[]=[['tous','Tous'],['jour','Aujourd’hui'],['semaine','Semaine'],['mois','Mois'],['periode','Période']];
/** `undefined` : aucune borne. `null` : période saisie invalide, à signaler plutôt qu’à deviner. */
export function bornesSuivi(filtre:FiltreSuivi,reference:string,periode:BornesSuivi,choix?:BornesSuivi):BornesSuivi|null|undefined{
 if(choix)return choix;
 if(filtre==='tous')return undefined;
 if(filtre==='periode')return dateValide(periode.debutISO)&&dateValide(periode.finISO)&&periode.debutISO<=periode.finISO?periode:null;
 const b=bornesPeriode(filtre,dateLocale(reference));
 return{debutISO:jourISO(b.debut),finISO:jourISO(b.fin)};
}
export const dansBornes=(iso:string,b:BornesSuivi|undefined)=>!b||!!iso&&iso>=b.debutISO&&iso<=b.finISO;
const simplifier=(t:string)=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g,'');
/** Recherche sans accent, casse ni espace ; un montant se cherche par ses chiffres. */
export function correspondRecherche(recherche:string,textes:(string|undefined)[],montant:number){
 const q=simplifier(recherche);
 return !q||textes.some(t=>!!t&&simplifier(t).includes(q))||/^\d+$/.test(q)&&String(Math.round(montant)).includes(q);
}
/** Toutes les opérations effectuées, de la plus ancienne trace connue à aujourd’hui. */
export function operationsEffectuees(root:AppStore,contexte:string,reference=jourISO()):ActiviteF4[]{
 const dates=[
  ...historiqueSolde(root,contexte).map(m=>m.dateISO),
  ...(contexte==='personnel'?[...root.validations.map(v=>v.date),...root.imprevus.map(i=>i.date),...root.suiviFinancier.encaissements.map(e=>e.dateISO),...root.entrees.filter(e=>e.dejaRecue).map(e=>e.dateSpecifique||'')]:[]),
  ...root.programmes.operations.map(o=>o.dateISO),
  ...root.journal.map(j=>j.nouvelleValeur?.dateISO||j.dateHeure)
 ].map(d=>String(d||'').slice(0,10)).filter(dateValide);
 const debut=dates.reduce((a,b)=>b<a?b:a,reference),fin=dates.reduce((a,b)=>b>a?b:a,reference);
 return historiqueOperations(root,contexte,debut,fin).filter(a=>a.statut==='effectuee');
}
export function grouperParJour<T extends {dateISO:string}>(lignes:T[]):[string,T[]][]{
 const groupes=new Map<string,T[]>();
 for(const l of lignes)groupes.set(l.dateISO,[...(groupes.get(l.dateISO)||[]),l]);
 return [...groupes];
}
