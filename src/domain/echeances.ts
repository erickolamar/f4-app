import type {AppStore,Charge,Engagement,Besoin} from '../store/useAppStore';
import type {ReferenceEcheance} from './resultatsTypes';
import {registreVide} from './resultatsTypes';
import {chargeEstApplicableLeJour,getMontantChargePourDate} from './charges';
import {jourISO,dateLocale,dateValide,arrondi,preparerProjectionProgrammes,validationsConsommation} from '../programmes/finance';
export type DonneesEcheances=Pick<AppStore,'charges'|'engagements'|'besoins'|'validations'|'reglements'|'programmes'|'suiviFinancier'>;
export interface EcheanceResultat {cle:string;source:ReferenceEcheance;dateISO:string;dateInitialeISO:string;libelle:string;prevu:number;paye:number;reste:number;economie:number;statut:'a_venir'|'ouverte'|'partielle'|'reglee'|'soldee'|'annulee'|'reportee'|'impayee';imprevuOrigine:boolean}
export const cleEcheance=(s:ReferenceEcheance)=>s.type+'|'+s.id+'|'+s.dateISO;
export function montantInitialSource(root:DonneesEcheances,s:ReferenceEcheance):number {
 if(s.type==='charge'){const c=root.charges.find(c=>c.id===s.id);if(!c)return 0;if(c.echelonne)return (c.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO).reduce((n,e)=>n+(e.montantInitial??e.montant),0);return getMontantChargePourDate({...c,avances:[]},dateLocale(s.dateISO));}
 if(s.type==='engagement'){const e=root.engagements.find(e=>e.id===s.id);return e?.echelonne?(e.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO).reduce((n,e)=>n+(e.montantInitial??e.montant),0):e?.montantInitial??e?.montant??0;}
 const b=root.besoins.find(b=>b.id===s.id);return b?.montantInitial??b?.montant??0;
}
export function etatEcheance(root:DonneesEcheances,s:ReferenceEcheance,libelle:string,prevu:number,reference=jourISO(),imprevuOrigine=false):EcheanceResultat {
 const registre=root.suiviFinancier||registreVide();
 const decisions=registre.decisions.filter(d=>!d.annulePar&&cleEcheance(d.source)===cleEcheance(s));const decision=decisions[decisions.length-1];
 const vs=validationsConsommation(root.validations,root.programmes).filter(v=>v.affectations?v.affectations.some(a=>cleEcheance(a.source)===cleEcheance(s)):!v.programmeId&&(v.typeSource?v.typeSource===s.type&&v.chargeId===(s.type==='charge'?s.id:s.type+':'+s.id):v.chargeId===s.id||v.chargeId===s.type+':'+s.id)&&(v.occurrenceISO||v.date)===s.dateISO);
 const regles=root.reglements.filter(r=>(r.chargeId===s.id||r.chargeId===s.type+':'+s.id)&&r.dateISO===s.dateISO);
 const avance=s.type==='charge'?(root.charges.find(c=>c.id===s.id)?.avances||[]).filter(a=>a.date===s.dateISO).reduce((n,a)=>n+a.montant,0):0;
 const objetEchelonne=s.type==='charge'?root.charges.find(c=>c.id===s.id):s.type==='engagement'?root.engagements.find(c=>c.id===s.id):undefined;
 const residuelEchelonne=objetEchelonne?.echelonne?(objetEchelonne.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO&&!e.payee).reduce((n,e)=>n+e.montant,0):prevu;
 const creditDeclare=decision?0:Math.max(avance,Math.max(0,prevu-residuelEchelonne));
 const paiement=arrondi(Math.max(vs.reduce((n,v)=>n+(v.affectations?v.affectations.filter(a=>cleEcheance(a.source)===cleEcheance(s)).reduce((n,a)=>n+a.montant,0):v.montantReel),0),regles.reduce((n,r)=>n+r.montant,0),creditDeclare));
 const realise=s.type==='besoin'&&root.besoins.find(b=>b.id===s.id)?.realise;
 const reste=decision||realise?0:Math.max(0,arrondi(prevu-paiement));
 const date=decision?.type==='reportee'?decision.nouvelleDateISO!:s.dateISO;
 const statut:EcheanceResultat['statut']=decision?.type==='annulee'?'annulee':decision?.type==='soldee'?'soldee':decision?.type==='reportee'?'reportee':reste===0?'reglee':date<reference?'impayee':paiement>0?'partielle':date>reference?'a_venir':'ouverte';
 return {cle:cleEcheance(s),source:s,dateISO:date,dateInitialeISO:s.dateISO,libelle,prevu:arrondi(prevu),paye:paiement,reste,economie:decision?.economieConfirmee||0,statut,imprevuOrigine};
}
/** Une occurrence, un reste dû. Les avances et validations ne sont jamais additionnées deux fois. */
export function enumererEcheances(root:DonneesEcheances,debutISO:string,finISO:string,reference=jourISO()):EcheanceResultat[] {
 if(!dateValide(debutISO)||!dateValide(finISO)||finISO<debutISO)return [];
 const prepare=preparerProjectionProgrammes({charges:root.charges,engagements:root.engagements,besoins:root.besoins,entrees:[],soldeInitial:0},root.programmes);
 const result:EcheanceResultat[]=[];const fin=dateLocale(finISO);let count=0;
 const push=(type:ReferenceEcheance['type'],id:string,date:string,libelle:string,prevu:number,imprevu=false)=>{if(prevu>0)result.push(etatEcheance(root,{type,id,dateISO:date},libelle,prevu,reference,imprevu));};
 for(let d=dateLocale(debutISO);d<=fin&&count<731;d.setDate(d.getDate()+1),count++){
  const iso=jourISO(d);
  for(const c of prepare.charges){if(c.echelonne){const montant=(c.echeances||[]).filter(e=>e.date.slice(0,10)===iso).reduce((n,e)=>n+(e.montantInitial??e.montant),0);push('charge',c.id,iso,c.libelle,montant,!!c.imprevuOrigine);}else if(chargeEstApplicableLeJour(c,d))push('charge',c.id,iso,c.libelle,getMontantChargePourDate({...c,avances:[]},d),!!c.imprevuOrigine);}
  for(const e of prepare.engagements){if(e.echelonne){const montant=(e.echeances||[]).filter(x=>x.date.slice(0,10)===iso).reduce((n,x)=>n+(x.montantInitial??x.montant),0);push('engagement',e.id,iso,e.libelle,montant);}else if(e.datePrevueRemb?.slice(0,10)===iso)push('engagement',e.id,iso,e.libelle,e.montantInitial??e.montant);}
  for(const b of prepare.besoins)if(b.datePrevue?.slice(0,10)===iso)push('besoin',b.id,iso,b.libelle,b.montantInitial??b.montant,!!b.imprevuOrigine);
 }
 return result.sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.libelle.localeCompare(b.libelle));
}
