import type {Charge} from '../store/useAppStore';
import type {DonneesEcheances,EcheanceResultat} from './echeances';
import {configurationChargePourDate} from './versionsCharges';
import {bornesBudget,etatBudgetPeriode,type ChargeBudget,type ClotureBudget,type EtatBudget,type PaiementBudget} from './budgets';
import {arrondi,dateLocale,dateValide,jourISO,validationsConsommation,programmePourSource} from '../programmes/finance';
import {MAX_JOURS_PROJECTION} from './limitesProjection';
import type {FluxExplication} from './exploration';
import type {CommandeFinanciere} from './resultatsTypes';

export interface ClotureFinanciereBudget extends ClotureBudget {configuration:ChargeBudget;mode:'automatique'|'validation'}
export interface PeriodeBudgetFinanciere {configuration:ChargeBudget;etat:EtatBudget;cloture?:ClotureFinanciereBudget}
export interface ReferenceBudget {chargeId:string;debutISO:string;finISO:string;reserve:boolean}
function exige(ok:unknown,message:string):asserts ok {if(!ok)throw Error(message);}
const cle=(id:string,debut:string,fin:string)=>id+'|'+debut+'|'+fin;
export function paiementsBudgets(root:DonneesEcheances):PaiementBudget[]{
 const vs=validationsConsommation(root.validations,root.programmes).filter(v=>!v.programmeId&&v.montantReel>0);
 return [...vs.filter(v=>v.affectationBudget).map(v=>({id:v.id,...v.affectationBudget!,dateISO:v.date,utilisationISO:v.occurrenceISO,montant:v.montantReel})),...vs.flatMap(v=>(v.liaisonsBudget||[]).map((l,i)=>({id:v.id+'-lien-'+i,...l,dateISO:v.date})))];
}
export function chargePossedeBudget(root:DonneesEcheances,id:string){return !!root.charges.find(c=>c.id===id)?.budget||(root.journal||[]).some(j=>j.typeObjet==='charge'&&j.ancienneValeur?.id===id&&(j.ancienneValeur.budget||j.nouvelleValeur?.budget));}

/** Une conversion conserve les avances et les calendriers des enveloppes déjà ouvertes. */
export function verifierParametrageBudget(root:DonneesEcheances,c:Charge,referenceISO=jourISO()){
 if(!c.budget)return;
 const effet=c.dateEffet||referenceISO,ancienne=configurationChargePourDate(root,c.id,effet),p=bornesBudget(c as ChargeBudget,effet<c.budget.debutISO?c.budget.debutISO:effet);
 exige(p,'Cette enveloppe est terminée. Renouvelez sa période dans les options du budget.');
 etatBudgetPeriode(c as ChargeBudget,p,effet<p.debutISO?p.debutISO:effet,paiementsBudgets(root));
 if(!ancienne?.budget){
  const avances=(ancienne?.avances||[]).some(a=>a.date>=c.budget!.debutISO&&a.montant>0);
  const affectations=validationsConsommation(root.validations,root.programmes).some(v=>!v.affectationBudget&&[...(v.affectations||[]),...(v.qualificationCourante?.affectations||v.qualificationInitiale?.affectations||[])].some(a=>a.source.type==='charge'&&a.source.id===c.id&&a.source.dateISO>=c.budget!.debutISO&&a.montant>0));
  exige(!avances&&!affectations,'Cette dépense a déjà des avances. Faites commencer le budget après les dates déjà couvertes.');
 }
 if(ancienne?.budget){
  const ancien=bornesBudget(ancienne as ChargeBudget,effet);
  if(ancien){
   const utilisee=paiementsBudgets(root).some(f=>f.chargeId===c.id&&f.debutISO===ancien.debutISO&&f.finISO===ancien.finISO);
   exige(ancien.debutISO===p.debutISO&&ancien.finISO===p.finISO||effet===ancien.debutISO&&effet===p.debutISO&&!utilisee,'Conservez le calendrier de l’enveloppe en cours. Le nouveau calendrier peut commencer à la période suivante.');
   const signature=(x:Charge)=>JSON.stringify([x.montant,x.budget,x.periode,x.jourDuMois,x.regleMensuelle,x.dateDebut,x.dateSpecifique,x.tranchesHebdo,x.saison,x.periodesException,x.periodesExclusion,x.joursMois,x.dateFin]);
   if(effet>referenceISO&&effet!==ancien.debutISO&&signature(ancienne)!==signature(c)){
    const d=dateLocale(ancien.finISO);d.setDate(d.getDate()+1);
    throw Error('Pour une révision future, choisissez le '+jourISO(d)+' : la prochaine enveloppe. Pour ajuster celle en cours, choisissez aujourd’hui.');
   }
  }
 }
}

/** Alerte sur l'enveloppe entière, sans confondre rythme quotidien et dépassement. */
export function alertesDepassementBudgets(avant:DonneesEcheances,apres:DonneesEcheances,referenceISO=jourISO()){
 const anciens=paiementsBudgets(avant),faits=paiementsBudgets(apres),periodes=new Map<string,PaiementBudget>();
 for(const p of faits)if(p.dateISO<=referenceISO)periodes.set(cle(p.chargeId,p.debutISO,p.finISO),p);
 return [...periodes.values()].flatMap(p=>{
  const cfg=configurationChargePourDate(apres,p.chargeId,referenceISO<p.debutISO?p.debutISO:referenceISO>p.finISO?p.finISO:referenceISO);if(!cfg?.budget)return [];
  const meme=(f:PaiementBudget)=>f.chargeId===p.chargeId&&f.debutISO===p.debutISO&&f.finISO===p.finISO&&f.dateISO<=referenceISO;
  const depense=arrondi(faits.filter(meme).reduce((n,f)=>n+f.montant,0)),precedente=arrondi(anciens.filter(meme).reduce((n,f)=>n+f.montant,0));
  const depassement=arrondi(Math.max(0,depense-cfg.montant));
  return depassement>Math.max(0,precedente-cfg.montant)?[{chargeId:cfg.id,libelle:cfg.libelle,depense,plafond:cfg.montant,depassement}]:[];
 });
}

/** Les dates passées ne créent pas d'impayé de consommation. Les périodes viennent du paramétrage. */
export function periodesBudgets(root:DonneesEcheances,debutISO:string,finISO:string,referenceISO:string):PeriodeBudgetFinanciere[]{
 if(!dateValide(debutISO)||!dateValide(finISO)||finISO<debutISO)return [];
 const jobs=new Map<string,{configuration:ChargeBudget;p:{debutISO:string;finISO:string};signature:string}>();
 const postes=root.charges.filter(c=>chargePossedeBudget(root,c.id));if(!postes.length)return [];
 for(let d=dateLocale(debutISO),n=0;jourISO(d)<=finISO&&n<MAX_JOURS_PROJECTION;n++,d.setDate(d.getDate()+1)){
  const iso=jourISO(d);
  for(const actuelle of postes){const cfg=configurationChargePourDate(root,actuelle.id,iso);if(!cfg?.budget)continue;
   exige(!programmePourSource(root.programmes,'charge',cfg.id,iso),'Cette dépense finance déjà une Mini F4 : gérez son enveloppe depuis ce projet.');
   const configuration=cfg as ChargeBudget,p=bornesBudget(configuration,iso);if(!p)continue;
   const k=cle(cfg.id,p.debutISO,p.finISO),ancien=jobs.get(k);
   exige(![...jobs.entries()].some(([autre,j])=>autre!==k&&j.configuration.id===cfg.id&&j.p.debutISO<=p.finISO&&j.p.finISO>=p.debutISO),'Le nouveau calendrier de budget chevauche une enveloppe existante. Commencez-le après la fin de cette période.');
   const signature=JSON.stringify([cfg.montant,cfg.budget,cfg.periode,cfg.jourDuMois,cfg.regleMensuelle,cfg.dateDebut,cfg.dateSpecifique,cfg.tranchesHebdo,cfg.saison,cfg.periodesException,cfg.periodesExclusion,cfg.joursMois,cfg.dateFin]);
   // Un changement effectif aujourd'hui s'applique au reste du budget, sans réécrire les paiements.
   // Le paramétrage dirige une révision future vers le début de la prochaine enveloppe.
   exige(!ancien||iso<=referenceISO||ancien.signature===signature,'Une révision future au milieu d’une enveloppe nécessite de vérifier son découpage avant diagnostic.');
   if(!ancien||iso<=referenceISO)jobs.set(k,{configuration,p,signature});
  }
 }
 const faits=paiementsBudgets(root).filter(p=>p.dateISO<=referenceISO),clotures=root.suiviFinancier.cloturesBudget||[];
 return [...jobs.values()].map(j=>{const cloture=clotures.filter(c=>c.chargeId===j.configuration.id&&c.debutISO===j.p.debutISO&&c.finISO===j.p.finISO&&c.dateValidation<=referenceISO).slice(-1)[0];return {configuration:j.configuration,cloture,etat:etatBudgetPeriode(j.configuration,j.p,referenceISO<j.p.debutISO?j.p.debutISO:referenceISO,faits,cloture)};});
}

/** Commandes déterministes à appliquer à l'ouverture d'un nouveau jour, jamais pendant un calcul. */
export function cloturesBudgetsAutomatiques(root:DonneesEcheances,referenceISO=jourISO(),now=new Date().toISOString()):Extract<CommandeFinanciere,{type:'cloturer_budget'}>[] {
 exige(dateValide(referenceISO),'Date de clôture invalide.');
 const commandes:Extract<CommandeFinanciere,{type:'cloturer_budget'}>[]=[],hier=dateLocale(referenceISO);hier.setDate(hier.getDate()-1);
 const fermes=new Set((root.suiviFinancier.cloturesBudget||[]).map(c=>cle(c.chargeId,c.debutISO,c.finISO)));
 for(const charge of root.charges){if(!chargePossedeBudget(root,charge.id))continue;
  const candidats=new Set([jourISO(hier)]);
  for(const cfg of [charge,...(root.journal||[]).filter(j=>j.typeObjet==='charge'&&j.ancienneValeur?.id===charge.id).map(j=>j.ancienneValeur as Charge)])if(cfg.budget?.finISO&&cfg.budget.finISO<referenceISO)candidats.add(cfg.budget.finISO);
  for(const j of root.journal||[])if(j.typeObjet==='charge'&&j.ancienneValeur?.id===charge.id&&j.ancienneValeur.budget){const effet=(j.periodeDebut||j.dateHeure).slice(0,10);if(dateValide(effet)&&effet<=referenceISO){const d=dateLocale(effet);d.setDate(d.getDate()-1);candidats.add(jourISO(d));}}
  for(const candidat of candidats){let date=candidat;
  for(let n=0;n<2048;n++){
   const cfg=configurationChargePourDate(root,charge.id,date);if(!cfg?.budget)break;
   if(cfg.budget.finISO&&cfg.budget.finISO<date){date=cfg.budget.finISO;continue;}
   const p=bornesBudget(cfg as ChargeBudget,date);if(!p)break;
   const k=cle(cfg.id,p.debutISO,p.finISO);
   if(p.finISO<referenceISO&&!fermes.has(k)&&cfg.budget.cloture==='automatique'){commandes.push({id:'cloture-budget-auto|'+k,now,type:'cloturer_budget',chargeId:cfg.id,...p,mode:'automatique'});fermes.add(k);}
   const precedente=dateLocale(p.debutISO);precedente.setDate(precedente.getDate()-1);date=jourISO(precedente);
  }}
 }
 return commandes.sort((a,b)=>a.debutISO.localeCompare(b.debutISO));
}

function repartir(montant:number,poids:{dateISO:string;montant:number}[]){
 const total=poids.reduce((n,p)=>n+p.montant,0),centimes=Math.round(montant*100);let distribue=0;
 return poids.map((p,i)=>{const n=i===poids.length-1?centimes-distribue:Math.floor(centimes*(total>0?p.montant/total:1/poids.length));distribue+=n;return{dateISO:p.dateISO,montant:n/100};});
}
/** Une réserve de budget est une capacité protégée, pas un paiement supposé. */
export function echeancesBudgets(root:DonneesEcheances,debutISO:string,finISO:string,referenceISO:string):EcheanceResultat[]{
 const periodes=periodesBudgets(root,debutISO,finISO,referenceISO),faits=paiementsBudgets(root).filter(p=>p.dateISO<=referenceISO),result:EcheanceResultat[]=[];
 for(const {configuration:c,etat:e,cloture}of periodes){
  const commun={chargeId:c.id,debutISO:e.debutISO,finISO:e.finISO};
  const ajouts=new Map<string,{dateISO:string;libelle:string;paye:number;reste:number;reserve:boolean}>();
  const ajouter=(dateISO:string,montant:number,reserve=false,paye=false)=>{if(montant<=0)return;const k=dateISO+'|'+reserve,a=ajouts.get(k)||{dateISO,libelle:c.libelle+(reserve?' · réserve du budget':''),paye:0,reste:0,reserve};if(paye)a.paye=arrondi(a.paye+montant);else a.reste=arrondi(a.reste+montant);ajouts.set(k,a);};
  for(const p of faits.filter(p=>p.chargeId===c.id&&p.debutISO===e.debutISO&&p.finISO===e.finISO))ajouter(p.dateISO,p.montant,false,true);
  if(e.reste>0&&(!e.termine||!cloture||e.clotureARevoir)){
   const futures=e.occurrences.filter(o=>o.dateISO>=referenceISO),debut=e.debutISO>referenceISO?e.debutISO:referenceISO;
   if(c.budget.repartition==='automatique'&&!c.tranchesHebdo?.length){
    const reserve=Math.min(e.reste,c.budget.marge||0),utilisable=arrondi(e.reste-reserve);
    if(futures.length)for(const o of repartir(utilisable,futures))ajouter(o.dateISO,o.montant);
    else ajouter(debut,utilisable,true);
    ajouter(debut,reserve,true);
   }else{
    const cible=futures.reduce((n,o)=>n+o.montant,0),alloue=Math.min(e.reste,cible);
    for(const o of repartir(alloue,futures))ajouter(o.dateISO,o.montant);
    ajouter(debut,arrondi(e.reste-alloue),true);
   }
  }
  for(const a of ajouts.values()){if(a.dateISO<debutISO||a.dateISO>finISO)continue;const source={type:'charge' as const,id:c.id,dateISO:a.dateISO};result.push({cle:'budget|'+cle(c.id,e.debutISO,e.finISO)+'|'+a.dateISO+'|'+a.reserve,source,dateISO:a.dateISO,dateInitialeISO:a.dateISO,libelle:a.libelle,prevu:arrondi(a.paye+a.reste),paye:a.paye,reste:a.reste,economie:0,statut:a.reste>0?'a_venir':'reglee',imprevuOrigine:false,budget:{...commun,reserve:a.reserve}});}
 }
 return result;
}

/** Économies seulement après une clôture valide, jamais à la simple disparition d'une date. */
export function economiesBudgets(root:DonneesEcheances,debutISO:string,finISO:string){
 const dernieres=new Map<string,ClotureFinanciereBudget>();
 for(const c of root.suiviFinancier.cloturesBudget||[])dernieres.set(cle(c.chargeId,c.debutISO,c.finISO),c);
 const faits=paiementsBudgets(root);
 return [...dernieres.values()].filter(c=>c.dateValidation>=debutISO&&c.dateValidation<=finISO).flatMap(c=>{
  const reference=faits.filter(p=>p.chargeId===c.chargeId&&p.debutISO===c.debutISO&&p.finISO===c.finISO).reduce((date,p)=>p.dateISO>date?p.dateISO:date,c.dateValidation);
  const e=etatBudgetPeriode(c.configuration,c,reference,faits,c);
  return !e.clotureARevoir&&e.economieConfirmee>0?[{id:c.id,dateISO:c.dateValidation,montant:e.economieConfirmee,motif:'Budget clôturé · '+c.configuration.libelle,source:{type:'charge' as const,id:c.chargeId,dateISO:c.debutISO}}]:[];
 });
}

/** Coût du plan : les paiements prévus ne font pas varier cette base. */
export function fluxBaseBudgets(root:DonneesEcheances,debutISO:string,finISO:string,referenceISO:string):FluxExplication[]{
 return periodesBudgets(root,debutISO,finISO,referenceISO).flatMap(({configuration:c,etat:e})=>{
  const poids=[...e.occurrences.map(o=>({...o,reserve:false})),...(e.marge>0?[{dateISO:e.debutISO,montant:e.marge,reserve:true}]:[])];
  const cout=arrondi(Math.max(e.depense,e.plafond-e.economieConfirmee)),repartis=repartir(cout,poids);
  return repartis.flatMap((o,i)=>o.dateISO>=debutISO&&o.dateISO<=finISO&&o.montant>0?[{cle:'isf-budget|'+cle(c.id,e.debutISO,e.finISO)+'|'+o.dateISO+'|'+i,dateISO:o.dateISO,libelle:c.libelle+(poids[i].reserve?' · marge du budget':''),montant:o.montant,sens:'sortie' as const,compartiment:'depenses' as const,rubrique:'charge' as const,categorie:c.categorie||'Budgets',source:{type:'charge' as const,id:c.id,dateISO:o.dateISO},budget:{chargeId:c.id,debutISO:e.debutISO,finISO:e.finISO,reserve:poids[i].reserve},explication:e.depassement>0?'Enveloppe '+e.plafond+' FCFA, consommation réelle '+e.depense+' FCFA. Le dépassement est déjà inclus dans ce montant ; il ne sera pas ajouté une seconde fois.':e.economieConfirmee>0?'Coût du budget après économie confirmée à la clôture. Les paiements réels restent dans leur historique.':'Part de l’enveloppe de la période : son exécution prévue ne change pas l’ISF. La marge reste distincte des dépenses réelles.'}]:[]);
 });
}
