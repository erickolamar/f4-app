import type {CompteF4} from './comptes';
import {arrondi} from '../programmes/finance';

/** Coffre-fort : il protège une partie de l'argent d'un compte, sans la déplacer. */
export type ModeleCoffre='royal'|'titan';
export type OuvertureCoffre='points'|'combinaison'|'secrets'|'sans';
export const OUVERTURES:Record<OuvertureCoffre,[string,string]>={points:['Trois points','toucher la porte'],combinaison:['Combinaison','mon code'],secrets:['Endroits secrets','mes 3 endroits'],sans:['Sans code','un toucher']};
export const LIEUX:Record<string,string>={hg:'Roue haut gauche',hd:'Roue haut droite',haut:'Point du haut',centre:'Centre',bg:'Roue bas gauche',bd:'Roue bas droite'};
export interface ObjectifCoffre{montant:number;libelle:string;/** Jour où cet objectif a été fixé (absent sur les anciens coffres). */depuis?:string}
export type NatureLigne='besoin'|'engagement'|'investissement';
/** Un paiement confirmé après règlement hors de F4. `enCours` : enregistré, encore annulable ; `validation` : l'exécution qui l'a figé. */
export interface PaiementLigne{id:string;montant:number;dateISO:string;compteId:string;/** Absent : payé par le coffre. `courant` : avancé, à régulariser. `hors` : réglé sans le coffre. */mode?:'courant'|'hors';enCours?:boolean;validation?:string;valideLe?:string}
/** Une ligne ne quitte jamais la liste : `payeLe` dit seulement qu'elle est réglée en entier. */
export interface LigneCoffre{id:string;libelle:string;montant:number;payeLe?:string;nature?:NatureLigne;dateISO?:string;paiements?:PaiementLigne[];/** La ligne du plan d’où elle vient, pour pouvoir la lui rendre. */source?:{id:string;total:number;objet:Record<string,unknown>}}
/** Un retrait « pour l'objectif » n'est pas une faute : la préservation continue. */
export interface MouvementCoffre{id:string;type:'creation'|'depot'|'retrait';dateISO:string;compteId?:string;montant:number;solde:number;motif?:'objectif'}
export interface CoffreF4{id:string;nom:string;modele:ModeleCoffre;creeLe:string;archive?:boolean;ouverture?:OuvertureCoffre;code?:number[];lieux?:string[];objectif?:ObjectifCoffre;liste?:LigneCoffre[];affectations:{compteId:string;montant:number;/** Où se trouve vraiment cet argent, dit par l'utilisateur. */lieu?:string}[];mouvements:MouvementCoffre[]}
type Registre={comptes:CompteF4[];coffres?:CoffreF4[]}|undefined;

export const payeLigne=(l:LigneCoffre)=>l.paiements?.length?arrondi(l.paiements.reduce((n,p)=>n+p.montant,0)):l.payeLe?l.montant:0;
export const resteLigne=(l:LigneCoffre)=>arrondi(Math.max(0,l.montant-payeLigne(l)));
/** Ce que la liste attend encore, et ce que le coffre ne couvre pas. */
/** Ce que le compte courant a avancé et que le coffre doit encore rendre. */
export const avanceLigne=(l:LigneCoffre)=>arrondi((l.paiements||[]).reduce((n,p)=>n+(p.mode==='courant'?p.montant:0),0));
export const avanceListe=(c:CoffreF4)=>arrondi((c.liste||[]).reduce((n,l)=>n+avanceLigne(l),0));
export const resteListe=(c:CoffreF4)=>arrondi((c.liste||[]).reduce((n,l)=>n+resteLigne(l),0));
export const manqueListe=(c:CoffreF4)=>arrondi(Math.max(0,resteListe(c)+avanceListe(c)-montantCoffre(c)));
export interface ExecutionListe{id:string;dateISO:string;total:number;lignes:{ligneId:string;libelle:string;paye:number;reste:number;dateISO:string}[]}
/** Les rapports : une exécution par validation, la plus récente d'abord. */
export function executionsListe(c:CoffreF4):ExecutionListe[]{
 const r=new Map<string,ExecutionListe>();
 for(const l of c.liste||[]){let cumul=0;
  for(const p of l.paiements||[]){cumul=arrondi(cumul+p.montant);if(!p.validation)continue;
   const e=r.get(p.validation)||{id:p.validation,dateISO:p.valideLe||p.dateISO,total:0,lignes:[]};
   const x=e.lignes.find(x=>x.ligneId===l.id);
   if(x){x.paye=arrondi(x.paye+p.montant);x.reste=arrondi(Math.max(0,l.montant-cumul));}
   else e.lignes.push({ligneId:l.id,libelle:l.libelle,paye:p.montant,reste:arrondi(Math.max(0,l.montant-cumul)),dateISO:p.dateISO});
   e.total=arrondi(e.total+p.montant);r.set(p.validation,e);}
 }
 return Array.from(r.values()).sort((a,b)=>b.dateISO.localeCompare(a.dateISO)||b.id.localeCompare(a.id));
}
export const montantCoffre=(c:CoffreF4)=>arrondi(c.affectations.reduce((n,a)=>n+a.montant,0));
export const payeObjectif=(c:CoffreF4)=>arrondi(c.mouvements.reduce((n,m)=>n+(m.motif==='objectif'?m.montant:0),0));
/** « 300000 pour mon projet » : le montant et ce qu'il vise. */
export function lireObjectif(texte:string):ObjectifCoffre|undefined{
 const m=texte.match(/(\d(?:[\d\s.]*\d)?)\s*(?:f\s*cfa|fcfa|f\b)?\s*(.*)$/i);if(!m)return;
 const montant=Number(m[1].replace(/[\s.]/g,''));if(!(montant>0))return;
 return{montant,libelle:m[2].trim().replace(/^pour\s+/i,'')};
}
export function exigerOuverture(o:OuvertureCoffre,code?:number[],lieux?:string[]){
 if(!(o in OUVERTURES))throw Error('Ouverture inconnue.');
 if(o==='combinaison'&&!(code?.length===3&&code.every(n=>Number.isInteger(n)&&n>=0&&n<=9)))throw Error('Choisissez un code à 3 chiffres.');
 if(o==='secrets'&&!(lieux?.length===3&&new Set(lieux).size===3&&lieux.every(l=>l in LIEUX)))throw Error('Choisissez 3 endroits différents.');
}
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
  if(m.type==='retrait'&&m.motif!=='objectif')depuis=m.solde>0?m.dateISO:undefined;else if(!depuis&&m.solde>0)depuis=m.dateISO;
 }
 const preservation=depuis?jours(depuis,aujourdhui):0,i=PALIERS.filter(p=>preservation>=p[0]).length-1,suivant=PALIERS[i+1];
 return{preservation,record:Math.max(record,preservation),niveau:PALIERS[i][1],suivant:suivant?{nom:suivant[1],dans:suivant[0]-preservation}:undefined};
}
export function verifierCoffres(b:{comptes:CompteF4[];coffres?:CoffreF4[]}){
 const l=b.coffres;if(l===undefined)return;
 const ok=Array.isArray(l)&&new Set(l.map(c=>c.id)).size===l.length&&l.every(c=>c.id&&c.nom?.trim()&&['royal','titan'].includes(c.modele)&&Array.isArray(c.affectations)&&Array.isArray(c.mouvements)
  &&(c.ouverture===undefined||c.ouverture in OUVERTURES)&&(c.objectif===undefined||c.objectif.montant>0)&&(c.liste===undefined||Array.isArray(c.liste)&&c.liste.every(l=>l.id&&l.montant>0&&(l.nature===undefined||l.nature==='besoin'||l.nature==='engagement'||l.nature==='investissement')&&(l.paiements===undefined||l.paiements.every(p=>p.id&&p.montant>0)&&payeLigne(l)<=l.montant)))
  &&c.affectations.every(a=>Number.isFinite(a.montant)&&a.montant>0&&b.comptes.some(x=>x.id===a.compteId&&!x.aAutrui))&&(!c.archive||!c.affectations.length));
 if(!ok)throw Error('Coffre-fort invalide.');
}
