import {dateEngagement,engagementsDates} from './resteDu';
import {configurationChargePourDate} from './versionsCharges';
import {echeancesBudgets} from './budgetsFinanciers';
export {configurationChargePourDate} from './versionsCharges';
import {MAX_JOURS_PROJECTION} from './limitesProjection';
import type {AppStore,Charge,Engagement,Besoin} from '../store/useAppStore';
import type {ReferenceEcheance} from './resultatsTypes';
import {registreVide} from './resultatsTypes';
import {chargeEstApplicableLeJour,getMontantChargePourDate} from './charges';
import {jourISO,dateLocale,dateValide,arrondi,preparerProjectionProgrammes,programmePourSource,validationsConsommation} from '../programmes/finance';
export type DonneesEcheances=Pick<AppStore,'charges'|'engagements'|'besoins'|'validations'|'reglements'|'programmes'|'suiviFinancier'>&Partial<Pick<AppStore,'journal'>>;
export interface EcheanceResultat {dateInactive?:boolean;persistante?:boolean;budget?:import('./budgetsFinanciers').ReferenceBudget;cle:string;source:ReferenceEcheance;dateISO:string;dateInitialeISO:string;libelle:string;prevu:number;paye:number;reste:number;economie:number;statut:'a_venir'|'ouverte'|'partielle'|'reglee'|'soldee'|'annulee'|'reportee'|'impayee';imprevuOrigine:boolean;verification?:'du'|'non_consomme'|'a_verifier'}
export const cleEcheance=(s:ReferenceEcheance)=>s.type+'|'+s.id+'|'+s.dateISO;
/** Part réglée du budget sélectionné ; les avances d'autres jours et les surplus restent dans le journal réel. */
export const montantPlanRegle=(es:EcheanceResultat[])=>arrondi(es.reduce((n,e)=>n+Math.min(e.prevu,e.paye),0));
export function referencesPlan(root:DonneesEcheances){
 const references=new Map<string,{source:ReferenceEcheance;plafond:number;libelle:string}>();
 for(const v of validationsConsommation(root.validations,root.programmes)){
  if(v.programmeId||v.affectationBudget)continue;
  for(const a of v.qualificationInitiale?.affectations||[]){const cle=cleEcheance(a.source);if(!references.has(cle))references.set(cle,{source:a.source,plafond:a.plafond,libelle:v.libelle});}
 }
 return references;
}
/** Une révision explicite du reste d’une dette/besoin ne réécrit pas le plafond archivé des paiements.
 * Seule la prévision courante reprend le nouveau total (payé conservé + reste révisé), prouvé par le journal. */
function montantRevise(root:DonneesEcheances,s:ReferenceEcheance):number|undefined {
 if(s.type==='charge')return;
 const objet=s.type==='engagement'?root.engagements.find(x=>x.id===s.id):root.besoins.find(x=>x.id===s.id);
 if(!objet||'echelonne' in objet&&objet.echelonne)return;
 const date=s.type==='engagement'?dateEngagement(root,objet as Engagement):(objet as Besoin).datePrevue;
 if(date?.slice(0,10)!==s.dateISO)return;
 const decision=(root.journal||[]).slice().reverse().find(j=>j.typeObjet===s.type&&j.ancienneValeur?.id===s.id&&j.nouvelleValeur?.id===s.id&&typeof j.nouvelleValeur.montantInitial==='number'&&(j.ancienneValeur.montantInitial??j.ancienneValeur.montant)!==j.nouvelleValeur.montantInitial);
 return decision&&objet.montantInitial===decision.nouvelleValeur.montantInitial?objet.montantInitial:undefined;
}
export function montantInitialSource(root:DonneesEcheances,s:ReferenceEcheance):number {
 const revise=montantRevise(root,s);if(revise!==undefined)return revise;
 const reference=referencesPlan(root).get(cleEcheance(s));if(reference)return reference.plafond;
 if(s.type==='charge'){const c=configurationChargePourDate(root,s.id,s.dateISO);if(!c)return 0;if(c.echelonne)return (c.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO).reduce((n,e)=>n+(e.montantInitial??e.montant),0);return getMontantChargePourDate({...c,avances:[]},dateLocale(s.dateISO));}
 if(s.type==='engagement'){const e=root.engagements.find(e=>e.id===s.id);return e?.echelonne?(e.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO).reduce((n,e)=>n+(e.montantInitial??e.montant),0):e?.montantInitial??e?.montant??0;}
 const b=root.besoins.find(b=>b.id===s.id);return b?.montantInitial??b?.montant??0;
}
export function etatEcheance(root:DonneesEcheances,s:ReferenceEcheance,libelle:string,prevu:number,reference=jourISO(),imprevuOrigine=false):EcheanceResultat {
 const registre=root.suiviFinancier||registreVide();
 const decisions=registre.decisions.filter(d=>!d.annulePar&&cleEcheance(d.source)===cleEcheance(s));const decision=decisions[decisions.length-1];
 const vs=validationsConsommation(root.validations,root.programmes).filter(v=>v.affectations?v.affectations.some(a=>cleEcheance(a.source)===cleEcheance(s)):!v.programmeId&&(v.typeSource?v.typeSource===s.type&&v.chargeId===(s.type==='charge'?s.id:s.type+':'+s.id):v.chargeId===s.id||v.chargeId===s.type+':'+s.id)&&(v.occurrenceISO||v.date)===s.dateISO);
 const regles=root.reglements.filter(r=>(r.chargeId===s.id||r.chargeId===s.type+':'+s.id)&&r.dateISO===s.dateISO);
 const avance=s.type==='charge'?(root.charges.find(c=>c.id===s.id)?.avances||[]).filter(a=>a.date===s.dateISO).reduce((n,a)=>n+a.montant,0):0;
 const objetEchelonne=s.type==='charge'?configurationChargePourDate(root,s.id,s.dateISO):s.type==='engagement'?root.engagements.find(c=>c.id===s.id):undefined;
 const residuelEchelonne=objetEchelonne?.echelonne?(objetEchelonne.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO&&!e.payee).reduce((n,e)=>n+e.montant,0):prevu;
 const creditDeclare=decision?0:Math.max(avance,Math.max(0,prevu-residuelEchelonne));
 const paiement=arrondi(Math.max(vs.reduce((n,v)=>n+(v.affectations?v.affectations.filter(a=>cleEcheance(a.source)===cleEcheance(s)).reduce((n,a)=>n+a.montant,0):v.montantReel),0),regles.reduce((n,r)=>n+r.montant,0),creditDeclare));
 const realise=s.type==='besoin'&&root.besoins.find(b=>b.id===s.id)?.realise;
 const verification=registre.verifications?.find(v=>cleEcheance(v.source)===cleEcheance(s))?.etat;
 const nonConsomme=verification==='non_consomme'&&s.type==='charge'&&root.charges.find(c=>c.id===s.id)?.type==='Variable';
 const attente=registre.traitementsEcheances?.some(t=>t.action==='attente'&&cleEcheance(t.source)===cleEcheance(s));
 const reste=decision||realise||nonConsomme?0:Math.max(0,Math.min(arrondi(prevu-paiement),attente&&s.type==='besoin'?(root.besoins.find(b=>b.id===s.id)?.montant??0):Infinity));
 const cfg=s.type==='charge'?configurationChargePourDate(root,s.id,s.dateISO):undefined,persistante=!!cfg?.suiviEcheance?.persistante&&s.dateISO>=cfg.suiviEcheance.debutISO&&s.dateISO<reference&&reste>0;
 const date=persistante?reference:decision?.type==='reportee'?decision.nouvelleDateISO!:s.dateISO;
 const statut:EcheanceResultat['statut']=decision?.type==='annulee'?'annulee':decision?.type==='soldee'?'soldee':decision?.type==='reportee'?'reportee':reste===0?'reglee':date<reference?'impayee':paiement>0?'partielle':date>reference?'a_venir':'ouverte';
 return {...(attente?{dateInactive:true}:{}),...(persistante?{persistante:true}:{}),cle:cleEcheance(s),source:s,dateISO:date,dateInitialeISO:s.dateISO,libelle,prevu:arrondi(prevu),paye:paiement,reste,economie:decision?.economieConfirmee||0,statut,imprevuOrigine,verification:verification||(date<reference&&paiement===0&&!decision?'a_verifier':undefined)};
}
/** Une occurrence, un reste dû. Les avances et validations ne sont jamais additionnées deux fois. */
export function enumererEcheances(root:DonneesEcheances,debutISO:string,finISO:string,reference=jourISO()):EcheanceResultat[] {
 if(!dateValide(debutISO)||!dateValide(finISO)||finISO<debutISO)return [];
 const prepare=preparerProjectionProgrammes({charges:root.charges,engagements:engagementsDates(root),besoins:root.besoins,entrees:[],soldeInitial:0},root.programmes);
 const result:EcheanceResultat[]=[];const fin=dateLocale(finISO);let count=0;const references=referencesPlan(root),presentes=new Set<string>();
 const push=(type:ReferenceEcheance['type'],id:string,date:string,libelle:string,prevu:number,imprevu=false)=>{const source={type,id,dateISO:date},cle=cleEcheance(source);prevu=montantRevise(root,source)??references.get(cle)?.plafond??prevu;if(prevu>0&&!presentes.has(cle)){presentes.add(cle);result.push(etatEcheance(root,source,libelle,prevu,reference,imprevu));}};
 for(let d=dateLocale(debutISO);d<=fin&&count<MAX_JOURS_PROJECTION;d.setDate(d.getDate()+1),count++){
  const iso=jourISO(d);
  for(const actuelle of prepare.charges){const c=configurationChargePourDate(root,actuelle.id,iso,actuelle)||actuelle;if(c.budget)continue;if(c.echelonne){const montant=(c.echeances||[]).filter(e=>e.date.slice(0,10)===iso).reduce((n,e)=>n+(e.montantInitial??e.montant),0);push('charge',c.id,iso,c.libelle,montant,!!c.imprevuOrigine);}else if(chargeEstApplicableLeJour(c,d))push('charge',c.id,iso,c.libelle,getMontantChargePourDate({...c,avances:[]},d),!!c.imprevuOrigine);}
  for(const e of prepare.engagements){if(e.echelonne){const montant=(e.echeances||[]).filter(x=>x.date.slice(0,10)===iso).reduce((n,x)=>n+(x.montantInitial??x.montant),0);push('engagement',e.id,iso,e.libelle,montant);}else if(e.datePrevueRemb?.slice(0,10)===iso)push('engagement',e.id,iso,e.libelle,e.montantInitial??e.montant,!!e.imprevuOrigine);}
  for(const b of prepare.besoins)if(b.datePrevue?.slice(0,10)===iso)push('besoin',b.id,iso,b.libelle,b.montantInitial??b.montant,!!b.imprevuOrigine);
 }
 // Une règle future ne peut faire disparaître une occurrence partiellement payée.
 for(const r of references.values())if(r.source.dateISO>=debutISO&&r.source.dateISO<=finISO)push(r.source.type,r.source.id,r.source.dateISO,r.libelle,r.plafond);
 for(const t of root.suiviFinancier.traitementsEcheances||[])if(t.action==='attente'&&t.source.dateISO>=debutISO&&t.source.dateISO<=finISO)push(t.source.type,t.source.id,t.source.dateISO,t.libelle,t.montantInitial);
 result.push(...echeancesBudgets(root,debutISO,finISO,reference));return result.sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.libelle.localeCompare(b.libelle));
}
/** Reste dû d’une échéance. Une enveloppe n’est pas une dette : elle reste toujours utilisable. */
export function resteSource(root:DonneesEcheances,s:ReferenceEcheance,reference=jourISO()):number{
 if(s.type==='charge'&&configurationChargePourDate(root,s.id,s.dateISO)?.budget)return Infinity;
 return etatEcheance(root,s,'',montantInitialSource(root,s),reference).reste;
}
