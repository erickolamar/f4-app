import {economiesBudgets} from './budgetsFinanciers';
import type {AppStore,ValidationSuivi} from '../store/useAppStore';
import type {ReferenceEcheance} from './resultatsTypes';
import {montantLie} from './resultatsTypes';
import {arrondi,dateValide,validationsConsommation} from '../programmes/finance';

/** Référence figée lors de l'écriture. Une modification du futur ne réécrit pas ce plafond. */
export interface AffectationReference {source:ReferenceEcheance;plafond:number;montant:number}
export interface QualificationPaiement {
 version:1;origine:'prevu'|'hors_plan'|'indetermine';dateDecision:string;
 affectations:AffectationReference[];
}
export interface ObservationEcart {
 id:string;validationId?:string;programmeId?:string;dateISO:string;libelle:string;categorie:string;
 montant:number;horsPlan:number;depassement:number;statut:'prevu'|'hors_plan'|'depassement'|'a_qualifier';
 reference?:QualificationPaiement;source?:ReferenceEcheance;imprevuId?:string;budget?:ValidationSuivi['affectationBudget'];
}
export interface EcartsPeriode {
 debutISO:string;finISO:string;horsPlan:number;depassements:number;imprevusGlobaux:number;
 depensesReelles:number;taux:number|null;economiesConfirmees:number;effetNet:number;
 observations:ObservationEcart[];economies:{id:string;dateISO:string;montant:number;motif:string;source:ReferenceEcheance;programmeId?:string}[];
 alertesQualite:string[];complet:boolean;
}
const cle=(a:AffectationReference,programmeId?:string)=>(programmeId||'personnel')+'|'+a.source.type+'|'+a.source.id+'|'+a.source.dateISO;
export const qualificationPaiement=(v:ValidationSuivi)=>v.qualificationCourante||v.qualificationInitiale;

/** Des faits communs à tous les écrans. Aucun seuil d'alerte ne filtre les écarts. */
export function calculerEcartsPeriode(root:AppStore,debutISO:string,finISO:string):EcartsPeriode {
 if(!dateValide(debutISO)||!dateValide(finISO)||finISO<debutISO)throw Error('Période des écarts invalide.');
 const alertes=new Set<string>(),observations:ObservationEcart[]=[],cumuls=new Map<string,number>();
 const valides=validationsConsommation(root.validations,root.programmes).filter(v=>v.montantReel>0);
 // Un miroir n'est pas un second achat. Les anciens rapprochements incertains restent signalés.
 const actifs=new Set(valides.map(v=>v.id));
 const ignores=new Set(root.validations.filter(v=>v.annulePar||v.annulationDe||!actifs.has(v.id)).map(v=>v.id));
 const resteMiroirs=new Set(valides.map(v=>v.id));
 const autonomes=root.imprevus.filter(i=>{
  if(actifs.has(i.id)){resteMiroirs.delete(i.id);return false;}
  if(ignores.has(i.id))return false;
  const memes=valides.filter(v=>resteMiroirs.has(v.id)&&v.imprévu&&v.date===i.date&&v.libelle===i.libelle&&v.montantReel===i.montant);
  if(memes.length){resteMiroirs.delete(memes[0].id);alertes.add('Anciens miroirs rapprochés par date, libellé et montant ; provenance historique à vérifier.');return false;}
  return true;
 });
 // L'ordre comptable départage deux paiements du même jour ; la période filtre après imputation.
 const ordered=valides.map((v,index)=>({v,index})).sort((a,b)=>a.v.date.localeCompare(b.v.date)||a.index-b.index);
 for(const {v} of ordered){
  const programme=root.programmes?.operations.find(o=>o.id===v.operationProgrammeId);
  const q=qualificationPaiement(v)||programme?.qualificationCourante||programme?.qualificationInitiale;
  let horsPlan=0,depassement=0,statut:ObservationEcart['statut']='prevu';
  if(q?.origine==='hors_plan'||!q&&v.imprévu){horsPlan=Math.max(0,arrondi(v.montantReel-montantLie(v.liaisons)));statut='hors_plan';}
  else if(q?.origine==='prevu'&&q.affectations.length){
   let total=0;
   for(const a of q.affectations){
    if(!Number.isFinite(a.montant)||a.montant<0||!Number.isFinite(a.plafond)||a.plafond<0){statut='a_qualifier';continue;}
    const k=cle(a,v.programmeId),avant=cumuls.get(k)||0,apres=arrondi(avant+a.montant);
    // Différence des surplus cumulés : un excédent ne se compte qu'au paiement qui le crée.
    depassement=arrondi(depassement+Math.max(0,apres-a.plafond)-Math.max(0,avant-a.plafond));
    cumuls.set(k,apres);total=arrondi(total+a.montant);
   }
   if(Math.abs(total-v.montantReel)>.005)statut='a_qualifier';
   else if(depassement>0)statut='depassement';
  }else statut='a_qualifier';
  if(v.date<debutISO||v.date>finISO)continue;
  if(statut==='a_qualifier')alertes.add('Certains paiements anciens ne possèdent pas de plafond de référence vérifiable : leurs écarts restent à qualifier.');
  const s=q?.affectations[0]?.source;
  const charge=s?.type==='charge'?root.charges.find(c=>c.id===s.id):undefined;
  const categorieImprevu=root.imprevus.find(i=>i.id===v.id)?.categorie;
  observations.push({id:v.id,validationId:v.id,programmeId:v.programmeId,dateISO:v.date,libelle:v.libelle,categorie:charge?.categorie||categorieImprevu||'Sans catégorie déclarée',montant:arrondi(v.montantReel),horsPlan:arrondi(horsPlan),depassement:arrondi(depassement),statut,reference:q,source:s,budget:v.affectationBudget});
 }
 for(const i of autonomes){if(i.date<debutISO||i.date>finISO||i.montant<=0)continue;
  observations.push({id:i.id,imprevuId:i.id,dateISO:i.date,libelle:i.libelle,categorie:i.categorie||'Sans catégorie déclarée',montant:arrondi(i.montant),horsPlan:arrondi(i.montant),depassement:0,statut:'hors_plan'});
 }
 const economies=(root.suiviFinancier?.decisions||[]).filter(d=>!d.annulePar&&d.economieConfirmee>0&&d.dateHeure.slice(0,10)>=debutISO&&d.dateHeure.slice(0,10)<=finISO).map(d=>({id:d.id,dateISO:d.dateHeure.slice(0,10),montant:d.economieConfirmee,motif:d.motif,source:d.source}));
 economies.push(...economiesBudgets(root,debutISO,finISO));
 // Les achats des projets liés sont de la consommation ; leurs transferts ne le sont pas.
 if(!root.contexteMini)for(const p of root.programmes?.items||[]){if(p.liaison==='independant')continue;
  const operations=root.programmes.operations.filter(o=>o.programmeId===p.id&&o.nature==='depense'&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id));
  const fermes=new Map<string,typeof operations>();
  for(const o of operations){if(!o.ligneId)continue;const k=o.ligneId+'|'+(o.occurrenceISO||o.dateISO);fermes.set(k,[...(fermes.get(k)||[]),o]);}
  for(const ops of fermes.values()){const fin=ops.filter(o=>o.soldeOccurrence).slice(-1)[0];if(!fin)continue;
   const q=fin.qualificationCourante||fin.qualificationInitiale,plafond=q?.affectations[0]?.plafond;
   const date=fin.createdAt.slice(0,10),paye=ops.reduce((n,o)=>n+o.montant,0);
   if(plafond!==undefined&&plafond>paye&&date>=debutISO&&date<=finISO)economies.push({id:fin.id,dateISO:date,montant:arrondi(plafond-paye),motif:'Reste confirmé non dû · '+p.titre,source:q!.affectations[0].source,programmeId:p.id} as typeof economies[number]);
  }
 }
 const somme=(prop:'montant'|'horsPlan'|'depassement')=>arrondi(observations.reduce((n,o)=>n+o[prop],0));
 const horsPlan=somme('horsPlan'),depassements=somme('depassement'),imprevusGlobaux=arrondi(horsPlan+depassements),depensesReelles=somme('montant'),economiesConfirmees=arrondi(economies.reduce((n,e)=>n+e.montant,0));
 return{debutISO,finISO,horsPlan,depassements,imprevusGlobaux,depensesReelles,taux:depensesReelles>0?arrondi(100*imprevusGlobaux/depensesReelles):null,economiesConfirmees,effetNet:arrondi(imprevusGlobaux-economiesConfirmees),observations,economies,alertesQualite:[...alertes],complet:!observations.some(o=>o.statut==='a_qualifier')};
}

export interface NoeudEcart {id:string;titre:string;montant:number;enfants:NoeudEcart[];observation?:ObservationEcart;economie?:EcartsPeriode['economies'][number]}
export type NatureEcart='imprevus'|'hors_plan'|'depassements'|'depenses'|'economies'|'prevu';
/** Une composition s'appuie sur les faits consolidés, pas sur un calcul propre à la fenêtre. */
export function arbreEcarts(ecarts:EcartsPeriode,nature:NatureEcart='imprevus'):NoeudEcart {
 const titres={imprevus:'Imprévus constatés',hors_plan:'Hors plan',depassements:'Dépassements',depenses:'Dépenses réelles',prevu:'Prévu de référence',economies:'Économies confirmées'};
 const noeud=(id:string,titre:string,enfants:NoeudEcart[]):NoeudEcart=>({id,titre,montant:arrondi(enfants.reduce((n,e)=>n+e.montant,0)),enfants});
 if(nature==='imprevus')return noeud(nature,titres[nature],(['hors_plan','depassements'] as const).map(n=>arbreEcarts(ecarts,n)).filter(n=>n.montant>0));
 if(nature==='economies')return noeud(nature,titres[nature],ecarts.economies.map(e=>({id:e.id,titre:e.motif,montant:e.montant,enfants:[],economie:e})));
 if(nature==='prevu'){
  const groupes=new Map<string,NoeudEcart[]>(),vus=new Set<string>();
  for(const o of ecarts.observations){
   if(o.reference?.origine!=='prevu')continue;
   for(const a of o.reference.affectations){
    if(a.montant<=0)continue;
    const groupe=[o.programmeId||'',a.source.type,a.source.id].join('|'),id=groupe+'|'+(o.budget?o.budget.debutISO+'|'+o.budget.finISO:a.source.dateISO);
    if(vus.has(id))continue;vus.add(id);
    const enfants=groupes.get(groupe)||[];
    enfants.push({id,titre:a.source.dateISO,montant:a.plafond,enfants:[],observation:{...o,source:a.source}});
    groupes.set(groupe,enfants);
   }
  }
  return noeud(nature,titres[nature],[...groupes].map(([id,enfants])=>noeud(id,enfants[0].observation!.libelle,enfants)));
 }
 const prop=nature==='hors_plan'?'horsPlan':nature==='depassements'?'depassement':'montant';
 const groupes=new Map<string,ObservationEcart[]>();
 for(const o of ecarts.observations){if(o[prop]<=0)continue;const id=o.programmeId+'|'+(o.source?o.source.type+'|'+o.source.id:o.categorie!=='Sans catégorie déclarée'?'categorie|'+o.categorie:o.libelle);groupes.set(id,[...(groupes.get(id)||[]),o]);}
 const enfants=[...groupes].map(([id,os])=>noeud(id,id.includes('|categorie|')?os[0].categorie:os[0].libelle,os.map(o=>({id:o.id,titre:o.dateISO,montant:o[prop],enfants:[],observation:o}))));
 // Un seul paiement est déjà élémentaire ; aucun regroupement vide ou redondant n'est imposé.
 return noeud(nature,titres[nature],enfants.flatMap(n=>n.enfants.length===1?[{...n.enfants[0],titre:n.titre}]:[n]).sort((a,b)=>b.montant-a.montant));
}
