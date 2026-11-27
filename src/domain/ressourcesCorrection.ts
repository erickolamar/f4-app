import type {AppStore,EntreeFinanciere} from '../store/useAppStore';
import {arrondi,dateValide,montantValide} from '../programmes/finance';

export interface RessourceCorrection {
 nature:'entree'|'epargne'|'emprunt';dateISO:string;certain:boolean;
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
export function epargneDisponible(root:Pick<AppStore,'entrees'|'epargne'>){return Math.max(0,arrondi((root.epargne?.solde||0)-epargneReservee(root)));}
/** Un retrait effectué ailleurs est déjà dans le solde réel : il ne peut
 * financer une seconde fois la même mobilisation encore annoncée. */
export function bornerMobilisations(root:Pick<AppStore,'entrees'|'epargne'>,entrees:EntreeFinanciere[]){
 let disponible=Math.max(0,root.epargne?.solde||0);
 const plafonds=new Map<string,number>();
 for(const e of [...root.entrees].filter(e=>e.financement?.nature==='epargne').sort((a,b)=>(a.dateSpecifique||'').localeCompare(b.dateSpecifique||'')||a.id.localeCompare(b.id))){const reste=resteRessource(e),part=Math.min(disponible,reste);disponible=arrondi(disponible-part);plafonds.set(e.id,arrondi(e.montant-reste+part));}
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
