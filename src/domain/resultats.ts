import {engagementsDates} from './resteDu';
import {couvertCoffre} from './coffrePlan';
import {diagnosticProgramme} from '../programmes/projection';
import {rapprochementsARevoir} from './rapprochementComptes';
import {baseISFPersonnel,indicePlan} from './isfPlan';
import {MAX_JOURS_PROJECTION} from './limitesProjection';
import {bornerMobilisations,epargneReservee} from './ressourcesCorrection';
import {entreeApplicable} from './versionsFinancieres';
import {configurationEntreePourDate} from './versionsFinancieres';
import type {AppStore,EntreeFinanciere,Charge} from '../store/useAppStore';
import {construireDiagnostic,detecterJoursDifficiles,type Diagnostic,type EntreesDiagnostic,type ChargeDiagnostic} from './diagnostic';
import {chargePossedeBudget,economiesBudgets} from './budgetsFinanciers';
import {enumererEcheances,referencesPlan,configurationChargePourDate,cleEcheance,type EcheanceResultat} from './echeances';
import {arrondi,jourISO,dateLocale,dateValide,validationsConsommation} from '../programmes/finance';
import {getMontantChargePourDate,chargeEstApplicableLeJour} from './charges';
import type {CommandeFinanciere} from './resultatsTypes';
import {appliquerCommandeFinanciere} from './operations';
import {registreVide} from './resultatsTypes';
import {calculerEcartsPeriode,type EcartsPeriode} from './ecarts';
export type EtatResultat='couvert'|'fragile'|'risque'|'incomplet';
export interface ScenarioImprevus {nom:'Favorable'|'Central'|'Prudent';montant:number;soldeMinimum:number;premierRisqueISO:string|null;hypotheses:{dateISO:string;montant:number;sourceId?:string;libelle?:string;observationDateISO?:string;montantObserve?:number;couvert?:number;facteur?:number}[]}
export interface RisquesImprevus {observationStatistique?:{debutISO:string;finISO:string;nombre:number;montant:number};ecarts:EcartsPeriode;observations:{dateISO:string;libelle:string;montant:number}[];nombre:number;montant:number;joursObserves:number;fiable:boolean;message:string;scenarios:ScenarioImprevus[];poids:number|null;economies:number;degradationNette:number}
export interface RetourProgrammeARevoir {programmeId:string;titre:string;mouvementId:string;dateISO:string;montant:number;manque:number}
export interface ResultatsFinanciers {restitutionsARevoir?:RetourProgrammeARevoir[];referenceISO:string;finISO:string;perimetre:string;diagnostic:Diagnostic;analyse:{etat:EtatResultat;conclusion:string;dateRisqueISO:string|null;manquePremier:number;manque:number;soldeMinimum:number};tenue:{etat:EtatResultat;conclusion:string;horizonISO:string;revenuConnu:boolean;soldeMinimum:number;dateRisqueISO:string|null;manque:number};sante:{etat:EtatResultat;conclusion:string};imprevus:RisquesImprevus;plan:{etat:EtatResultat;conclusion:string;echeances:EcheanceResultat[];versements:{cle:string;dateISO:string;libelle:string;montant:number;type:'investissement'|'epargne'}[];resteDu:number;impayesEcheances:EcheanceResultat[];impayes:number;economies:number;reports:number;payes:number};causes:{libelle:string;montant:number;dateISO:string}[];action:string;qualite:string[]}
type Source=AppStore;
const joursEntre=(a:string,b:string)=>Math.round((dateLocale(b).getTime()-dateLocale(a).getTime())/86400000)+1;
const decaler=(iso:string,n:number)=>{const d=dateLocale(iso);d.setDate(d.getDate()+n);return jourISO(d);};
const libre=(root:Source,type:'besoin'|'engagement'|'investissement',id:string,montant:number)=>arrondi(Math.max(0,montant-couvertCoffre(root.comptabilite,type,id)));
const horsCoffre=(root:Source,e:EcheanceResultat)=>e.source.type==='besoin'||e.source.type==='engagement'?{...e,reste:libre(root,e.source.type,e.source.id,e.reste)}:e;
export function donneesDiagnostic(root:Source,debutISO?:string,finISO?:string,referenceBudgetISO=jourISO()):EntreesDiagnostic {
 const budgets=root.charges.filter(c=>chargePossedeBudget(root,c.id));
 if(budgets.length&&(!debutISO||!finISO))return donneesDiagnostic(root,debutISO||jourISO(),finISO||decaler(debutISO||jourISO(),730),referenceBudgetISO);
 // Ce qu’un coffre couvre ne pèse plus sur le compte courant.
 const es=(debutISO&&finISO&&!root.contexteMini?enumererEcheances(root,debutISO,finISO,budgets.length?referenceBudgetISO:debutISO):[]).map(e=>horsCoffre(root,e));
 const adapterEcheances=(liste:NonNullable<Charge['echeances']>,propres:EcheanceResultat[])=>{const cibles=new Map(propres.map(e=>[e.dateInitialeISO,e.reste]));return liste.map(x=>{const cle=x.date.slice(0,10),cible=cibles.get(cle);if(cible===undefined)return x;const montant=Math.min(x.payee?0:x.montant,cible);cibles.set(cle,arrondi(cible-montant));return {...x,montant,payee:montant<=0};});};
 const charges:ChargeDiagnostic[]=root.charges.flatMap<ChargeDiagnostic>(c=>{const propres=es.filter(e=>e.source.type==='charge'&&e.source.id===c.id);if(budgets.some(b=>b.id===c.id))return propres.filter(e=>e.reste>0).map(e=>({id:c.id,libelle:e.libelle,categorie:c.categorie,montant:e.reste,type:c.type,periode:'Ponctuel',dateSpecifique:e.dateISO,projectionBudget:e.budget}));if(c.echelonne)return [{...c,echeances:adapterEcheances(c.echeances||[],propres)}];const avances=[...(c.avances||[])];for(const e of propres){const residuel=getMontantChargePourDate(c,dateLocale(e.dateInitialeISO)),reduction=Math.max(0,arrondi(residuel-e.reste));if(reduction>0)avances.push({date:e.dateInitialeISO,montant:reduction});}return [{...c,avances}];});
 const engagements=root.engagements.map(x=>{const propres=es.filter(e=>e.source.type==='engagement'&&e.source.id===x.id);if(x.echelonne)return {...x,echeances:adapterEcheances(x.echeances||[],propres)};const e=propres[0];return e?{...x,montant:Math.min(x.montant,e.reste)}:{...x,montant:libre(root,'engagement',x.id,x.montant)};});
 const besoins=root.besoins.map(x=>{const e=es.find(e=>e.source.type==='besoin'&&e.source.id===x.id);return e?{...x,montant:Math.min(x.montant,e.reste),realise:e.reste===0}:{...x,montant:libre(root,'besoin',x.id,x.montant)};});
 const references=referencesPlan(root);
 for(const e of es){const historique=e.source.type==='charge'?configurationChargePourDate(root,e.source.id,e.source.dateISO):undefined;if(e.reste<=0||!references.has(e.cle)&&(!historique||historique===root.charges.find(c=>c.id===e.source.id)))continue;
  if(e.source.type==='charge'&&budgets.some(b=>b.id===e.source.id))continue;
  const date=dateLocale(e.dateInitialeISO),c=charges.find(c=>c.id===e.source.id),eng=engagements.find(x=>x.id===e.source.id),bes=besoins.find(x=>x.id===e.source.id);
  const disponible=e.source.type==='charge'?c?.echelonne?(c.echeances||[]).filter(x=>x.date.slice(0,10)===e.dateInitialeISO&&!x.payee).reduce((n,x)=>n+x.montant,0):c&&chargeEstApplicableLeJour(c,date)?getMontantChargePourDate(c,date):0:e.source.type==='engagement'?eng?.echelonne?(eng.echeances||[]).filter(x=>x.date.slice(0,10)===e.dateInitialeISO&&!x.payee).reduce((n,x)=>n+x.montant,0):eng?.datePrevueRemb===e.dateInitialeISO?eng.montant:0:bes?.datePrevue===e.dateInitialeISO&&!bes.realise?bes.montant:0;
  if(disponible<e.reste)charges.push({id:'reste-reference:'+e.cle,libelle:e.libelle,montant:arrondi(e.reste-disponible),type:'Fixe',periode:'Ponctuel',dateSpecifique:e.dateInitialeISO});
 }
 const entrees=debutISO&&finISO?root.entrees.flatMap(c=>{
  if(!root.journal.some(j=>j.typeObjet==='entree'&&j.ancienneValeur?.id===c.id&&j.periodeDebut))return[c];
  const jours:EntreeFinanciere[]=[];
  for(let d=dateLocale(debutISO),n=0;jourISO(d)<=finISO&&n<MAX_JOURS_PROJECTION;d.setDate(d.getDate()+1),n++){
   const dateISO=jourISO(d),cfg=configurationEntreePourDate(root,c,dateISO);
   if(entreeApplicable(cfg,dateISO))jours.push({...cfg,id:c.id,periode:'Ponctuel',dateSpecifique:dateISO,receptions:c.receptions});
  }
  return jours;
 }):root.entrees;
 return {charges,...(budgets.length?{habitudesCharges:root.charges}:{}),entrees:bornerMobilisations(root,entrees),engagements,besoins,investissements:root.investissements.map(i=>({...i,montantPeriodique:libre(root,'investissement',i.id,i.montantPeriodique)})),epargnesRegulieres:root.epargnesRegulieres,epargne:root.epargne,soldeInitial:root.soldeActuel,programmes:root.programmes};
}

export function prochaineEntreeCertaine(entrees:EntreeFinanciere[],referenceISO:string,maxISO:string,root?:Pick<AppStore,'journal'>&Partial<Pick<AppStore,'entrees'|'epargne'|'comptabilite'>>):string|null {
 const ds:string[]=[];
 for(const e of root?.epargne&&root.entrees?bornerMobilisations({...root,entrees:root.entrees,epargne:root.epargne},entrees):entrees){if(e.certain===false||e.dejaRecue||e.periode==='N/A')continue;for(let d=dateLocale(referenceISO),n=0;jourISO(d)<=maxISO&&n<MAX_JOURS_PROJECTION;d.setDate(d.getDate()+1),n++){
  const iso=jourISO(d),cfg=root?configurationEntreePourDate(root,e,iso):e;if(!entreeApplicable(cfg,iso))continue;
  const rs=(e.receptions||[]).filter(r=>r.occurrenceISO===iso);if(!rs.some(r=>r.soldee)&&cfg.montant-rs.reduce((n,r)=>n+r.montant,0)>0){ds.push(iso);break;}
 }}return ds.sort()[0]||null;
}
function etatDiagnostic(d:Diagnostic,complet=true):EtatResultat {return d.soldeMin<0||d.serie.some(j=>j.solde<0)||!!d.dateRisqueMini?'risque':!complet?'incomplet':d.isfCalculable!==false&&d.isf<20?'fragile':'couvert';}
export function analyserImprevus(root:Source,diagnostic:Diagnostic,referenceISO:string,finISO:string):RisquesImprevus {
 const ns=root.suiviFinancier||registreVide(),observation=ns.observation;
 const dates=[...root.validations.map(v=>v.date),...root.imprevus.map(i=>i.date)].filter(dateValide).sort();
 const debut=dates[0]&&dates[0]<=referenceISO?dates[0]:referenceISO;
 const ecarts=calculerEcartsPeriode(root,debut,referenceISO);
 const finObservation=observation&&observation.finISO<referenceISO?observation.finISO:referenceISO;
 const statistiques=observation?calculerEcartsPeriode(root,observation.debutISO>finObservation?finObservation:observation.debutISO,finObservation):ecarts;
 const items=statistiques.observations.filter(o=>o.horsPlan+o.depassement>0&&(!o.programmeId||!!root.contexteMini)).map(o=>({id:o.id,date:o.dateISO,montant:arrondi(o.horsPlan+o.depassement),libelle:o.libelle,source:o.source,plafond:o.reference?.affectations[0]?.plafond}));
 const montant=ecarts.imprevusGlobaux,joursObserves=observation?joursEntre(observation.debutISO,observation.finISO):0;
 const fiable=!!observation&&observation.finISO<=referenceISO&&joursObserves>=28&&items.length>=4&&observation.finISO>=decaler(referenceISO,-35)&&statistiques.complet;
 const economies=ecarts.economiesConfirmees;
 const scenarios:ScenarioImprevus[]=[];
 if(fiable){
  // Rééchantillonnage explicite des dates observées : aucune soustraction d'une moyenne au seul minimum.
  const origines=(i:typeof items[number])=>[i.id,...root.imprevus.filter(x=>x.date===i.date&&x.libelle===i.libelle&&x.montant===i.montant).map(x=>x.id)];
  const residuels=items.filter(i=>!root.charges.some(c=>c.origineImprevuId&&origines(i).includes(c.origineImprevuId)&&!c.dateEffet));
  const duree=joursEntre(referenceISO,finISO);
  for(const [nom,facteur] of [['Favorable',0],['Central',1],['Prudent',1.5]] as const){
   const hypotheses:ScenarioImprevus['hypotheses']=[];
   if(facteur)for(let offset=0;offset<duree;offset+=joursObserves)for(const i of residuels){const rang=joursEntre(observation!.debutISO,i.date)-1,jour=offset+rang;if(jour<duree){const dateISO=decaler(referenceISO,jour);const couvert=root.charges.filter(c=>c.origineImprevuId&&origines(i).includes(c.origineImprevuId)||i.source?.type==='charge'&&i.source.id===c.id).reduce((n,actuelle)=>{const c=configurationChargePourDate(root,actuelle.id,dateISO)||actuelle;if(!chargeEstApplicableLeJour(c,dateLocale(dateISO)))return n;const montant=getMontantChargePourDate({...c,avances:[]},dateLocale(dateISO));return n+(c.origineImprevuId&&origines(i).includes(c.origineImprevuId)?montant:Math.max(0,montant-(i.plafond??montant)));},0);const montant=arrondi(Math.max(0,i.montant-couvert)*facteur);if(montant>0)hypotheses.push({dateISO,montant,sourceId:i.id,libelle:i.libelle,observationDateISO:i.date,montantObserve:i.montant,couvert,facteur});}}
   let cumul=0;const serie=diagnostic.serie.map(j=>{cumul+=hypotheses.filter(h=>h.dateISO===j.iso).reduce((n,h)=>n+h.montant,0);return {...j,solde:arrondi(j.solde-cumul)};});
   scenarios.push({nom,montant:arrondi(hypotheses.reduce((n,h)=>n+h.montant,0)),soldeMinimum:Math.min(diagnostic.soldeInitial,...serie.map(j=>j.solde)),premierRisqueISO:serie.find(j=>j.solde<0)?.iso||null,hypotheses});
  }
 }
 return {observationStatistique:observation?{debutISO:statistiques.debutISO,finISO:statistiques.finISO,nombre:items.length,montant:arrondi(items.reduce((n,i)=>n+i.montant,0))}:undefined,ecarts,observations:ecarts.observations.filter(o=>o.horsPlan+o.depassement>0).map(o=>({dateISO:o.dateISO,libelle:o.libelle,montant:arrondi(o.horsPlan+o.depassement)})),nombre:ecarts.observations.filter(o=>o.horsPlan+o.depassement>0).length,montant,joursObserves,fiable,message:(fiable?'Hypothèses datées issues de la période déclarée complète. Le scénario prudent majore les montants de 50 %.':'Historique insuffisant ou non déclaré complet : résistance aux imprévus indéterminée.')+(!root.contexteMini&&root.programmes.items.length?' Les imprévus des projets liés se consultent dans chaque Mini-F4.':''),scenarios,poids:ecarts.taux,economies,degradationNette:arrondi(montant-economies)};
}
/** Même résultat pour un même périmètre et une même période. L'ISF du plan est distinct du cash restant. */
export function calculerResultats(source:Source,finISO:string,referenceISO=jourISO()):ResultatsFinanciers {
 const dates=engagementsDates(source),root=dates===source.engagements?source:{...source,engagements:dates};
 const qualite:string[]=[];if(rapprochementsARevoir(root).length)qualite.push('Un rapprochement doit être vérifié après la correction d’une opération liée.');if(root.comptabilite&&bornerMobilisations(root,root.entrees).some(e=>e.financement?.nature==='epargne'&&e.montant<(root.entrees.find(x=>x.id===e.id)?.montant||0)))qualite.push('Le compte d’épargne prévu ne couvre plus une mobilisation ; la projection retient seulement sa capacité réelle, sans emprunter à un autre compte.');if(epargneReservee(root)>(root.epargne?.solde||0))qualite.push('Une mobilisation prévue dépasse l’épargne encore disponible ; seul le montant disponible finance la projection.');const references=referencesPlan(root);if(root.contexteMini&&finISO>root.contexteMini.finISO)finISO=root.contexteMini.finISO;if(!dateValide(finISO)||finISO<referenceISO)finISO=referenceISO;
 if(joursEntre(referenceISO,finISO)>MAX_JOURS_PROJECTION){finISO=decaler(referenceISO,MAX_JOURS_PROJECTION-1);qualite.push('Horizon limité à '+MAX_JOURS_PROJECTION+' jours inclus.');}
 const data=donneesDiagnostic(root,referenceISO,finISO>decaler(referenceISO,92)?finISO:decaler(referenceISO,92),referenceISO),mini=root.contexteMini;
 const diag=root.diagnosticMiniPourHorizon?.(finISO,referenceISO)||root.diagnosticMini||construireDiagnostic(data,dateLocale(referenceISO),dateLocale(finISO));
 const startHistorique=decaler(referenceISO,-30);
 const sourcesTracees=[...(root.suiviFinancier.traitementsEcheances||[]).map(t=>t.source),...(root.suiviFinancier.verifications||[]).map(v=>v.source),...root.suiviFinancier.decisions.filter(d=>!d.annulePar).map(d=>d.source)];
 const clesTracees=new Set(sourcesTracees.map(cleEcheance));
 const datesAnciennes=[...sourcesTracees.map(s=>s.dateISO),...(root.journal||[]).filter(j=>j.typeObjet==='charge'&&j.ancienneValeur?.id&&j.nouvelleValeur?.id===j.ancienneValeur.id).flatMap(j=>{const c=j.ancienneValeur as Charge;return c.echelonne?(c.echeances||[]).map(e=>e.date.slice(0,10)):c.periode==='Ponctuel'&&c.dateSpecifique?[c.dateSpecifique.slice(0,10)]:[];}),...[...references.values()].map(r=>r.source.dateISO),...root.charges.flatMap(c=>c.echelonne?(c.echeances||[]).map(e=>e.date.slice(0,10)):c.periode==='Ponctuel'&&c.dateSpecifique?[c.dateSpecifique.slice(0,10)]:[]),...root.engagements.flatMap(e=>e.echelonne?(e.echeances||[]).map(x=>x.date.slice(0,10)):e.datePrevueRemb?[e.datePrevueRemb.slice(0,10)]:[]),...root.besoins.flatMap(b=>b.datePrevue?[b.datePrevue.slice(0,10)]:[])].filter(d=>d<startHistorique);
 const echeances=mini?(root.echeancesMini||[]).filter(e=>e.dateISO<=finISO):[...enumererEcheances(root,startHistorique,decaler(referenceISO,-1),referenceISO),...enumererEcheances(root,referenceISO,finISO,referenceISO),...[...new Set(datesAnciennes)].flatMap(d=>enumererEcheances(root,d,d,referenceISO).filter(e=>clesTracees.has(e.cle)||references.has(e.cle)||e.source.type!=='charge'||[configurationChargePourDate(root,e.source.id,e.source.dateISO)].some(c=>c&&(c.echelonne||c.periode==='Ponctuel'))))];
 const aVerifier=echeances.filter(e=>e.reste>0&&e.verification==='a_verifier');if(aVerifier.length)qualite.push(aVerifier.length+' échéance(s) à vérifier ; projection prudente tant que leur exécution n’est pas confirmée.');
 const impayes=echeances.filter(e=>!e.dateInactive&&e.reste>0&&(e.dateISO<referenceISO||e.persistante&&e.dateInitialeISO<referenceISO)&&e.statut!=='reportee'&&(clesTracees.has(e.cle)||references.has(e.cle)||e.source.type!=='charge'||[configurationChargePourDate(root,e.source.id,e.source.dateISO)].some(c=>c&&(c.echelonne||['Mensuel','Ponctuel'].includes(c.periode)))));
 // Les impayés connus sont reportés au point de départ de la projection, sans les transformer en paiement.
 const diagnostic=!mini&&impayes.length?construireDiagnostic({...data,charges:[...data.charges,...impayes.map(e=>({id:'impaye:'+e.cle,libelle:e.libelle+' · impayé',montant:horsCoffre(root,e).reste,type:'Fixe' as const,periode:'Ponctuel',dateSpecifique:referenceISO}))]},dateLocale(referenceISO),dateLocale(finISO)):diag;
 if(!mini&&root.journal.some(j=>j.id.includes('-revision-'))){
  const h=construireDiagnostic({charges:root.charges.map(c=>configurationChargePourDate(root,c.id,referenceISO,c)||c),entrees:root.entrees.map(e=>configurationEntreePourDate(root,e,referenceISO)),engagements:[],besoins:[],soldeInitial:0},dateLocale(referenceISO),dateLocale(referenceISO));
  diagnostic.trainDeVie=h.trainDeVie;diagnostic.trainDeVieAppreciation=h.trainDeVieAppreciation;diagnostic.trainDeVieExplication=h.trainDeVieExplication;
 }
 // L'exécution prévue reste dans le plan ; seul le cash restant alimente la série.
 const debutDemande=mini?.debutISO||root.horizonResultats?.debutISO;
 const debutIndice=dateValide(debutDemande)&&debutDemande!<=referenceISO&&joursEntre(debutDemande!,finISO)<=MAX_JOURS_PROJECTION?debutDemande!:referenceISO;
 const esIndice=mini?echeances:debutIndice===referenceISO?echeances:[...enumererEcheances(root,debutIndice,finISO,referenceISO),...impayes.filter(e=>e.dateISO<debutIndice)];
 const diagIndice=mini||debutIndice===referenceISO?diagnostic:construireDiagnostic(donneesDiagnostic(root,debutIndice,finISO,referenceISO),dateLocale(debutIndice),dateLocale(finISO));
 const baseIndice=baseISFPersonnel(root,diagIndice,esIndice,debutIndice,finISO,referenceISO);
 if(mini){const ressources=diagnostic.ressourcesMini??diagnostic.soldeInitial+diagnostic.totalEntrees,difference=arrondi(ressources-baseIndice.entrees);if(difference>0){baseIndice.entrees=arrondi(baseIndice.entrees+difference);baseIndice.flux.push({cle:'isf-ressources-projet',dateISO:debutIndice,libelle:'Ressources déjà affectées au projet',montant:difference,sens:'entree',compartiment:'entrees',rubrique:'entree',categorie:'Ressources du projet',explication:'Fonds et réserve mobilisables pour ce projet, hors entrées déjà détaillées.'});}else if(difference<0){baseIndice.placements=arrondi(baseIndice.placements-difference);baseIndice.flux.push({cle:'isf-restitutions-projet',dateISO:referenceISO,libelle:'Ressources restituées',montant:-difference,sens:'sortie',compartiment:'placements',rubrique:'programme',categorie:'Restitutions',explication:'Ressources rendues hors du projet : elles ne sont plus mobilisables pour ses dépenses.'});}}
 diagnostic.baseISF=baseIndice;diagnostic.isf=indicePlan(baseIndice);diagnostic.isfCalculable=baseIndice.entrees>0;
 diagnostic.isfAppreciation=diagnostic.isf>=20?'Bonne capacité d’épargne':diagnostic.isf>=5?'Équilibre fragile':diagnostic.isf>=0?'Aucune marge':'Dépassement structurel';
 diagnostic.isfExplication='Sur le plan du '+debutIndice+' au '+finISO+', les règlements et réceptions prévus restent inclus. Les imprévus, économies confirmées et ajustements font évoluer l’indice ; les transferts internes seuls ne créent aucun revenu ni économie.';
 if(diagnostic.isfCalculable===undefined)diagnostic.isfCalculable=diagnostic.totalEntrees>0;
 const nonDates=[...root.besoins.filter(b=>!b.realise&&!b.datePrevue),...root.engagements.filter(e=>e.echelonne?!e.echeances?.length:!e.datePrevueRemb),...root.charges.filter(c=>c.echelonne?!c.echeances?.length:c.periode==='Ponctuel'?!c.dateSpecifique:c.periode==='Mensuel'?!c.jourDuMois&&!c.regleMensuelle:c.periode==='Hebdomadaire'?!c.dateDebut:!['Tous les jours','Lun-Ven','Sam-Dim'].includes(c.periode)),...root.entrees.filter(e=>e.certain!==false&&!e.dejaRecue&&(e.periode==='Ponctuel'?!e.dateSpecifique:e.periode==='Mensuel'?!e.jourDuMois:['Hebdomadaire','Tous les jours'].includes(e.periode)?!e.dateDebut&&!e.dateSpecifique:e.periode!=='N/A'))];
 if(nonDates.length)qualite.push(nonDates.length+' élément(s) dont la date ou la périodicité reste à préciser, hors couverture complète.');
 if(root.ecartsNonJustifies?.length)qualite.push('Des écarts de solde restent à justifier.');
 // La promesse reste visible, mais sa capacité connue conditionne le verdict personnel.
 const restitutionsARevoir:RetourProgrammeARevoir[]=mini?[]:root.programmes.items.filter(p=>p.statut!=='termine'&&root.programmes.mouvements.some(m=>m.source===p.id&&m.destination==='principal'&&m.statut==='prevu'&&m.certain&&m.dateISO<=finISO)).flatMap(p=>diagnosticProgramme(root.programmes,p,root.soldeActuel,referenceISO,undefined,finISO).restitutionsARevoir.map(m=>({...m,programmeId:p.id,titre:p.titre}))).sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.programmeId.localeCompare(b.programmeId)||a.mouvementId.localeCompare(b.mouvementId));
 for(const m of restitutionsARevoir)qualite.push(m.titre+' : restitution du '+m.dateISO+' à vérifier ; les fonds projetés ne couvrent pas '+m.manque.toLocaleString('fr-FR')+' FCFA du retour annoncé.');
 const aDesDonnees=!!mini||[root.charges,root.engagements,root.besoins,root.entrees,root.investissements,root.epargnesRegulieres].some(a=>a.length>0);
 const complet=(mini?root.diagnosticMini?.projectionComplete!==false:nonDates.length===0)&&aDesDonnees&&!restitutionsARevoir.length;if(!aDesDonnees)qualite.push('Déclarez vos informations pour commencer le diagnostic.');
 const revenu=mini?null:prochaineEntreeCertaine(root.entrees,referenceISO,decaler(referenceISO,730),root);
 const horizon=mini?mini.finISO:revenu&&revenu<=decaler(referenceISO,92)?revenu:decaler(referenceISO,92);
 const dTenue=mini?(root.diagnosticMini||diagnostic):construireDiagnostic({...data,charges:[...data.charges,...impayes.map(e=>({id:'impaye:'+e.cle,libelle:e.libelle+' · impayé',montant:horsCoffre(root,e).reste,type:'Fixe' as const,periode:'Ponctuel',dateSpecifique:referenceISO}))]},dateLocale(referenceISO),dateLocale(horizon));
 const risque=analyserImprevus(root,diagnostic,referenceISO,finISO);
 const risqueCourt=horizon===finISO?risque:analyserImprevus(root,dTenue,referenceISO,horizon);
 const prudent=risqueCourt.scenarios.find(s=>s.nom==='Prudent');
 const premiere=dTenue.dateRisqueMini||(dTenue.soldeInitial<0?referenceISO:dTenue.serie.find(j=>j.solde<0)?.iso)||null;
 const tenueEtat:EtatResultat=premiere?'risque':!complet?'incomplet':prudent&&prudent.soldeMinimum<0?'fragile':'couvert';
 const santeEtat=etatDiagnostic(diagnostic,complet);
 // Une cotisation ou une épargne à verser sort du courant : elle est aussi à payer.
 const versements=mini?[]:diagnostic.serie.filter(j=>j.iso>=referenceISO&&j.iso<=finISO).flatMap(j=>j.details.flatMap((d,n)=>d.type==='investissement'||d.type==='epargne'?[{cle:'versement:'+j.iso+':'+n,dateISO:j.iso,libelle:d.libelle,montant:d.montant,type:d.type as 'investissement'|'epargne'}]:[]));
 const resteDu=arrondi(echeances.filter(e=>!e.dateInactive&&(e.dateISO>=referenceISO||impayes.includes(e))).reduce((n,e)=>n+e.reste,0)+versements.reduce((n,v)=>n+v.montant,0)),economies=arrondi(echeances.reduce((n,e)=>n+e.economie,0)+economiesBudgets(root,startHistorique,finISO).reduce((n,e)=>n+e.montant,0));
 const planEtat:EtatResultat=santeEtat==='risque'?'risque':impayes.length||santeEtat==='fragile'?'fragile':!complet?'incomplet':'couvert';
 const jourRisque=diagnostic.serie.find(j=>j.solde<0),causes=(jourRisque?.details||[]).filter(d=>d.type!=='entree').sort((a,b)=>b.montant-a.montant).slice(0,3).map(d=>({libelle:d.libelle,montant:d.montant,dateISO:jourRisque!.iso}));
 // Le Focus dépend de l'horizon choisi ; la tenue court terme est conservée séparément.
 const dateAnalyse=diagnostic.dateRisqueMini||(diagnostic.soldeInitial<0?referenceISO:diagnostic.serie.find(j=>j.solde<0)?.iso)||null;
 const analyseEtat:EtatResultat=dateAnalyse?'risque':!complet?'incomplet':risque.scenarios.some(s=>s.nom==='Prudent'&&s.soldeMinimum<0)?'fragile':santeEtat;
 const manquePremier=dateAnalyse?Math.max(0,-(dateAnalyse===referenceISO&&diagnostic.soldeInitial<0?diagnostic.soldeInitial:diagnostic.serie.find(j=>j.iso===dateAnalyse)?.solde||0)):0;
 return {referenceISO,finISO,restitutionsARevoir,analyse:{etat:analyseEtat,dateRisqueISO:dateAnalyse,manquePremier,manque:Math.max(0,-diagnostic.soldeMin,diagnostic.manqueMini||0),soldeMinimum:diagnostic.soldeMin,conclusion:dateAnalyse?'Une difficulté est prévue':restitutionsARevoir.length?'Retour de projet à vérifier':!complet?'Diagnostic à compléter':analyseEtat==='fragile'?'Marge à renforcer':'Engagements couverts selon le plan'},perimetre:mini?mini.titre:'Mon F4',diagnostic,tenue:{etat:tenueEtat,conclusion:premiere?'Risque de rupture le '+premiere:!complet?'Diagnostic à compléter':prudent&&prudent.soldeMinimum<0?'Plan couvert, marge fragile face aux imprévus':'Vous pouvez tenir selon votre plan',horizonISO:horizon,revenuConnu:!!revenu&&horizon===revenu,soldeMinimum:dTenue.soldeMin,dateRisqueISO:premiere,manque:Math.max(0,-dTenue.soldeMin,dTenue.manqueMini||0)},sante:{etat:santeEtat,conclusion:santeEtat==='risque'?'Une difficulté apparaît dans la période':santeEtat==='incomplet'?'Des informations restent à préciser':santeEtat==='fragile'?'Marge financière à renforcer':'Période couverte selon le plan'},imprevus:risque,plan:{etat:planEtat,conclusion:impayes.length?impayes.length+' échéance(s) restent à traiter'+(aVerifier.length?' · '+aVerifier.length+' à vérifier':''):planEtat==='risque'?'Certaines échéances sont compromises':planEtat==='fragile'?'Écarts à surveiller':planEtat==='incomplet'?'Plan à compléter':'Obligations couvertes sur les informations datées',echeances,versements,resteDu,impayesEcheances:impayes,impayes:arrondi(impayes.reduce((n,e)=>n+e.reste,0)),economies,reports:echeances.filter(e=>e.statut==='reportee').length,payes:arrondi(echeances.reduce((n,e)=>n+e.paye,0))},causes,action:impayes.length?'Traiter les échéances impayées':premiere?'Ajuster les dépenses avant la difficulté':restitutionsARevoir.length?'Vérifier les fonds du projet':!complet?'Compléter les dates du plan':prudent&&prudent.soldeMinimum<0?'Renforcer la marge contre les imprévus':'Suivre les prochaines échéances',qualite};
}
export function simulerDepense(root:Source,montant:number,finISO:string,referenceISO=jourISO()) {const avant=calculerResultats(root,finISO,referenceISO),apres=calculerResultats({...root,soldeActuel:arrondi(root.soldeActuel-montant)},finISO,referenceISO);return {avant,apres,significative:impactSignificatif(avant,apres)};}

export function simulerCommande(root:Source,commande:CommandeFinanciere,finISO:string,referenceISO=jourISO()){const avant=calculerResultats(root,finISO,referenceISO),proposition={...root,...appliquerCommandeFinanciere(root,commande)},apres=calculerResultats(proposition,finISO,referenceISO);return {avant,apres,significative:impactSignificatif(avant,apres)};}

/** Adaptateur des anciens écrans : calcul depuis le solde actuel, jamais depuis un passé reconstruit. */
export function projectionCommune(root:AppStore,data:EntreesDiagnostic,_debut:Date,fin:Date):Diagnostic {return calculerResultats({...root,...data,soldeActuel:data.soldeInitial},jourISO(fin)).diagnostic;}

/** Seuls un risque nouveau, avancé ou aggravé interrompent une opération ordinaire. */
export function impactSignificatif(avant:ResultatsFinanciers,apres:ResultatsFinanciers):boolean{
 const a=avant.analyse,b=apres.analyse;
 return !!b.dateRisqueISO&&(!a.dateRisqueISO||b.dateRisqueISO<a.dateRisqueISO||b.manque>a.manque+.005||b.manquePremier>a.manquePremier+.005||apres.diagnostic.serie.filter(j=>j.solde<0).length>avant.diagnostic.serie.filter(j=>j.solde<0).length);
}
