/** « À planifier » : tout ce qui attend encore une date ou un montant. Rien n'y est déduit du solde avant paiement. */
import type {AppStore,Besoin,Engagement} from '../store/useAppStore';
import {pretsEnCours} from './motifPret';

export interface APlanifier{type:'besoin'|'engagement'|'entree';id:string;libelle:string;montant:number;dateISO?:string}

const paye=(root:Pick<AppStore,'validations'>,type:'besoin'|'engagement',id:string)=>root.validations.filter(v=>!v.annulePar&&!v.annulationDe&&v.typeSource===type&&v.chargeId===type+':'+id).reduce((n,v)=>n+v.montantReel,0);
/** Jamais chiffré : ni réglé, ni à zéro parce qu'il a été payé. */
export const sansMontant=(root:Pick<AppStore,'validations'>,type:'besoin'|'engagement',x:Besoin|Engagement)=>!(x.montant>0)&&!(x.montantInitial&&x.montantInitial>0)&&!paye(root,type,x.id);

export function aPlanifier(root:Pick<AppStore,'besoins'|'engagements'|'validations'>&{entrees?:AppStore['entrees']}):APlanifier[]{
 const liste:APlanifier[]=[];
 for(const b of root.besoins){
  if(b.realise)continue;
  if(b.montant>0?!b.datePrevue:sansMontant(root,'besoin',b))liste.push({type:'besoin',id:b.id,libelle:b.libelle,montant:Math.max(0,b.montant),dateISO:b.datePrevue?.slice(0,10)});
 }
 for(const e of root.engagements){
  if(e.echelonne)continue;
  if(e.montant>0?!e.datePrevueRemb:sansMontant(root,'engagement',e))liste.push({type:'engagement',id:e.id,libelle:e.libelle,montant:Math.max(0,e.montant),dateISO:e.datePrevueRemb?.slice(0,10)});
 }
 // Argent prêté sans date de retour : il attend une date comme le reste.
 for(const p of pretsEnCours({entrees:root.entrees||[]}))if(!p.dateISO)liste.push({type:'entree',id:p.entree.id,libelle:p.entree.libelle,montant:p.reste});
 return liste;
}
