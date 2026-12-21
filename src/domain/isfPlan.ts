import type {AppStore} from '../store/useAppStore';
import type {Diagnostic} from './diagnostic';
import type {EcheanceResultat} from './echeances';
import {calculerEcartsPeriode} from './ecarts';
import {fluxExplication,type FluxExplication} from './exploration';
import {arrondi} from '../programmes/finance';
import {fluxBaseBudgets} from './budgetsFinanciers';

/** Base explicable de l'indice du plan, distincte des seuls flux de trésorerie restants. */
export interface BaseISF {version:1;debutISO:string;finISO:string;entrees:number;depenses:number;epargne:number;placements:number;flux:FluxExplication[]}
export function indicePlan(b:Pick<BaseISF,'entrees'|'depenses'|'epargne'|'placements'>){const sorties=b.depenses+b.epargne+b.placements;return b.entrees>0?Math.max(-100,Math.min(100,100*(b.entrees-sorties)/b.entrees)):sorties>0?-100:0;}
export function baseISFPersonnel(root:AppStore,diagnostic:Diagnostic,echeances:EcheanceResultat[],debutISO:string,finISO:string,referenceBudgetISO=diagnostic.serie[0]?.iso||debutISO):BaseISF{
 const referenceISO=diagnostic.serie[0]?.iso||debutISO;
 const flux=fluxExplication(root,{referenceISO,diagnostic,plan:{echeances}}).filter(f=>!f.budget&&!(root.contexteMini&&f.rubrique==='programme'&&f.compartiment==='placements')); // La ressource Mini est déjà nette des restitutions prévues.
 flux.push(...fluxBaseBudgets(root,debutISO,finISO,referenceBudgetISO));
 const ajouter=(f:Omit<FluxExplication,'cle'>,id:string)=>{if(f.montant>0)flux.push({...f,cle:'isf-'+id});};
 if(!root.contexteMini)for(const j of root.journal){
  if(j.nouvelleValeur?.type!=='connect'||!j.differenceEstimee)continue;
  const dateISO=j.nouvelleValeur.dateISO;
  if(dateISO<debutISO||dateISO>finISO)continue;
  const sortie=j.differenceEstimee<0;
  ajouter({dateISO,libelle:j.libelle,montant:Math.abs(j.differenceEstimee),sens:sortie?'sortie':'entree',compartiment:sortie?'placements':'entrees',rubrique:'programme',categorie:'F4 Connect',explication:'Transfert confirmé. Les dépenses internes à l’espace restent séparées.'},j.id);
 }
 for(const e of echeances){if(e.budget)continue;if(e.dateInitialeISO<debutISO||e.dateInitialeISO>finISO)continue;const montant=Math.min(e.prevu,e.paye),poste=(e.source.type==='charge'?root.charges:e.source.type==='engagement'?root.engagements:root.besoins).find(p=>p.id===e.source.id) as {categorie?:string}|undefined;ajouter({dateISO:e.dateInitialeISO,libelle:e.libelle,montant,sens:'sortie',compartiment:'depenses',rubrique:e.source.type,categorie:poste?.categorie||(e.source.type==='charge'?'Charges':e.source.type==='besoin'?'Besoins':'Engagements'),source:e.source,cleEcheance:e.cle,explication:'Part déjà réglée de cette échéance : elle reste dans le coût du plan.'},e.cle);}
 const ecarts=calculerEcartsPeriode(root,debutISO,finISO);
 // Le personnel compte le financement d'un projet, pas une seconde fois son utilisation interne.
 for(const o of ecarts.observations.filter(o=>(!!root.contexteMini||!o.programmeId)&&!root.validations.some(v=>v.id===o.validationId&&v.affectationBudget)))ajouter({dateISO:o.dateISO,libelle:o.libelle,montant:arrondi(o.horsPlan+o.depassement),sens:'sortie',compartiment:'depenses',rubrique:'charge',categorie:'Imprévus constatés',source:o.source,explication:'Dépense constatée hors plan ou au-delà du montant prévu. Les corrections annulées sont exclues.'},'ecart-'+o.id);
 for(const e of root.suiviFinancier.encaissements.filter(e=>!e.annulePar&&!e.annulationDe)){
  const dateISO=e.entreeId?e.occurrenceISO||e.dateISO:e.dateISO;if(dateISO<debutISO||dateISO>finISO)continue;
  // Une somme effectivement reçue est certaine, même si sa prévision était incertaine.
  const entree=root.entrees.find(x=>x.id===e.entreeId);
  ajouter({dateISO,libelle:e.libelle,montant:e.montant,sens:'entree',compartiment:'entrees',rubrique:'entree',categorie:e.entreeId?(entree?.categorie||'Entrées'):'Entrées inattendues',source:e.entreeId?{type:'entree',id:e.entreeId,dateISO}:undefined,explication:e.entreeId?'Part déjà reçue de cette entrée. Elle remplace sa prévision sans modifier la ressource totale.':'Entrée supplémentaire réellement reçue.'},'reception-'+e.id);
 }
 for(const t of root.epargne.transferts){const a=t.affectation;if(t.sens!=='vers_epargne'||!a||a.dateISO<debutISO||a.dateISO>finISO)continue;ajouter({dateISO:a.dateISO,libelle:(a.nature==='investissement'?root.investissements:root.epargnesRegulieres).find(r=>r.id===a.regleId)?.libelle||'Épargne programmée',montant:a.montant,sens:'sortie',compartiment:'epargne',rubrique:a.nature==='investissement'?'investissement':'epargne',categorie:a.nature==='investissement'?'Placements':'Épargne',source:{type:a.nature==='investissement'?'investissement':'epargne',id:a.regleId,dateISO:a.dateISO},explication:'Contribution prévue déjà versée : elle reste dans le plan, sans seconde déduction du solde.'},'epargne-'+t.id);}
 for(const j of root.journal){const v=j.nouvelleValeur;if(j.typeObjet!=='investissement'||!j.id.startsWith('retour-')||!Number.isFinite(v?.montantRecu)||v.montantRecu<=0)continue;const dateISO=v.retourDate?.slice(0,10)||v.dateISO;if(dateISO<debutISO||dateISO>finISO)continue;const source={type:'investissement' as const,id:v.id,dateISO};ajouter({dateISO,libelle:'Retour '+v.libelle,montant:v.montantRecu,sens:'entree',compartiment:'entrees',rubrique:'investissement',categorie:'Retour de cotisation',source,explication:'Retour réellement reçu, conservé dans les ressources du plan sans seconde entrée de trésorerie.'},j.id);if(v.versEpargne)ajouter({dateISO,libelle:'Retour mis en épargne · '+v.libelle,montant:v.montantRecu,sens:'sortie',compartiment:'epargne',rubrique:'investissement',categorie:'Épargne',source,explication:'Ce retour reste dans l’épargne et ne finance pas le solde disponible.'},j.id+'-epargne');}
 for(const m of root.programmes.mouvements.filter(m=>m.statut==='confirme'&&m.dateISO>=debutISO&&m.dateISO<=finISO&&(m.source==='principal'||m.destination==='principal'))){const sortie=m.source==='principal';ajouter({dateISO:m.dateISO,libelle:sortie?'Financement du projet':'Retour du projet',montant:m.montant,sens:sortie?'sortie':'entree',compartiment:sortie?'placements':'entrees',rubrique:'programme',categorie:'Programmes et transferts',source:{type:'programme',id:sortie?m.destination:m.source,dateISO:m.dateISO},explication:'Financement réel du projet sur la période, conservé dans le plan personnel.'},'projet-'+m.id);}
 for(const o of root.programmes.operations.filter(o=>o.compte==='principal'&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id)&&o.dateISO>=debutISO&&o.dateISO<=finISO)){ajouter({dateISO:o.dateISO,libelle:o.libelle,montant:o.montant,sens:o.nature==='entree'?'entree':'sortie',compartiment:o.nature==='entree'?'entrees':'depenses',rubrique:'programme',categorie:'Programmes et transferts',source:{type:'programme',id:o.programmeId,dateISO:o.dateISO},explication:'Opération du projet prise en charge par le compte personnel.'},'operation-projet-'+o.id);}
 // Une échéance partiellement exécutée garde une seule ligne dans l'explication du plan.
 const regroupes=new Map<string,FluxExplication>();
 for(const f of flux){const cle=f.source?[f.compartiment,f.rubrique,f.categorie,f.source.id,f.dateISO,f.libelle].join('|'):f.cle,ancien=regroupes.get(cle);if(ancien){ancien.montant=arrondi(ancien.montant+f.montant);ancien.explication='Montant du plan : la part déjà exécutée et ce qui reste prévu sont réunis. Les paiements ou réceptions se consultent dans la fiche du poste.';}else regroupes.set(cle,{...f});}
 flux.splice(0,flux.length,...regroupes.values());
 const somme=(c:FluxExplication['compartiment'])=>arrondi(flux.filter(f=>f.compartiment===c).reduce((n,f)=>n+f.montant,0));
 return{version:1,debutISO,finISO,entrees:somme('entrees'),depenses:somme('depenses'),epargne:somme('epargne'),placements:somme('placements'),flux};
}
