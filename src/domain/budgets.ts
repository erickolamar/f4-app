import type {Charge} from '../store/useAppStore';
import {chargeEstApplicableLeJour,getMontantChargePourDate,dateInRange} from './charges';
import {arrondi,dateLocale,dateValide,jourISO} from '../programmes/finance';
import {MAX_JOURS_PROJECTION} from './limitesProjection';

/** L'enveloppe ne change pas la fréquence d'utilisation et ne crée aucune dette. */
export interface ConfigurationBudget {
 version:1;
 periode:'semaine'|'mois'|'periode';
 debutISO:string;
 finISO?:string;
 suivi:'solde'|'occurrences';
 repartition:'automatique'|'personnalisee';
 montantOccurrence?:number;
 marge?:number;
 cloture:'validation'|'automatique';
}
/** Enveloppe reliée au registre financier par budgetsFinanciers. */
export type ChargeBudget=Charge&{budget:ConfigurationBudget};
export interface BornesBudget {debutISO:string;finISO:string}
/** Faits explicitement affectés à une enveloppe ; jamais rapprochés par simple libellé. */
export interface PaiementBudget {
 id:string;chargeId:string;debutISO:string;finISO:string;
 dateISO:string;utilisationISO?:string;montant:number;annule?:boolean;
}
export interface ClotureBudget extends BornesBudget {
 version:1;id:string;chargeId:string;dateValidation:string;
 plafond:number;depense:number;economie:number;depassement:number;
 empreinte:string;
}
export interface EtatBudget extends BornesBudget {
 chargeId:string;plafond:number;depense:number;solde:number;reste:number;depassement:number;
 occurrences:{dateISO:string;montant:number;exception:boolean}[];
 alloue:number;marge:number;referenceCumulee:number;
 previsionFin?:number;economiePrevisionnelle?:number;
 alerte:'depasse'|'rythme'|'aucune';sansDates:boolean;
 termine:boolean;clotureARevoir:boolean;economieConfirmee:number;
 empreinte:string;
}
function exige(ok:unknown,message:string):asserts ok {if(!ok)throw Error(message);}
const cents=(n:number)=>Math.round(n*100);
const jours=(a:string,b:string)=>Math.round((dateLocale(b).getTime()-dateLocale(a).getTime())/86400000);
function decaler(iso:string,n:number){const d=dateLocale(iso);d.setDate(d.getDate()+n);return jourISO(d);}

export function verifierBudget(c:ChargeBudget):ConfigurationBudget {
 const b=c.budget;
 exige(b?.version===1,'Configuration de budget invalide.');
 exige(['semaine','mois','periode'].includes(b.periode)&&dateValide(b.debutISO),'Période de budget invalide.');
 exige(['solde','occurrences'].includes(b.suivi)&&['automatique','personnalisee'].includes(b.repartition)&&['validation','automatique'].includes(b.cloture),'Choix de suivi du budget invalide.');
 exige(!c.echelonne,'Une dette fractionnée ne devient pas une enveloppe de consommation.');
 exige(Number.isFinite(c.montant)&&c.montant>0&&c.montant<=1e12&&arrondi(c.montant)===c.montant,'Montant de période positif requis, avec deux décimales au maximum.');
 exige(Number.isFinite(b.marge??0)&&(b.marge??0)>=0&&(b.marge??0)<=c.montant,'La marge doit rester dans le montant de la période.');
 exige(!b.finISO||dateValide(b.finISO)&&b.finISO>=b.debutISO,'Fin de budget invalide.');
 exige(b.periode!=='periode'||!!b.finISO&&jours(b.debutISO,b.finISO)<MAX_JOURS_PROJECTION,'Définissez une période de budget de 731 jours au maximum.');
 exige(b.repartition!=='personnalisee'||Number.isFinite(b.montantOccurrence)&&b.montantOccurrence!>=0,'Montant par utilisation invalide.');
 return b;
}

/** Semaine ancrée sur le début choisi ; mois civil, sans prorata inventé. */
export function bornesBudget(c:ChargeBudget,referenceISO:string):BornesBudget|undefined {
 const b=verifierBudget(c);
 exige(dateValide(referenceISO),'Date de suivi du budget invalide.');
 if(referenceISO<b.debutISO||b.finISO&&referenceISO>b.finISO)return;
 let debutISO=b.debutISO,finISO:string;
 if(b.periode==='semaine'){debutISO=decaler(b.debutISO,Math.floor(jours(b.debutISO,referenceISO)/7)*7);finISO=decaler(debutISO,6);}
 else if(b.periode==='mois'){const d=dateLocale(referenceISO);debutISO=referenceISO.slice(0,8)+'01';d.setMonth(d.getMonth()+1,0);finISO=jourISO(d);if(debutISO<b.debutISO)debutISO=b.debutISO;}
 else finISO=b.finISO!;
 if(b.finISO&&finISO>b.finISO)finISO=b.finISO;
 return {debutISO,finISO};
}

function paiementsPeriode(c:ChargeBudget,p:BornesBudget,paiements:PaiementBudget[],referenceISO:string){
 const actifs=paiements.filter(x=>!x.annule&&x.chargeId===c.id&&x.debutISO===p.debutISO&&x.finISO===p.finISO);
 exige(new Set(actifs.map(x=>x.id)).size===actifs.length,'Un paiement est affecté deux fois au même budget.');
 for(const x of actifs)exige(x.id&&dateValide(x.dateISO)&&Number.isFinite(x.montant)&&x.montant>0,'Paiement de budget invalide.');
 // La lecture d'une date passée ne devine pas les paiements futurs.
 return actifs.filter(x=>x.dateISO<=referenceISO).slice().sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.id.localeCompare(b.id));
}

/** Plan de rythme uniquement : aucun débit, engagement ou gain d'ISF n'est créé ici. */
export function etatBudget(c:ChargeBudget,referenceISO:string,paiements:PaiementBudget[]=[],cloture?:ClotureBudget):EtatBudget|undefined {
 const p=bornesBudget(c,referenceISO);if(!p)return;
 return etatBudgetPeriode(c,p,referenceISO,paiements,cloture);
}
export function etatBudgetPeriode(c:ChargeBudget,p:BornesBudget,referenceISO:string,paiements:PaiementBudget[]=[],cloture?:ClotureBudget):EtatBudget {
 p={debutISO:p.debutISO,finISO:p.finISO};
 const b=verifierBudget(c),attendu=bornesBudget(c,p.debutISO);
 exige(attendu&&attendu.debutISO===p.debutISO&&attendu.finISO===p.finISO,'Cette enveloppe ne correspond pas à la période déclarée.');
 exige(dateValide(referenceISO)&&referenceISO>=p.debutISO,'Date de suivi invalide.');
 const dates:{dateISO:string;montant?:number;exception:boolean}[]=[],plafond=cents(c.montant),marge=cents(b.marge||0);
 const {budget:_budget,...configuration}=c;
 const simple:Charge={...configuration,avances:[]};
 for(let d=dateLocale(p.debutISO);jourISO(d)<=p.finISO;d.setDate(d.getDate()+1)){
  if(!chargeEstApplicableLeJour(simple,d))continue;
  const exception=!!simple.periodesException?.some(e=>dateInRange(d,e.dateDebut,e.dateFin,e.recurrentAnnuel));
  const fixe=exception||!!simple.tranchesHebdo?.length||b.repartition==='personnalisee';
  const montant=fixe?cents(getMontantChargePourDate({...simple,montant:b.montantOccurrence??simple.montant},d)):undefined;
  exige(montant===undefined||Number.isSafeInteger(montant)&&montant>=0,'Montant du calendrier de budget invalide.');
  dates.push({dateISO:jourISO(d),montant,exception});
 }
 const fixes=dates.reduce((n,x)=>n+(x.montant??0),0),libres=dates.filter(x=>x.montant===undefined);
 exige(fixes+marge<=plafond,'Les montants par utilisation et la marge dépassent l’enveloppe. Réduisez-les ou révisez le budget.');
 const repartissable=plafond-marge-fixes;
 // Répartition en centimes : l'arrondi ne crée ni ne perd d'argent.
 libres.forEach((x,i)=>{x.montant=Math.floor(repartissable/libres.length)+(i<repartissable%libres.length?1:0);});
 const occurrences=dates.map(x=>({...x,montant:(x.montant??0)/100})),alloue=arrondi(occurrences.reduce((n,x)=>n+x.montant,0));
 const faits=paiementsPeriode(c,p,paiements,referenceISO),depense=arrondi(faits.reduce((n,x)=>n+x.montant,0));
 const referenceCumulee=arrondi(occurrences.filter(x=>x.dateISO<=referenceISO).reduce((n,x)=>n+x.montant,0));
 const referenceTerminee=arrondi(occurrences.filter(x=>x.dateISO<referenceISO).reduce((n,x)=>n+x.montant,0));
 const depenseObservee=arrondi(faits.filter(x=>x.dateISO<referenceISO).reduce((n,x)=>n+x.montant,0));
 const restantPlanifie=arrondi(Math.max(0,alloue-referenceTerminee));
 const previsionFin=referenceTerminee>0?arrondi(Math.max(depense,depenseObservee+restantPlanifie*depenseObservee/referenceTerminee)):undefined;
 const empreinte=JSON.stringify([c.id,p,c.montant,faits.map(x=>[x.id,x.dateISO,x.montant])]);
 const termine=referenceISO>p.finISO,clotureARevoir=!!cloture&&(cloture.version!==1||!cloture.id||!dateValide(cloture.dateValidation)||cloture.dateValidation<=p.finISO||cloture.dateValidation>referenceISO||cloture.chargeId!==c.id||cloture.debutISO!==p.debutISO||cloture.finISO!==p.finISO||cloture.empreinte!==empreinte||cloture.plafond!==c.montant||cloture.depense!==depense||cloture.economie!==arrondi(Math.max(0,c.montant-depense))||cloture.depassement!==arrondi(Math.max(0,depense-c.montant)));
 return {...p,chargeId:c.id,plafond:c.montant,depense,solde:arrondi(c.montant-depense),reste:arrondi(Math.max(0,c.montant-depense)),depassement:arrondi(Math.max(0,depense-c.montant)),occurrences,alloue,marge:arrondi(c.montant-alloue),referenceCumulee,previsionFin,economiePrevisionnelle:previsionFin===undefined?undefined:arrondi(Math.max(0,c.montant-previsionFin)),alerte:depense>c.montant?'depasse':previsionFin!==undefined&&previsionFin>c.montant||referenceCumulee>0&&depense>referenceCumulee?'rythme':'aucune',sansDates:!dates.length,termine,clotureARevoir,economieConfirmee:termine&&cloture&&!clotureARevoir?cloture.economie:0,empreinte};
}

/** Snapshot explicite de clôture. Une correction tardive exige une nouvelle validation. */
export function preparerClotureBudget(c:ChargeBudget,p:BornesBudget,paiements:PaiementBudget[],dateValidation:string,id:string):ClotureBudget {
 p={debutISO:p.debutISO,finISO:p.finISO};
 exige(id&&dateValide(dateValidation)&&dateValidation>p.finISO,'Le budget ne se clôture qu’après la fin de sa période.');
 const e=etatBudgetPeriode(c,p,dateValidation,paiements);
 return {version:1,id,chargeId:c.id,...p,dateValidation,plafond:e.plafond,depense:e.depense,economie:arrondi(Math.max(0,e.solde)),depassement:e.depassement,empreinte:e.empreinte};
}
