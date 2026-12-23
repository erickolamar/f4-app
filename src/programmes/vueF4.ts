import {partPropre} from './finance';
import {montantLie} from '../domain/resultatsTypes';
import {resoudreHorizon} from '../domain/horizon';
import {registreVide} from '../domain/resultatsTypes';
import type {AppStore,Charge,Engagement,Besoin,EntreeFinanciere} from '../store/useAppStore';
import type {CommandeProgramme,LigneProgramme,Programme} from './types';
import {fondsProgramme,jourISO,programmesVides,dateValide,occurrencesProgramme} from './finance';
import {bornesPeriode,type PeriodeVue} from '../domain/periode';
import {diagnosticProgramme} from './projection';
const uid=()=> 'contexte-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
export function ligneDepuisF4(p:Programme,rubrique:NonNullable<LigneProgramme['rubrique']>,config:Charge|Engagement|Besoin|EntreeFinanciere):LigneProgramme {
 const c=config as Charge,e=config as Engagement,b=config as Besoin,en=config as EntreeFinanciere;
 const dateISO=rubrique==='charge'?(c.periode==='Ponctuel'?c.dateSpecifique:c.dateDebut?.slice(0,10)||p.debutISO):rubrique==='engagement'?(e.echelonne?e.echeances?.map(x=>x.date.slice(0,10)).sort()[0]:e.datePrevueRemb?.slice(0,10)):rubrique==='besoin'?b.datePrevue?.slice(0,10):en.periode==='Mensuel'?p.debutISO:en.dateSpecifique?.slice(0,10);
 return {id:config.id,programmeId:p.id,libelle:config.libelle,montant:config.montant,nature:rubrique==='entree'?'entree':'depense',dateISO,frequence:(rubrique==='charge'?c.periode:rubrique==='entree'?en.periode:'Ponctuel') as LigneProgramme['frequence'],payeur:'programme',certain:rubrique!=='entree'||en.certain!==false,categorie:c.categorie,rubrique,configuration:config};
}
/** Les écrans F4 lisent une vue du projet. Aucun mutateur personnel n'est exposé. */
export function creerVueF4(root:AppStore,p:Programme,onErreur:(message:string)=>void,ouvrirOperation:(ligneId?:string,dateISO?:string)=>void):AppStore {
 const lignes=root.programmes.lignes.filter(l=>l.programmeId===p.id&&!l.annulee);
 const effectives=root.programmes.operations.filter(o=>o.programmeId===p.id&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id));
 const donnees=(l:LigneProgramme):any=>l.configuration?{...l.configuration}:{id:l.id,libelle:l.libelle,montant:l.montant,type:'Fixe',periode:l.frequence,dateSpecifique:l.dateISO,dateDebut:l.dateISO,jourDuMois:l.dateISO?Number(l.dateISO.slice(-2)):undefined,categorie:l.categorie,certain:l.certain};
 const charges=lignes.filter(l=>l.nature==='depense'&&(!l.rubrique||l.rubrique==='charge')).map(l=>{
  const cfg=donnees(l) as Charge;
  const avance=occurrencesProgramme(root.programmes,p).filter(o=>o.ligne.id===l.id&&o.paye>0).map(o=>({date:o.dateISO,montant:o.soldee?o.prevu:o.paye}));
  return {...cfg,avances:[...(cfg.avances||[]),...avance]};
 });
 const engagements=lignes.filter(l=>l.rubrique==='engagement').map(l=>donnees(l) as Engagement);
 const besoins=lignes.filter(l=>l.rubrique==='besoin').map(l=>donnees(l) as Besoin);
 const entrees=lignes.filter(l=>l.nature==='entree').map(l=>donnees(l) as EntreeFinanciere);
 const envoyer=(c:CommandeProgramme)=>{try{root.executerProgramme(c);return true;}catch(e){onErreur((e as Error).message);return false;}};
 const sauver=(rubrique:NonNullable<LigneProgramme['rubrique']>,id:string|undefined,config:any)=>{
  const avant=id?lignes.find(l=>l.id===id):undefined;
  const cfg={...(avant?donnees(avant):{}),...config,id:id||uid()};
  // Les avances affichées viennent des opérations réelles, jamais de la saisie.
  if(avant&&rubrique==='charge')cfg.avances=(avant.configuration as Charge|undefined)?.avances;
  const ligne=ligneDepuisF4(p,rubrique,cfg);if(avant)ligne.payeur=avant.payeur;
  envoyer({id:uid(),programmeId:p.id,type:'ligne',ligne});
 };
 const supprimer=(id:string)=>envoyer({id:uid(),programmeId:p.id,type:'supprimer_ligne',ligneId:id});
 const diagnostiquer=(scenario?:Charge[],finISO?:string,referenceISO?:string)=>{
  const ns=scenario?{...root.programmes,lignes:root.programmes.lignes.map(l=>{const c=scenario.find(c=>c.id===l.id);return c?{...ligneDepuisF4(p,'charge',{...c,avances:(l.configuration as Charge|undefined)?.avances}),payeur:l.payeur}:l;})}:root.programmes;
  const d=diagnosticProgramme(ns,p,root.soldeActuel,referenceISO,root,finISO);
  return {...d,isf:d.isf??0,ressourcesMini:d.ressources,verdictMini:d.verdict,dateRisqueMini:d.dateRisque,manqueMini:d.manque,budgetMini:p.budget,depensesMini:d.depense,isfCalculable:d.isf!==null,projectionComplete:d.complet};
 };
 const bloquer=()=>{onErreur('Cette action personnelle n’est pas disponible dans ce projet.');};
 const vue={...root} as AppStore;
 for(const cle of Object.keys(vue))if(typeof (vue as any)[cle]==='function')(vue as any)[cle]=bloquer;
 Object.assign(vue,{
  contexteMini:{id:p.id,titre:p.titre,debutISO:p.debutISO,finISO:p.finISO},diagnosticMini:diagnostiquer(undefined,p.finISO),simulerMini:(charges:Charge[])=>diagnostiquer(charges,resoudreHorizon(root.horizonsMini?.[p.id],jourISO(),p.finISO)),diagnosticMiniPourHorizon:(finISO:string,referenceISO?:string)=>diagnostiquer(undefined,finISO,referenceISO),
  executerFinancier:(c:import('../domain/resultatsTypes').CommandeFinanciere)=>{if(c.type==='observer'){root.executerProgramme({id:c.id,programmeId:p.id,type:'observer',debutISO:c.debutISO,finISO:c.finISO,now:c.now});}else bloquer();},
  suiviFinancier:{...registreVide(),observation:p.observation,decisions:occurrencesProgramme(root.programmes,p).filter(o=>o.ligne.nature==='depense'&&o.soldee&&o.paye<o.prevu).map(o=>({id:o.ligne.id+'|'+o.dateISO,source:{type:o.ligne.rubrique==='engagement'?'engagement':o.ligne.rubrique==='besoin'?'besoin':'charge',id:o.ligne.id,dateISO:o.dateISO},type:'soldee',dateHeure:effectives.filter(a=>a.ligneId===o.ligne.id&&a.occurrenceISO===o.dateISO&&a.soldeOccurrence).slice(-1)[0]?.createdAt||'',montantAvant:o.prevu,montantPaye:o.paye,economieConfirmee:o.prevu-o.paye,motif:'Reste confirmé non dû dans le projet'}))},horizonResultats:root.horizonsMini?.[p.id],setHorizonResultats:(horizon:NonNullable<AppStore['horizonResultats']>)=>root.setHorizonMini(p.id,horizon),
  echeancesMini:occurrencesProgramme(root.programmes,p).filter(o=>o.ligne.nature==='depense').map(o=>({cle:o.ligne.id+'|'+o.dateISO,source:{type:o.ligne.rubrique==='engagement'?'engagement':o.ligne.rubrique==='besoin'?'besoin':'charge',id:o.ligne.id,dateISO:o.dateISO},dateISO:o.dateISO,dateInitialeISO:o.dateISO,libelle:o.ligne.libelle,prevu:o.prevu,paye:o.paye,reste:o.reste,economie:o.soldee?Math.max(0,o.prevu-o.paye):0,statut:o.soldee?'soldee':o.reste===0?'reglee':o.dateISO<jourISO()?'impayee':o.paye>0?'partielle':'a_venir',imprevuOrigine:!!(o.ligne.configuration as Charge|undefined)?.imprevuOrigine,verification:o.ligne.verifications?.find(v=>v.dateISO===o.dateISO)?.etat||(o.dateISO<jourISO()&&!o.paye?'a_verifier':undefined)})),
  programmes:programmesVides(),charges,engagements,besoins,entrees,soldeActuel:fondsProgramme(root.programmes,p.id),
  epargne:{solde:0,transferts:[]},investissements:[],epargnesRegulieres:[],ecartsNonJustifies:[],reglements:effectives.filter(o=>o.nature==='depense').flatMap(o=>o.avancerSurplus?(o.qualificationInitiale?.affectations||[]).map((a,i)=>({id:i?o.id+'-avance-'+a.source.dateISO:o.id,chargeId:a.source.id,libelle:o.libelle,dateISO:a.source.dateISO,montant:a.montant,regleLe:o.createdAt})):[{id:o.id,chargeId:o.ligneId||'',libelle:o.libelle,dateISO:o.occurrenceISO||o.dateISO,montant:partPropre(o),regleLe:o.createdAt}]).concat(effectives.flatMap(o=>(o.liaisons||[]).map((l,i)=>({id:o.id+'-avance-lien-'+i,chargeId:l.source.id,libelle:o.libelle,dateISO:l.source.dateISO,montant:l.montant,regleLe:o.createdAt})))),
  journal:root.journal.filter(j=>root.programmes.evenements.some(e=>e.programmeId===p.id&&e.id===j.id)),
  validations:effectives.filter(o=>o.nature==='depense').map(o=>({id:o.id,qualificationInitiale:o.qualificationInitiale,qualificationCourante:o.qualificationCourante,liaisons:o.liaisons,affectations:o.qualificationInitiale&&[...o.qualificationInitiale.affectations.filter(a=>!(o.liaisons||[]).some(l=>l.apart&&l.source.id===a.source.id&&l.source.dateISO===a.source.dateISO)).map(a=>({source:a.source,montant:a.montant})),...(o.liaisons||[]).map(l=>({source:l.source,montant:l.montant,lien:true}))],occurrenceISO:o.occurrenceISO,correctionDe:o.correctionDe,operationProgrammeId:o.id,date:o.dateISO,chargeId:o.ligneId||'',libelle:o.libelle,montantPrevu:o.qualificationInitiale?.affectations[0]?.plafond??(lignes.find(l=>l.id===o.ligneId)?.montant||0),montantReel:o.montant,imprévu:o.imprevuOrigine})),
  imprevus:effectives.filter(o=>o.nature==='depense'&&o.imprevuOrigine).map(o=>({id:o.id,date:o.dateISO,libelle:o.libelle,montant:o.montant-montantLie(o.liaisons)})),ajustementsSolde:[],impayesIgnores:[],
  previsionsMini:(vue:PeriodeVue,reference:Date)=>{const bornes=bornesPeriode(vue,reference),debutISO=jourISO(bornes.debut),finISO=jourISO(bornes.fin);const items=occurrencesProgramme(root.programmes,p).filter(o=>o.ligne.nature==='depense'&&o.reste>0&&o.dateISO>=debutISO&&o.dateISO<=finISO).map(o=>({dateISO:o.dateISO,libelle:o.ligne.libelle,montant:o.reste,type:(o.ligne.rubrique==='engagement'?'engagement':o.ligne.rubrique==='besoin'?'besoin':'charge') as 'charge'|'besoin'|'engagement',chargeId:o.ligne.rubrique==='engagement'||o.ligne.rubrique==='besoin'?undefined:o.ligne.id,sourceId:o.ligne.id}));return {debutISO,finISO,items,total:items.reduce((n,o)=>n+o.montant,0)};},
  ouvrirOperationMini:ouvrirOperation,
  enregistrerOperationMini:(libelle:string,montant:number,dateISO:string)=>{
   const l=lignes.find(l=>l.nature==='depense'&&l.libelle.toLowerCase()===libelle.toLowerCase());
   const occurrence=l?occurrencesProgramme(root.programmes,p).find(o=>o.ligne.id===l.id&&o.dateISO===dateISO&&o.reste>0):undefined;
   envoyer({id:uid(),programmeId:p.id,type:'operation',operation:{libelle,montant,dateISO,nature:'depense',compte:occurrence?.ligne.payeur||'programme',ligneId:occurrence?.ligne.id,occurrenceISO:occurrence?.dateISO,imprevuOrigine:!occurrence,soldeOccurrence:false}});
  },
  integrerPrevision:(id:string)=>{const l=lignes.find(l=>l.id===id);if(!l)throw Error('Prévision introuvable.');envoyer({id:uid(),programmeId:p.id,type:'ligne',ligne:{...l,planification:{etat:'confirmee'},configuration:l.configuration?{...l.configuration,planification:{etat:'confirmee'}}:undefined}});},
  addCharge:(c:any)=>sauver('charge',undefined,c),updateCharge:(id:string,c:any)=>sauver('charge',id,c),deleteCharge:supprimer,
  addEngagement:(c:any)=>sauver('engagement',undefined,c),updateEngagement:(id:string,c:any)=>sauver('engagement',id,c),deleteEngagement:supprimer,
  addBesoin:(c:any)=>sauver('besoin',undefined,c),updateBesoin:(id:string,c:any)=>sauver('besoin',id,c),deleteBesoin:supprimer,
  addEntree:(c:any)=>sauver('entree',undefined,c),updateEntree:(id:string,c:any)=>sauver('entree',id,c),deleteEntree:supprimer,
  setOnboardingDone:()=>{if(p.statut==='brouillon')envoyer({id:uid(),programmeId:p.id,type:'statut',statut:'planifie'});},
 });
 return vue;
}
