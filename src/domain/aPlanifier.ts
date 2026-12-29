/** « À planifier » : tout ce qui attend encore une date ou un montant. Rien n'y est déduit du solde avant paiement. */
import type {AppStore,Besoin,Engagement} from '../store/useAppStore';
import {pretsEnCours} from './motifPret';
import {coffresActifs,resteLigne} from './coffre';

export interface APlanifier{type:'besoin'|'engagement'|'entree'|'coffre'|'investissement';id:string;libelle:string;montant:number;dateISO?:string;
 /** Ligne d'une liste de coffre : financée par le coffre, elle reste ici jusqu'à son paiement complet, même datée. */
 coffre?:{coffreId:string;ligneId:string;nom:string;nature:'besoin'|'engagement'|'investissement'}}

const paye=(root:Pick<AppStore,'validations'>,type:'besoin'|'engagement',id:string)=>root.validations.filter(v=>!v.annulePar&&!v.annulationDe&&v.typeSource===type&&v.chargeId===type+':'+id).reduce((n,v)=>n+v.montantReel,0);
/** Jamais chiffré : ni réglé, ni à zéro parce qu'il a été payé. */
export const sansMontant=(root:Pick<AppStore,'validations'>,type:'besoin'|'engagement',x:Besoin|Engagement)=>!(x.montant>0)&&!(x.montantInitial&&x.montantInitial>0)&&!paye(root,type,x.id);

/** `tout` : aussi les lignes datées, pour modifier depuis les rappels une date dépassée. */
export function aPlanifier(root:Pick<AppStore,'besoins'|'engagements'|'validations'>&{entrees?:AppStore['entrees'];comptabilite?:AppStore['comptabilite'];investissements?:AppStore['investissements']},tout=false):APlanifier[]{
 const liste:APlanifier[]=[];
 for(const b of root.besoins){
  if(b.realise)continue;
  if(b.montant>0?tout||!b.datePrevue:sansMontant(root,'besoin',b))liste.push({type:'besoin',id:b.id,libelle:b.libelle,montant:Math.max(0,b.montant),dateISO:b.datePrevue?.slice(0,10)});
 }
 for(const e of root.engagements){
  if(e.echelonne)continue;
  if(e.montant>0?tout||!e.datePrevueRemb:sansMontant(root,'engagement',e))liste.push({type:'engagement',id:e.id,libelle:e.libelle,montant:Math.max(0,e.montant),dateISO:e.datePrevueRemb?.slice(0,10)});
 }
 // Un investissement ponctuel attend sa date comme le reste.
 for(const i of root.investissements||[])if(i.frequence==='Ponctuel'&&i.statut!=='termine'&&!i.dateDebut&&i.montantPeriodique>0)liste.push({type:'investissement',id:i.id,libelle:i.libelle,montant:i.montantPeriodique});
 // Argent prêté sans date de retour : il attend une date comme le reste.
 for(const p of pretsEnCours({entrees:root.entrees||[]}))if(!p.dateISO)liste.push({type:'entree',id:p.entree.id,libelle:p.entree.libelle,montant:p.reste});
 // Une seule ligne, vue ici et dans le coffre : rien n'est recopié, donc rien n'est compté deux fois.
 for(const c of coffresActifs(root.comptabilite))for(const l of c.liste||[])if(resteLigne(l)>0)liste.push({type:'coffre',id:c.id+'|'+l.id,libelle:l.libelle,montant:resteLigne(l),dateISO:l.dateISO,coffre:{coffreId:c.id,ligneId:l.id,nom:c.nom,nature:l.nature||'besoin'}});
 return liste;
}
