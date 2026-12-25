import type {Charge,JournalEntry} from '../store/useAppStore';
import {chargeEstApplicableLeJour,getMontantChargePourDate} from './charges';
import {configurationChargePourDate} from './versionsCharges';
import {verifierParametrageBudget} from './budgetsFinanciers';
import type {DonneesEcheances} from './echeances';
import {arrondi,dateLocale,dateValide,jourISO,programmePourSource} from '../programmes/finance';

export interface DemandeBudget {chargeId:string;debutISO:string;finISO:string;montant:number;suivi:'libre'|'rigoureux'}
const suivant=(iso:string,n=1)=>{const d=dateLocale(iso);d.setDate(d.getDate()+n);return jourISO(d);};

/** Ce que la dépense coûterait sans budget sur la période. */
export function habituelSurPeriode(c:Charge,debutISO:string,finISO:string){
 let total=0,jours=0;
 for(let d=debutISO;d<=finISO&&jours<400;d=suivant(d),jours++){const date=dateLocale(d);if(chargeEstApplicableLeJour(c,date))total+=getMontantChargePourDate(c,date);}
 return {total:arrondi(total),jours};
}

/** Seules les habitudes simples, sans budget, avance ni changement déjà prévu. */
export function depensesEligiblesBudget(root:DonneesEcheances,referenceISO=jourISO()):Charge[]{
 return root.charges.map(c=>configurationChargePourDate(root,c.id,referenceISO,c)||c).filter(c=>
  !c.budget&&!c.echelonne&&!!c.periode&&!['Ponctuel','N/A'].includes(c.periode)&&c.montant>0
  &&!programmePourSource(root.programmes,'charge',c.id,referenceISO)
  &&!(c.avances||[]).some(a=>a.date>=referenceISO&&a.montant>0)
  &&!(root.journal||[]).some(j=>{const d=(j.periodeDebut||'').slice(0,10);if(j.typeObjet!=='charge'||j.ancienneValeur?.id!==c.id||d<=referenceISO)return false;const v=configurationChargePourDate(root,c.id,d,c);return !!v&&(!!v.budget||v.montant!==c.montant||v.periode!==c.periode);}));
}

/** Deux versions datées : le budget sur la période, puis le retour au réglage habituel. */
export function preparerBudgetTemporaire<T extends DonneesEcheances>(root:T,d:DemandeBudget,referenceISO=jourISO(),now=new Date().toISOString()):T{
 const c=depensesEligiblesBudget(root,referenceISO).find(c=>c.id===d.chargeId);
 if(!c)throw Error('Cette dépense ne peut pas passer en budget pour le moment.');
 if(!dateValide(d.debutISO)||!dateValide(d.finISO)||d.debutISO<referenceISO||d.finISO<d.debutISO)throw Error('Choisissez une période à partir d’aujourd’hui.');
 if(!habituelSurPeriode(c,d.debutISO,d.finISO).total)throw Error('Cette dépense n’est pas prévue sur la période choisie.');
 const budget:Charge={...c,montant:d.montant,type:'Variable',dateEffet:d.debutISO,budget:{version:1,periode:'periode',debutISO:d.debutISO,finISO:d.finISO,suivi:d.suivi==='rigoureux'?'occurrences':'solde',repartition:'automatique',cloture:'validation'}};
 verifierParametrageBudget(root,budget,referenceISO);
 const retour=suivant(d.finISO),apres:Charge={...c,budget:undefined,dateEffet:retour};
 const version=(id:string,ancienne:Charge,nouvelle:Charge,effet:string)=>({id:'budget-temporaire-'+id+'-'+c.id+'-'+now,dateHeure:now,typeObjet:'charge',libelle:c.libelle,ancienneValeur:ancienne,nouvelleValeur:nouvelle,periodeDebut:effet}) as JournalEntry;
 return {...root,charges:root.charges.map(x=>x.id===c.id?apres:x),journal:[...(root.journal||[]),version('debut',c,budget,d.debutISO),version('fin',budget,apres,retour)]};
}

/** Annulation tracée : une version de plus rétablit le réglage habituel dès le début. */
export function annulerBudgetTemporaire<T extends DonneesEcheances>(root:T,chargeId:string,debutISO:string,now=new Date().toISOString()):T{
 const c=root.charges.find(c=>c.id===chargeId);if(!c)throw Error('Dépense introuvable.');
 if((root.validations||[]).some(v=>v.affectationBudget?.chargeId===chargeId&&v.affectationBudget.debutISO===debutISO))throw Error('Un paiement a déjà été rattaché à ce budget : ajustez-le depuis la dépense.');
 const habituel:Charge={...c,budget:undefined,dateEffet:debutISO};
 return {...root,charges:root.charges.map(x=>x.id===chargeId?habituel:x),journal:[...(root.journal||[]),{id:'budget-temporaire-annule-'+chargeId+'-'+now,dateHeure:now,typeObjet:'charge',libelle:c.libelle,ancienneValeur:habituel,nouvelleValeur:habituel,periodeDebut:debutISO} as JournalEntry]};
}
