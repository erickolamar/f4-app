import {protegeSur} from './coffre';
import type {AppStore,EntreeFinanciere} from '../store/useAppStore';
import {arrondi,dateValide,montantValide} from '../programmes/finance';
import {configurationEntreePourDate} from './versionsFinancieres';

export interface RessourceCorrection {
 nature:'entree'|'epargne'|'emprunt';dateISO:string;certain:boolean;
 compteEpargneId?:string;compteGestionId?:string;
 remboursementISO?:string;alerteISO?:string;source?:string;
}
export interface FinancementPrevu extends RessourceCorrection {planId:string;engagementId?:string}
export function resteRessource(e:EntreeFinanciere){
 if(e.dejaRecue||e.receptions?.some(r=>r.soldee))return 0;
 return Math.max(0,arrondi(e.montant-(e.receptions||[]).reduce((n,r)=>n+r.montant,0)));
}
/** L'épargne est un compte distinct du solde. Ses mobilisations prévues
 * réservent une capacité, sans créer de transfert ni d'encaissement. */
export function epargneReservee(root:Pick<AppStore,'entrees'>){return arrondi(root.entrees.filter(e=>e.financement?.nature==='epargne').reduce((n,e)=>n+resteRessource(e),0));}
/** L'épargne placée au coffre-fort n'est plus mobilisable tant qu'elle n'en est pas retirée. */
const epargneAuCoffre=(root:{comptabilite?:AppStore['comptabilite']})=>(root.comptabilite?.comptes||[]).filter(c=>c.nature==='epargne').reduce((n,c)=>n+protegeSur(root.comptabilite,c.id),0);
export function epargneDisponible(root:Pick<AppStore,'entrees'|'epargne'>&{comptabilite?:AppStore['comptabilite']}){return Math.max(0,arrondi((root.epargne?.solde||0)-epargneReservee(root)-epargneAuCoffre(root)));}
type EpargneComptes=Pick<AppStore,'entrees'|'epargne'>&Partial<Pick<AppStore,'comptabilite'|'journal'>>;
/** Les anciennes mobilisations non affectées restent dans l'épargne existante à répartir. */
export function compteEpargneMobilisation(root:EpargneComptes,e:EntreeFinanciere){const cfg=e.dateSpecifique?configurationEntreePourDate({journal:root.journal||[]},e,e.dateSpecifique.slice(0,10)):e;return cfg.financement?.compteEpargneId||(root.comptabilite?.comptes.some(c=>c.id==='epargne-principale')?'epargne-principale':root.comptabilite?.epargneDefaut);}
export function reserveEpargneCompte(root:EpargneComptes,id:string,ignorerEntreeId?:string){return arrondi(root.entrees.filter(e=>e.id!==ignorerEntreeId&&e.financement?.nature==='epargne'&&compteEpargneMobilisation(root,e)===id).reduce((n,e)=>n+resteRessource(e),0));}
export function disponibleEpargneCompte(root:EpargneComptes,id?:string,ignorerEntreeId?:string){
 if(!root.comptabilite)return Math.max(0,arrondi(root.epargne.solde-root.entrees.filter(e=>e.id!==ignorerEntreeId&&e.financement?.nature==='epargne').reduce((n,e)=>n+resteRessource(e),0)));
 const compte=root.comptabilite.comptes.find(c=>c.id===(id||root.comptabilite!.epargneDefaut)&&c.nature==='epargne');
 return compte?Math.max(0,arrondi(compte.solde-reserveEpargneCompte(root,compte.id,ignorerEntreeId)-protegeSur(root.comptabilite,compte.id))):0;
}
/** Capture les comptes choisis pour la prévision, sans déplacer d'argent. */
export function affecterComptesRessource(root:AppStore,r:RessourceCorrection,montant:number):RessourceCorrection{
 const b=root.comptabilite;if(!b){if(r.compteEpargneId||r.compteGestionId)throw Error('Activez les comptes avant d’en choisir un.');return r;}
 const gestion=r.compteGestionId||b.gestionDefaut;
 if(!b.comptes.some(c=>c.id===gestion&&c.nature==='gestion'&&c.inclus))throw Error('Choisissez un compte de gestion inclus pour recevoir cette ressource.');
 if(r.nature!=='epargne')return {...r,compteGestionId:gestion};
 const source=r.compteEpargneId||b.epargneDefaut;
 if(!b.comptes.some(c=>c.id===source&&c.nature==='epargne')||montant>disponibleEpargneCompte(root,source))throw Error('Ce compte d’épargne ne couvre pas cette mobilisation après les sommes déjà réservées.');
 return {...r,compteGestionId:gestion,compteEpargneId:source};
}
/** Un retrait effectué ailleurs est déjà dans le solde réel : il ne peut
 * financer une seconde fois la même mobilisation encore annoncée. */
export function bornerMobilisations(root:EpargneComptes,entrees:EntreeFinanciere[]){
 let disponible=Math.max(0,root.epargne?.solde||0);
 const parCompte=new Map(root.comptabilite?.comptes.filter(c=>c.nature==='epargne').map(c=>[c.id,Math.max(0,c.solde)])||[]);
 const plafonds=new Map<string,number>();
 for(const e of [...root.entrees].filter(e=>e.financement?.nature==='epargne').sort((a,b)=>(a.dateSpecifique||'').localeCompare(b.dateSpecifique||'')||a.id.localeCompare(b.id))){const compte=compteEpargneMobilisation(root,e),capacite=root.comptabilite?(parCompte.get(compte||'')||0):disponible,reste=resteRessource(e),part=Math.min(disponible,capacite,reste);disponible=arrondi(disponible-part);if(compte)parCompte.set(compte,arrondi(capacite-part));plafonds.set(e.id,arrondi(e.montant-reste+part));}
 return entrees.map(e=>plafonds.has(e.id)?{...e,montant:Math.min(e.montant,plafonds.get(e.id)!)}:e);
}
export function verifierRessource(r:RessourceCorrection,montant:number,debut:string,fin:string){
 if(!montantValide(montant))throw Error('Précisez un montant positif.');
 if(!['entree','epargne','emprunt'].includes(r.nature)||typeof r.certain!=='boolean'||!dateValide(r.dateISO)||r.dateISO<debut||r.dateISO>fin)throw Error('La réception prévue doit être datée dans la période du plan.');
 if(r.nature==='emprunt'){
  if(!r.source?.trim()||!r.remboursementISO||!dateValide(r.remboursementISO)||r.remboursementISO<r.dateISO)throw Error('Précisez le prêteur et un remboursement après la réception prévue.');
  if(r.alerteISO&&(!dateValide(r.alerteISO)||r.alerteISO<debut||r.alerteISO>r.remboursementISO))throw Error('La date d’alerte doit précéder ou égaler le remboursement et ne pas être passée.');
 }
 if(r.nature==='epargne'&&!r.source?.trim())throw Error('Précisez la source de l’épargne mobilisable, distincte du solde disponible.');
}
