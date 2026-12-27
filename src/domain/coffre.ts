import type {CompteF4} from './comptes';
import {arrondi} from '../programmes/finance';

/** Coffre-fort : il protège une partie de l'argent d'un compte, sans la déplacer. */
export type ModeleCoffre='royal'|'titan';
export interface MouvementCoffre{id:string;type:'creation'|'depot'|'retrait';dateISO:string;compteId?:string;montant:number;solde:number}
export interface CoffreF4{id:string;nom:string;modele:ModeleCoffre;creeLe:string;archive?:boolean;affectations:{compteId:string;montant:number}[];mouvements:MouvementCoffre[]}
type Registre={comptes:CompteF4[];coffres?:CoffreF4[]}|undefined;

export const montantCoffre=(c:CoffreF4)=>arrondi(c.affectations.reduce((n,a)=>n+a.montant,0));
export const coffresActifs=(b:Registre)=>(b?.coffres||[]).filter(c=>!c.archive);
export const totalCoffres=(b:Registre)=>arrondi(coffresActifs(b).reduce((n,c)=>n+montantCoffre(c),0));
export const protegeSur=(b:Registre,compteId:string)=>arrondi(coffresActifs(b).reduce((n,c)=>n+c.affectations.filter(a=>a.compteId===compteId).reduce((m,a)=>m+a.montant,0),0));
/** Ce qu'un compte peut encore utiliser hors coffre (négatif : le coffre n'est plus couvert). */
export const soldeLibre=(b:Registre,c:CompteF4)=>arrondi(c.solde-protegeSur(b,c.id));
export const manqueCoffres=(b:Registre)=>arrondi((b?.comptes||[]).reduce((n,c)=>n+Math.max(0,protegeSur(b,c.id)-c.solde),0));

export const PALIERS:[number,string][]=[[0,'Graine'],[30,'Bronze'],[90,'Argent'],[180,'Or'],[365,'Platine'],[730,'Diamant'],[1825,'Héritage']];
const jours=(de:string,a:string)=>Math.max(0,Math.round((Date.parse(a.slice(0,10))-Date.parse(de.slice(0,10)))/86400000));
/** Préservation : jours depuis le dernier retrait, ou depuis le premier dépôt d'un coffre vide. Un dépôt ne la remet pas à zéro. */
export function compteursCoffre(c:CoffreF4,aujourdhui:string){
 let depuis:string|undefined,record=0;
 for(const m of c.mouvements){
  if(depuis)record=Math.max(record,jours(depuis,m.dateISO));
  if(m.type==='retrait')depuis=m.solde>0?m.dateISO:undefined;else if(!depuis&&m.solde>0)depuis=m.dateISO;
 }
 const preservation=depuis?jours(depuis,aujourdhui):0,i=PALIERS.filter(p=>preservation>=p[0]).length-1,suivant=PALIERS[i+1];
 return{preservation,record:Math.max(record,preservation),niveau:PALIERS[i][1],suivant:suivant?{nom:suivant[1],dans:suivant[0]-preservation}:undefined};
}
export function verifierCoffres(b:{comptes:CompteF4[];coffres?:CoffreF4[]}){
 const l=b.coffres;if(l===undefined)return;
 const ok=Array.isArray(l)&&new Set(l.map(c=>c.id)).size===l.length&&l.every(c=>c.id&&c.nom?.trim()&&['royal','titan'].includes(c.modele)&&Array.isArray(c.affectations)&&Array.isArray(c.mouvements)
  &&c.affectations.every(a=>Number.isFinite(a.montant)&&a.montant>0&&b.comptes.some(x=>x.id===a.compteId&&!x.aAutrui))&&(!c.archive||!c.affectations.length));
 if(!ok)throw Error('Coffre-fort invalide.');
}
