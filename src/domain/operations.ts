import {dateEngagement} from './resteDu';
import {configurationEntreePourDate,entreeApplicable} from './versionsFinancieres';
import {synchroniserComptes} from './comptes';
import {compteSourcePourDate} from './affectationComptes';
import {bornesBudget,preparerClotureBudget,type ChargeBudget} from './budgets';
import {paiementsBudgets} from './budgetsFinanciers';
import {compteEpargneMobilisation,disponibleEpargneCompte} from './ressourcesCorrection';
import type {AppStore,Charge,Engagement,Besoin,ValidationSuivi} from '../store/useAppStore';
import type {CommandeFinanciere,LiaisonPaiement,ReferenceEcheance} from './resultatsTypes';
import {montantLie,normaliserRegistre} from './resultatsTypes';
import {chargeEstApplicableLeJour,getMontantChargePourDate} from './charges';
import {dateLocale} from '../programmes/finance';
import {montantInitialSource,etatEcheance,cleEcheance,configurationChargePourDate,resteSource} from './echeances';
import {arrondi,dateValide,jourISO,montantValide,programmePourSource} from '../programmes/finance';
import type {QualificationPaiement} from './ecarts';
function exige(ok:unknown,message:string):asserts ok {if(!ok)throw Error(message);}
/** Raison écrite au journal quand une liste retire tout le paiement du jour. */
export const MOTIF_RETRAIT_LISTE='Paiement retiré depuis la liste';
const posteExiste=(root:AppStore,s:ReferenceEcheance)=>(s.type==='charge'?root.charges:s.type==='besoin'?root.besoins:root.engagements).some(x=>x.id===s.id);
/** Les liaisons ne dépassent jamais le montant de l’opération. */
export function limiterLiaisons(liaisons:LiaisonPaiement[]|undefined,montant:number):LiaisonPaiement[]{
 let reste=montant;return (liaisons||[]).flatMap(l=>{const m=arrondi(Math.min(l.montant,reste));if(!(m>0))return [];reste=arrondi(reste-m);return [{...l,montant:m}];});
}
/** Le montant d’un paiement déjà fait suit sa liste : même référence, même date, une seule écriture de la différence. */
export function ajusterPaiement(root:AppStore,c:{id:string;now?:string;paiementId:string;montant:number;source?:ReferenceEcheance;liaisons?:LiaisonPaiement[];soldeOccurrence?:boolean;libelle?:string}):Partial<AppStore>{
 if(root.suiviFinancier.commandes.includes(c.id))return {};
 const v=root.validations.find(v=>v.id===c.paiementId&&!v.annulePar&&!v.annulationDe&&!v.programmeId);
 exige(v&&!v.rapprochementId,'Ce paiement ne peut plus suivre sa liste. Corrigez-le depuis sa fiche.');
 if(!(c.montant>0))return appliquerCommandeFinanciere(root,{id:c.id,now:c.now,type:'annuler_paiement',validationId:v.id,motif:MOTIF_RETRAIT_LISTE});
 const now=c.now||new Date().toISOString(),retrait=c.id+'-retrait',ancienne=v.typeSource&&v.occurrenceISO?{type:v.typeSource,id:v.typeSource==='charge'?v.chargeId:v.chargeId.slice(v.typeSource.length+1),dateISO:v.occurrenceISO}:undefined,source=c.source||(ancienne&&posteExiste(root,ancienne)?ancienne:undefined);
 const soldee=c.soldeOccurrence??root.suiviFinancier.decisions.some(d=>d.id===v.id&&!d.annulePar&&d.type==='soldee'),avance=!soldee&&!!ancienne&&(v.affectations||[]).some(a=>!a.lien&&cleEcheance(a.source)!==cleEcheance(ancienne));
 const a={...root,...appliquerCommandeFinanciere(root,{id:retrait,now,type:'annuler_paiement',validationId:v.id,motif:'Suivi de la liste'})};
 const sans:AppStore={...a,validations:a.validations.filter(x=>x.id!==v.id&&x.id!==retrait),journal:root.journal,suiviFinancier:{...a.suiviFinancier,commandes:root.suiviFinancier.commandes.filter(x=>x!==v.id),decisions:a.suiviFinancier.decisions.filter(d=>d.id!==v.id)}};
 // Une échéance déjà réglée par d’autres paiements ne reçoit rien de plus : cette part reste une dépense sans prévision.
 const due=source&&resteSource(sans,source)>0?source:undefined;
 const libelle=c.libelle?.trim()||v.libelle,b={...sans,...appliquerOperationComptes(sans,{id:v.id,now,type:'payer',compteId:v.compteGestionId,libelle,montant:c.montant,dateISO:v.date,source:due,soldeOccurrence:soldee&&!!due,avancerSurplus:avance&&!!due,liaisons:c.liaisons,pret:retourDe(root,v.id),du:duDe(root,v.id)},v.compteGestionId)};
 const plafonds=new Map((v.qualificationInitiale?.affectations||[]).map(x=>[cleEcheance(x.source),x.plafond]));
 const {contexteMini:_m,...final}=b;void _m;
 return {soldeActuel:final.soldeActuel,entrees:final.entrees,charges:final.charges,engagements:final.engagements,besoins:final.besoins,reglements:final.reglements,imprevus:final.imprevus,
  suiviFinancier:{...final.suiviFinancier,commandes:[...final.suiviFinancier.commandes,c.id]},
  // L’opération garde sa place dans l’ordre des paiements : les dépassements restent attribués au même.
  validations:root.validations.map(x=>x.id!==v.id?x:{...final.validations.find(y=>y.id===v.id)!,...(v.correctionDe?{correctionDe:v.correctionDe}:{}),qualificationInitiale:(q=>q&&{...q,dateDecision:v.qualificationInitiale?.dateDecision||q.dateDecision,affectations:q.affectations.map(x=>({...x,plafond:plafonds.get(cleEcheance(x.source))??x.plafond}))})(final.validations.find(y=>y.id===v.id)!.qualificationInitiale)}),
  ...(root.comptabilite&&final.comptabilite?{comptabilite:regrouperEcritures(root.comptabilite,final.comptabilite,c.id,v.id,now)}:{}),
  journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'validation',libelle,ancienneValeur:{montant:v.montantReel,solde:root.soldeActuel},nouvelleValeur:{type:'ajuster_paiement',paiementId:v.id,montant:c.montant},differenceEstimee:arrondi(final.soldeActuel-root.soldeActuel),commentaire:'Liste mise à jour : seule la différence est comptée.'}]};
}
/** Un retrait suivi d’un nouveau montant devient une seule écriture par compte. */
export function regrouperEcritures(avant:NonNullable<AppStore['comptabilite']>,apres:NonNullable<AppStore['comptabilite']>,id:string,operationId:string,now:string){
 const parCompte=new Map<string,typeof apres.ecritures[number]>();
 for(const e of apres.ecritures.slice(avant.ecritures.length)){const cle=e.compteId,x=parCompte.get(cle);parCompte.set(cle,x?{...x,montant:arrondi(x.montant+e.montant)}:{...e,id:id+'-'+e.compteId,operationId,dateHeure:now});}
 return{...apres,ecritures:[...avant.ecritures,...[...parCompte.values()].filter(e=>e.montant)]};
}
/** Écriture atomique et rejouable : aucune simulation ne passe par cette fonction. */
export function appliquerCommandeFinanciere(root:AppStore,c:CommandeFinanciere):Partial<AppStore> {
 if(root.suiviFinancier.commandes.includes(c.id))return {};
 let travail=root;
 if(c.type==='payer'&&c.source){const t=root.suiviFinancier.traitementsEcheances?.find(t=>!t.annulePar&&t.action==='economie'&&cleEcheance(t.source)===cleEcheance(c.source!));
  if(t){travail={...root,charges:root.charges.map(x=>x.id===t.source.id?{...x,avances:(x.avances||[]).filter(a=>a.clotureId!==t.id)}:x),suiviFinancier:{...root.suiviFinancier,decisions:root.suiviFinancier.decisions.map(d=>d.id===t.id?{...d,annulePar:c.id}:d),traitementsEcheances:root.suiviFinancier.traitementsEcheances!.map(x=>x.id===t.id?{...x,annulePar:c.id}:x)},journal:[...root.journal,{id:c.id+'-reouverture',dateHeure:c.now||new Date().toISOString(),typeObjet:'validation',libelle:'Non-consommation à revoir · '+t.libelle,nouvelleValeur:{type:'rouvrir_non_consommation',traitementId:t.id,paiementId:c.id},differenceEstimee:0,commentaire:'Une saisie réelle postérieure remplace la non-consommation. Le bilan précédent reste conservé.'}]};}
 }
 return appliquerOperationComptes(travail,c);
}
function sourceEpargneCommande(root:AppStore,c:CommandeFinanciere){
 if(c.type==='annuler_encaissement'){
  const e=root.suiviFinancier.encaissements.find(e=>e.id===c.encaissementId);if(!e?.mobilisationEpargne)return undefined;
  return e.compteEpargneId||(root.comptabilite?.comptes.some(c=>c.id==='epargne-principale')?'epargne-principale':root.comptabilite?.epargneDefaut);
 }
 if(c.type==='encaisser'){
  const e=root.entrees.find(e=>e.id===c.entreeId),cfg=e&&c.occurrenceISO?configurationEntreePourDate(root,e,c.occurrenceISO):e;if(cfg?.financement?.nature==='epargne')return c.compteEpargneId||compteEpargneMobilisation(root,cfg);
 }
 return undefined;
}
const retourDe=(root:AppStore,id:string)=>{const e=root.entrees.find(e=>e.pret?.operationId===id);return e?{nom:e.pret!.nom,certain:e.certain!==false,retourISO:e.periode==='Ponctuel'?e.dateSpecifique:undefined}:undefined;};
const duDe=(root:AppStore,id:string)=>{const e=root.engagements.find(e=>e.id==='du-'+id);return e?{libelle:e.libelle,montant:e.montant,datePrevueRemb:e.datePrevueRemb}:undefined;};
/** L'autorisation d'un compte exclu vient uniquement d'une correction prouvée, jamais de la saisie. */
function appliquerOperationComptes(root:AppStore,c:CommandeFinanciere,compteHistorique?:string):Partial<AppStore> {
 const patch=executerCommande(root,c);if(!root.comptabilite||!Object.keys(patch).length||patch.comptabilite||root.contexteMini)return patch;
 const annulation=c.type==='annuler_paiement'||c.type==='annuler_encaissement';
 const origine=c.type==='annuler_paiement'?root.validations.find(v=>v.id===c.validationId)?.compteGestionId:c.type==='annuler_encaissement'?root.suiviFinancier.encaissements.find(e=>e.id===c.encaissementId)?.compteGestionId:undefined;
 let compteId=annulation?origine:c.compteId;
 if(!compteId&&('validationId' in c))compteId=root.validations.find(v=>v.id===c.validationId)?.compteGestionId;
 if(!compteId&&('encaissementId' in c))compteId=root.suiviFinancier.encaissements.find(e=>e.id===c.encaissementId)?.compteGestionId;
 if(!compteId&&c.type==='payer')compteId=compteSourcePourDate(root,c.source);
 if(!compteId&&c.type==='encaisser'&&c.entreeId)compteId=compteSourcePourDate(root,{type:'entree',id:c.entreeId,dateISO:c.occurrenceISO||c.dateISO});
 compteId=compteId||root.comptabilite.gestionDefaut;
 const compteEpargneId=sourceEpargneCommande(root,c);
 const resultat=synchroniserComptes(root,patch,{gestionId:compteId,epargneId:compteEpargneId,id:c.id,dateISO:'dateISO' in c?c.dateISO:undefined,now:c.now,autoriserHorsGestion:!!origine||!!compteHistorique&&compteHistorique===compteId});
 const effetSoldeGestion=arrondi((resultat.soldeActuel??root.soldeActuel)-root.soldeActuel);
 return {...resultat,
  ...(resultat.validations?{validations:resultat.validations.map(v=>!root.validations.some(a=>a.id===v.id)?{...v,compteGestionId:compteId,effetSoldeGestion}:v)}:{}),
  ...(resultat.epargne?{epargne:{...resultat.epargne,transferts:resultat.epargne.transferts.map(t=>t.id===c.id?{...t,effetSoldeGestion}:t)}}:{}),
  ...(resultat.suiviFinancier?{suiviFinancier:{...resultat.suiviFinancier,encaissements:resultat.suiviFinancier.encaissements.map(e=>!root.suiviFinancier.encaissements.some(a=>a.id===e.id)?{...e,compteGestionId:compteId,...(e.mobilisationEpargne?{compteEpargneId}:{}),effetSoldeGestion}:e)}}:{})
 };
}
function executerCommande(root:AppStore,c:CommandeFinanciere):Partial<AppStore> {
 const initial=normaliserRegistre(root.suiviFinancier);if(initial.commandes.includes(c.id))return {};
 exige(c.id,'Référence de l’opération manquante.');
 const registre={...initial,commandes:[...initial.commandes,c.id],decisions:initial.decisions.map(x=>({...x})),encaissements:initial.encaissements.map(x=>({...x}))};
 const now=c.now||new Date().toISOString(),today=jourISO(new Date(now));
 if(c.type==='cloturer_budget'){
  exige(!root.contexteMini&&!root.contexteRevision,'La clôture concerne le budget réel de votre F4 personnel.');
  exige(c.mode==='automatique'||c.mode==='validation','Mode de clôture invalide.');
  exige(dateValide(c.debutISO)&&dateValide(c.finISO)&&c.finISO<today,'La période du budget doit être terminée.');
  const cfg=configurationChargePourDate(root,c.chargeId,c.finISO);
  exige(cfg?.budget,'Budget introuvable à la fin de cette période.');
  const precedentes=initial.cloturesBudget?.filter(x=>x.chargeId===c.chargeId&&x.debutISO===c.debutISO&&x.finISO===c.finISO)||[];
  exige(c.mode!=='automatique'||cfg.budget.cloture==='automatique'&&!precedentes.length,'Cette clôture doit être vérifiée explicitement.');
  const cloture={...preparerClotureBudget(cfg as ChargeBudget,c,paiementsBudgets(root),today,c.id),configuration:JSON.parse(JSON.stringify(cfg)) as ChargeBudget,mode:c.mode};
  if(precedentes.slice(-1)[0]?.empreinte===cloture.empreinte)return {};
  registre.cloturesBudget=[...(initial.cloturesBudget||[]),cloture];
  return{suiviFinancier:registre,journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'validation',libelle:'Clôture du budget · '+cfg.libelle,nouvelleValeur:{...c,cloture},differenceEstimee:0,commentaire:'Bilan de l’enveloppe ; aucun crédit de trésorerie. Les versions précédentes restent conservées.'}]};
 }
 if(c.type==='corriger_encaissement'){
  const avant=initial.encaissements.find(e=>e.id===c.encaissementId&&!e.annulePar&&!e.annulationDe);
  exige(avant&&initial.commandes.includes(avant.id),'Réception active et preuve de crédit requises.');
  exige(c.motif.trim(),'Précisez le motif de correction.');
  const annulation=appliquerCommandeFinanciere(root,{id:c.id+'-annulation',now,type:'annuler_encaissement',encaissementId:avant.id,motif:c.motif});
  const intermediaire={...root,...annulation};
  const entreeId=c.horsPlan?undefined:c.entreeId||avant.entreeId;
  const nouveau=appliquerOperationComptes(intermediaire,{id:c.id+'-reception',now,type:'encaisser',compteId:c.compteId||avant.compteGestionId,compteEpargneId:c.compteEpargneId||avant.compteEpargneId,libelle:c.libelle,montant:c.montant,dateISO:c.dateISO,entreeId,occurrenceISO:entreeId?c.occurrenceISO||avant.occurrenceISO:undefined,soldeOccurrence:c.soldeOccurrence??avant.soldeOccurrence},avant.compteGestionId);
  return {...nouveau,suiviFinancier:{...nouveau.suiviFinancier!,commandes:[...nouveau.suiviFinancier!.commandes,c.id],encaissements:nouveau.suiviFinancier!.encaissements.map(e=>e.id===c.id+'-reception'?{...e,correctionDe:avant.id}:e)},journal:[...nouveau.journal!,{id:c.id,dateHeure:now,typeObjet:'validation',libelle:'Modification de la réception · '+c.libelle,ancienneValeur:avant,nouvelleValeur:{...c,receptionId:c.id+'-reception'},commentaire:'Correction atomique par contre-écriture ; variation nette seulement.'}]};
 }
 if(c.type==='corriger_paiement'){
  const avant=root.validations.find(v=>v.id===c.validationId);
  exige(avant&&!avant.annulePar&&!avant.annulationDe&&!avant.programmeId,'Paiement actif introuvable.');
  exige(c.motif.trim(),'Précisez le motif de correction.');
  const source=c.horsPlan?undefined:c.source||(avant.typeSource&&avant.occurrenceISO?{type:avant.typeSource,id:avant.typeSource==='charge'?avant.chargeId:avant.chargeId.slice(avant.typeSource.length+1),dateISO:avant.occurrenceISO}:undefined);
  const annulation=appliquerCommandeFinanciere(root,{id:c.id+'-annulation',now,type:'annuler_paiement',validationId:avant.id,motif:c.motif});
  const intermediaire={...root,...annulation};
  const soldee=c.soldeOccurrence??initial.decisions.some(d=>d.id===avant.id&&!d.annulePar&&d.type==='soldee');
  const avance=c.avancerSurplus??!!avant.affectations?.some(a=>!a.lien&&source&&cleEcheance(a.source)!==cleEcheance(source));
  const nouveau=appliquerOperationComptes(intermediaire,{id:c.id+'-paiement',now,type:'payer',compteId:c.compteId||avant.compteGestionId,pret:retourDe(root,avant.id),du:duDe(root,avant.id),libelle:c.libelle,montant:c.montant,dateISO:c.dateISO,source,soldeOccurrence:soldee,avancerSurplus:avance,liaisons:limiterLiaisons(avant.liaisons,c.montant)},avant.compteGestionId);
  const memeSource=source&&avant.qualificationInitiale?.affectations.find(a=>cleEcheance(a.source)===cleEcheance(source));
  const validations=nouveau.validations!.map(v=>v.id!==c.id+'-paiement'?v:{...v,correctionDe:avant.id,qualificationCourante:!c.source&&!c.horsPlan&&avant.qualificationCourante?{...avant.qualificationCourante,dateDecision:now,affectations:avant.qualificationCourante.affectations.map(a=>({...a,montant:c.montant}))}:undefined,qualificationInitiale:memeSource&&v.qualificationInitiale?{...v.qualificationInitiale,affectations:v.qualificationInitiale.affectations.map(a=>({...a,plafond:avant.qualificationInitiale!.affectations.find(x=>cleEcheance(x.source)===cleEcheance(a.source))?.plafond??a.plafond}))}:v.qualificationInitiale});
  return {...nouveau,validations,suiviFinancier:{...nouveau.suiviFinancier!,commandes:[...nouveau.suiviFinancier!.commandes,c.id]},journal:[...nouveau.journal!,{id:c.id,dateHeure:now,typeObjet:'validation',libelle:'Modification du paiement · '+c.libelle,ancienneValeur:avant,nouvelleValeur:{...c,paiementId:c.id+'-paiement'},commentaire:'Résumé de correction : les contre-écritures portent la variation du solde.'}]};
 }
 let epargne=root.epargne;
 let solde=root.soldeActuel,charges=root.charges,engagements=root.engagements,besoins=root.besoins,entrees=root.entrees,validations=[...root.validations],reglements=[...root.reglements],imprevus=[...root.imprevus];
 const objet=(s:ReferenceEcheance)=>s.type==='charge'?charges.find(x=>x.id===s.id):s.type==='besoin'?besoins.find(x=>x.id===s.id):engagements.find(x=>x.id===s.id);
 const repartir=(echeances:NonNullable<Charge['echeances']>,date:string,montant:number)=>{
  let restant=Math.abs(montant);const sens=montant>=0?1:-1;
  return echeances.map(e=>{if(e.date.slice(0,10)!==date||restant<=0)return e;const initial=e.montantInitial??e.montant;const disponible=sens>0?(e.payee?0:e.montant):Math.max(0,initial-e.montant);const part=Math.min(restant,disponible);restant=arrondi(restant-part);const du=arrondi(e.montant-sens*part);return {...e,montantInitial:initial,montant:du,payee:du<=0};});
 };
 const credit=(s:ReferenceEcheance,montant:number)=>{
  if(s.type==='charge')charges=charges.map(x=>x.id!==s.id?x:x.echelonne?{...x,echeances:repartir(x.echeances||[],s.dateISO,montant)}:{...x,avances:[...(x.avances||[]),{date:s.dateISO,montant}]});
  else if(s.type==='engagement')engagements=engagements.map(x=>x.id!==s.id?x:x.echelonne?{...x,echeances:repartir(x.echeances||[],s.dateISO,montant)}:{...x,montantInitial:x.montantInitial??x.montant,montant:Math.max(0,arrondi(x.montant-montant))});
  else besoins=besoins.map(x=>x.id!==s.id?x:{...x,montantInitial:x.montantInitial??x.montant,montant:Math.max(0,arrondi(x.montant-montant)),realise:x.montant-montant<=0});
 };
 const verifierSource=(s:ReferenceEcheance)=>{exige(dateValide(s.dateISO)&&objet(s),'Échéance introuvable ou date invalide.');exige(s.type!=='charge'||!configurationChargePourDate(root,s.id,s.dateISO)?.budget,'Un budget ne crée pas de dette quotidienne. Ouvrez sa fiche pour ajuster l’enveloppe.');exige(!programmePourSource(root.programmes,s.type,s.id,s.dateISO),'Cette ligne finance une Mini-F4. Ouvrez son détail pour affecter les fonds.');if(s.type==='charge'){const charge=configurationChargePourDate({...root,charges},s.id,s.dateISO)!;exige(charge.echelonne?charge.echeances?.some(e=>e.date.slice(0,10)===s.dateISO):chargeEstApplicableLeJour(charge,dateLocale(s.dateISO)),'Cette charge n’a pas d’échéance à cette date.');}else if(s.type==='engagement'){const e=engagements.find(x=>x.id===s.id)!;exige(e.echelonne?e.echeances?.some(x=>x.date.slice(0,10)===s.dateISO):dateEngagement(root,e)?.slice(0,10)===s.dateISO,'Date de l’engagement incorrecte.');}else exige((besoins.find(x=>x.id===s.id)?.datePrevue?.slice(0,10)===s.dateISO||!besoins.find(x=>x.id===s.id)?.datePrevue),'Date du besoin incorrecte.');const montant=montantInitialSource(root,s),etat=etatEcheance(root,s,objet(s)!.libelle,montant,today);exige(montant>0&&etat.reste>0,'Cette échéance est déjà réglée, soldée ou annulée.');const o=objet(s)!;const residuel='echelonne' in o&&o.echelonne?(o.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO&&!e.payee).reduce((n,e)=>n+e.montant,0):s.type==='charge'?getMontantChargePourDate(o as Charge,dateLocale(s.dateISO)):o.montant;if(residuel>etat.reste)credit(s,arrondi(residuel-etat.reste));return etat;};
 /** Les lignes liées règlent leur propre prévision, dans la limite de ce qui reste dû. Une prévision disparue garde seulement le lien. */
 const lier=()=>{
  const demandees=c.type==='payer'?limiterLiaisons(c.liaisons,c.montant):[],liaisons:LiaisonPaiement[]=[],affectationsLiees:{source:ReferenceEcheance;montant:number;lien:true}[]=[],budgetsLies:NonNullable<ValidationSuivi['liaisonsBudget']>=[],references:QualificationPaiement['affectations']=[];
  if(c.type==='payer')demandees.forEach((l,i)=>{
   exige(!c.source||cleEcheance(l.source)!==cleEcheance(c.source),'Une ligne ne peut pas être liée à sa propre dépense.');
   const cfg=l.source.type==='charge'?configurationChargePourDate(root,l.source.id,l.source.dateISO):undefined;let regle=0;
   if(cfg?.budget){const p=cfg.planification?.etat==='a_integrer'?null:bornesBudget(cfg as ChargeBudget,l.source.dateISO);
    if(p){regle=l.montant;budgetsLies.push({chargeId:cfg.id,...p,plafond:cfg.montant,montant:l.montant,utilisationISO:l.source.dateISO});references.push({source:{type:'charge',id:cfg.id,dateISO:p.debutISO},montant:l.montant,plafond:cfg.montant});}}
   else if(objet(l.source)){let reste=0;try{reste=verifierSource(l.source).reste;}catch{/* Déjà réglée ou retirée du plan : seul le lien reste. */}
    regle=Math.min(l.montant,reste);
    if(regle>0){credit(l.source,regle);affectationsLiees.push({source:l.source,montant:regle,lien:true});references.push({source:l.source,montant:l.montant,plafond:montantInitialSource(root,l.source)});
     reglements.push({id:c.id+'-avance-lien-'+i,chargeId:l.source.type==='charge'?l.source.id:l.source.type+':'+l.source.id,libelle:c.libelle,dateISO:l.source.dateISO,montant:regle,regleLe:now});}}
   liaisons.push({source:l.source,montant:l.montant,...(l.apart?{apart:true}:{}),regle});
  });
  // Tout le montant règle des dépenses prévues : ce n’est pas un imprévu, même sans prévision propre.
  return{liaisons,affectationsLiees,budgetsLies,references,couvert:c.type==='payer'&&!c.source&&montantLie(liaisons)>=c.montant,apart:c.type==='payer'&&c.source?arrondi(liaisons.reduce((n,l)=>n+(l.apart?l.montant:0),0)):0};
 };
 if(c.type==='traiter_echeance'){
  exige(c.source.dateISO<today&&c.motif.trim(),'Choisissez une échéance passée et précisez la décision.');
  exige(!initial.traitementsEcheances?.some(t=>!t.annulePar&&cleEcheance(t.source)===cleEcheance(c.source)),'Cette échéance a déjà été traitée.');
  const etat=verifierSource(c.source),poste=objet(c.source)!;
  if(c.action==='attente'){exige(c.source.type==='besoin','Seul un besoin peut rester à gérer sans date.');besoins=besoins.map(b=>b.id===c.source.id?{...b,montantInitial:b.montantInitial??b.montant,datePrevue:undefined}:b);}
  else{exige(c.source.type==='charge','Choisissez une charge.');exige(etat.paye===0,'Une échéance partiellement réglée reste due : vérifiez son reste avant de la transformer.');
   const cfg=configurationChargePourDate(root,c.source.id,c.source.dateISO)!;
   exige(c.action==='engagement'?cfg.type==='Fixe':cfg.type==='Variable','Décision incompatible avec le type de dépense.');
   credit(c.source,etat.reste);charges=charges.map(x=>x.id!==c.source.id?x:{...x,avances:x.avances?.map((a,i)=>i===x.avances!.length-1?{...a,clotureId:c.id}:a)});
   if(c.action==='engagement')engagements=[...engagements,{id:'engagement-'+c.id,libelle:poste.libelle,montant:etat.reste,montantInitial:etat.reste,datePrevueRemb:today,sourceEcheance:c.source,compteDefaut:cfg.compteDefaut}];
   registre.decisions.push({id:c.id,source:c.source,type:c.action==='engagement'?'reportee':'soldee',dateHeure:now,montantAvant:etat.reste,montantPaye:0,economieConfirmee:c.action==='economie'?etat.reste:0,nouvelleDateISO:c.action==='engagement'?today:undefined,motif:c.motif});
  }
  registre.traitementsEcheances=[...(initial.traitementsEcheances||[]),{id:c.id,source:c.source,action:c.action,dateHeure:now,libelle:poste.libelle,montantInitial:etat.prevu,engagementId:c.action==='engagement'?'engagement-'+c.id:undefined}];
 }else if(c.type==='verifier_echeance'){
  exige(c.source.type!=='charge'||!configurationChargePourDate(root,c.source.id,c.source.dateISO)?.budget,'Vérifiez le solde du budget ; ses utilisations ne sont pas des dettes quotidiennes.');
  exige(dateValide(c.source.dateISO)&&c.source.dateISO<=today,'Seules les échéances passées ou du jour peuvent être vérifiées.');const o=objet(c.source);exige(o,'Prévision introuvable.');if(c.etat==='non_consomme'){exige(etatEcheance(root,c.source,o.libelle,montantInitialSource(root,c.source),today).paye===0,'Un paiement partiel doit être soldé ou maintenu explicitement ; il ne devient pas une absence de consommation.');exige(c.source.type==='charge'&&(o as Charge).type==='Variable','Une obligation fixe ne peut pas être effacée par une non-consommation. Utilisez un report ou une décision explicite.');}registre.verifications=[...(initial.verifications||[]).filter(v=>cleEcheance(v.source)!==cleEcheance(c.source)),{source:c.source,etat:c.etat,dateHeure:now}];
 }else if(c.type==='planifier'){

  exige(c.libelle.trim()&&montantValide(c.montant)&&dateValide(c.dateISO)&&c.dateISO>=today,'Montant, libellé et date de prévision valides requis.');
  exige(!c.compteId||root.comptabilite?.comptes.some(a=>a.id===c.compteId&&a.nature==='gestion'&&a.inclus),'Choisissez un compte de gestion inclus pour cette prévision.');
  exige(!charges.some(x=>x.id===c.id)&&!entrees.some(x=>x.id===c.id),'Une prévision utilise déjà cette référence.');
  if(c.nature==='entree'){exige(typeof c.certain==='boolean','Précisez la certitude de cette entrée attendue.');entrees=[...entrees,{id:c.id,compteDefaut:c.compteId,libelle:c.libelle.trim(),montant:arrondi(c.montant),periode:'Ponctuel',dateSpecifique:c.dateISO,certain:c.certain,planification:{etat:'a_integrer'}}];}
  else if(c.rangement==='besoin')besoins=[...besoins,{id:c.id,categorie:c.categorie,...(c.imprevuOrigine?{imprevuOrigine:true}:{}),compteDefaut:c.compteId,libelle:c.libelle.trim(),montant:arrondi(c.montant),datePrevue:c.dateISO,planification:{etat:'a_integrer'}}];
  else if(c.rangement==='engagement'){const liste=c.echeances||[];exige(liste.every(e=>dateValide(e.date)&&e.date>=today&&montantValide(e.montant)),'Chaque échéance demande une date à venir et un montant.');
   engagements=[...engagements,{id:c.id,categorie:c.categorie,...(c.imprevuOrigine?{imprevuOrigine:true}:{}),compteDefaut:c.compteId,libelle:c.libelle.trim(),montant:arrondi(c.montant),planification:{etat:'a_integrer'},...(liste.length>1?{echelonne:true,echeances:liste.map((e,i)=>({id:c.id+'-'+i,date:e.date,montant:arrondi(e.montant)}))}:{echelonne:false,datePrevueRemb:c.dateISO})}];}
  else charges=[...charges,{id:c.id,categorie:c.categorie,...(c.imprevuOrigine?{imprevuOrigine:true}:{}),compteDefaut:c.compteId,libelle:c.libelle.trim(),montant:arrondi(c.montant),type:'Fixe',periode:'Ponctuel',dateSpecifique:c.dateISO,dateEffet:today,planification:{etat:'a_integrer'}}];
 }else if(c.type==='prevoir_depense'){

  const v=c.validationId?validations.find(v=>v.id===c.validationId&&!v.annulePar&&!v.annulationDe&&!v.programmeId):undefined;
  const i=c.imprevuId?imprevus.find(i=>i.id===c.imprevuId):undefined;
  exige(v||i,'Dépense d’origine introuvable.');
  exige(c.charge.id&&!charges.some(x=>x.id===c.charge.id)&&c.charge.libelle.trim()&&montantValide(c.charge.montant),'Prévision invalide.');
  exige(dateValide(c.charge.dateEffet)&&c.charge.dateEffet!>today,'La prévision doit prendre effet à une date future.');
  exige(!c.charge.avances?.length&&!c.charge.echeances?.some(e=>e.payee),'Une prévision ne crée aucun paiement passé.');
  const origine=v?.id||i!.id;
  charges=[...charges,{...c.charge,imprevuOrigine:false,origineImprevuId:origine}];
  imprevus=imprevus.map(x=>x.id===(i?.id||v?.id)?{...x,converti:true}:x);
 }else if(c.type==='requalifier_historique'){
  const v=validations.find(v=>v.id===c.validationId&&!v.annulePar&&!v.annulationDe&&!v.programmeId);
  exige(v&&c.motif.trim(),'Paiement actif et motif requis.');
  const charge=c.source.type==='charge'?charges.find(x=>x.id===c.source.id):undefined;
  exige(charge?.origineImprevuId&&charge.dateEffet&&c.source.dateISO<charge.dateEffet&&c.source.dateISO===v.date,'La requalification historique concerne une prévision future issue d’une dépense et la date de ce paiement.');
  exige(Number.isFinite(c.plafond)&&c.plafond>=0,'Plafond de référence invalide.');
  const qualification:QualificationPaiement={version:1,origine:'prevu',dateDecision:now,affectations:[{source:c.source,plafond:arrondi(c.plafond),montant:v.montantReel}]};
  // Qualification uniquement : aucun crédit de trésorerie, aucune nouvelle obligation passée.
  validations=validations.map(x=>x.id===v.id?{...x,qualificationInitiale:x.qualificationInitiale||{version:1,origine:x.imprévu?'hors_plan':'indetermine',dateDecision:now,affectations:[]},qualificationCourante:qualification}:x);
 }else if(c.type==='payer'){
  const {liaisons,affectationsLiees,budgetsLies,references,couvert,apart}=lier();
  const champsLies=liaisons.length?{liaisons,...(budgetsLies.length?{liaisonsBudget:budgetsLies}:{})}:{};
  exige(!c.avancerSurplus||c.source?.type==='charge','Une avance doit être affectée à une charge et à ses échéances.');
  exige(!c.soldeOccurrence||!!c.source,'Choisissez une obligation avant de confirmer un reste non dû.');
  exige(montantValide(c.montant)&&c.libelle.trim()&&dateValide(c.dateISO)&&c.dateISO<=today,'Libellé, montant et date réelle valides requis.');
  const cfg=c.source?.type==='charge'?configurationChargePourDate(root,c.source.id,c.source.dateISO):undefined;
  if(cfg?.budget){
   exige(cfg.planification?.etat!=='a_integrer','Intégrez ce budget au plan avant de le consommer ; une dépense hors plan reste saisissable séparément.');
   exige(!c.avancerSurplus&&!c.soldeOccurrence,'Un budget suit son enveloppe : le paiement ne solde pas une dette quotidienne.');
   const p=bornesBudget(cfg as ChargeBudget,c.source!.dateISO);exige(p,'La date choisie est hors du budget.');
   exige(!programmePourSource(root.programmes,'charge',cfg.id,c.source!.dateISO),'Ouvrez la Mini F4 liée pour utiliser ses fonds.');
   const canonique={type:'charge' as const,id:cfg.id,dateISO:p.debutISO},imprevu=false;
   const qualificationInitiale:QualificationPaiement={version:1,origine:imprevu?'hors_plan':'prevu',dateDecision:now,affectations:[{source:canonique,plafond:cfg.montant,montant:arrondi(c.montant)}]};
   const validation:ValidationSuivi={id:c.id,date:c.dateISO,chargeId:cfg.id,libelle:c.libelle.trim(),montantPrevu:cfg.montant,montantReel:arrondi(c.montant),imprévu:imprevu,typeSource:'charge',occurrenceISO:c.source!.dateISO,qualificationInitiale,affectationBudget:{chargeId:cfg.id,...p,plafond:cfg.montant},...champsLies,...(affectationsLiees.length?{affectations:affectationsLiees}:{})};
   return{...(affectationsLiees.length?{charges,engagements,besoins,reglements}:{}),validations:[...validations,validation],suiviFinancier:registre,soldeActuel:arrondi(root.soldeActuel-c.montant),journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'validation',libelle:c.libelle,ancienneValeur:{solde:root.soldeActuel},nouvelleValeur:c,differenceEstimee:-arrondi(c.montant),commentaire:'Consommation de l’enveloppe ; aucune échéance quotidienne soldée ni économie anticipée.'}],imprevus:imprevu?[...imprevus,{id:c.id,date:c.dateISO,libelle:c.libelle.trim(),montant:c.montant}]:imprevus};
  }
  const etat=c.source?verifierSource(c.source):undefined;
  if(c.pret){exige(c.pret.nom.trim()&&typeof c.pret.certain==='boolean'&&!c.source&&!root.contexteMini,'Un prêt demande un nom et la certitude du retour.');exige(!c.pret.retourISO||dateValide(c.pret.retourISO)&&c.pret.retourISO>=c.dateISO,'La date de retour doit suivre le prêt.');
   entrees=[...entrees,{id:'pret-'+c.id,libelle:'Retour de '+c.pret.nom.trim(),montant:arrondi(c.montant),periode:c.pret.retourISO?'Ponctuel':'N/A',dateSpecifique:c.pret.retourISO,certain:c.pret.certain,planification:{etat:'a_integrer'},pret:{nom:c.pret.nom.trim(),operationId:c.id}}];}
  if(c.du){exige(c.du.libelle.trim()&&c.du.montant>0&&!root.contexteMini,'Précisez la somme qui reste due.');engagements=[...engagements,{id:'du-'+c.id,libelle:c.du.libelle.trim(),montant:arrondi(c.du.montant),...(c.du.datePrevueRemb?{datePrevueRemb:c.du.datePrevueRemb}:{})}];}
  const imprevu=!c.pret&&!couvert&&(!c.source||c.source.type==='charge'&&charges.find(x=>x.id===c.source!.id)?.planification?.etat==='a_integrer');
  // La part « à part » règle d’autres prévisions : elle ne consomme pas celle-ci.
  const propre=arrondi(c.montant-apart),credite=etat?c.soldeOccurrence?etat.reste:Math.min(propre,etat.reste):0;
  const affectations:{source:ReferenceEcheance;montant:number;lien?:boolean}[]=c.source?[{source:c.source,montant:Math.min(propre,etat!.reste)}]:[];
  if(c.source){credit(c.source,credite);reglements.push({id:c.id,chargeId:c.source.type==='charge'?c.source.id:c.source.type+':'+c.source.id,libelle:c.libelle,dateISO:c.source.dateISO,montant:Math.min(propre,etat!.reste),regleLe:now});}
  if(c.source?.type==='charge'&&c.avancerSurplus&&propre>etat!.reste){let surplus=arrondi(propre-etat!.reste);const charge=charges.find(x=>x.id===c.source!.id)!;const d=dateLocale(c.source.dateISO);for(let n=1;n<=420&&surplus>0;n++){d.setDate(d.getDate()+1);const date=jourISO(d);if(!chargeEstApplicableLeJour(charge,d))continue;const du=getMontantChargePourDate(charges.find(x=>x.id===charge.id)!,d);const partie=Math.min(surplus,du);if(partie>0){const s={type:'charge' as const,id:charge.id,dateISO:date};credit(s,partie);affectations.push({source:s,montant:partie});reglements.push({id:c.id+'-avance-'+date,chargeId:charge.id,libelle:c.libelle,dateISO:date,montant:partie,regleLe:now});surplus=arrondi(surplus-partie);}}exige(surplus===0,'L’avance ne trouve pas d’échéance dans les 420 prochains jours.');}
  const reference:QualificationPaiement={version:1,origine:imprevu?'hors_plan':'prevu',dateDecision:now,affectations:affectations.map(a=>({...a,plafond:montantInitialSource(root,a.source)}))};
  if(c.source&&!c.avancerSurplus)reference.affectations[0].montant=propre;
  if(couvert)reference.affectations=references;
  else if(!imprevu)for(const l of liaisons)if(l.apart)reference.affectations.push(references.find(x=>x.source.id===l.source.id&&x.montant===l.montant)||{source:l.source,montant:l.montant,plafond:montantInitialSource(root,l.source)});
  affectations.push(...affectationsLiees);
  validations.push({id:c.id,qualificationInitiale:reference,affectations:affectations.length?affectations:undefined,date:c.dateISO,chargeId:c.source?(c.source.type==='charge'?c.source.id:c.source.type+':'+c.source.id):'libre-'+c.id,libelle:c.libelle.trim(),montantPrevu:etat?.reste||0,montantReel:arrondi(c.montant),imprévu:imprevu,typeSource:c.source?.type,occurrenceISO:c.source?.dateISO,montantCredite:credite,...champsLies,...(c.pret?{pret:c.pret.nom.trim()}:{})});
  solde=arrondi(solde-c.montant);
  if(imprevu)imprevus.push({id:c.id,date:c.dateISO,libelle:c.libelle.trim(),montant:arrondi(c.montant-montantLie(liaisons))});
  if(c.source&&c.soldeOccurrence)registre.decisions.push({id:c.id,source:c.source,type:'soldee',dateHeure:now,montantAvant:etat!.reste,montantPaye:c.montant,economieConfirmee:Math.max(0,arrondi(etat!.reste-propre)),motif:'Reste définitivement non dû, confirmé lors du paiement'});
 }else if(c.type==='encaisser'){
  exige(montantValide(c.montant)&&c.libelle.trim()&&dateValide(c.dateISO)&&c.dateISO<=today,'Indiquez un montant reçu et une date réelle valides.');
  const e=c.entreeId?entrees.find(e=>e.id===c.entreeId):undefined;exige(!c.entreeId||e&&!e.dejaRecue,'Entrée prévue introuvable ou déjà encaissée.');
  let attendu=0;
  if(e){exige(c.occurrenceISO&&dateValide(c.occurrenceISO),'Précisez l’échéance de l’entrée.');const applicable=configurationEntreePourDate(root,e,c.occurrenceISO);exige(e.pret&&e.periode==='N/A'||entreeApplicable(applicable,c.occurrenceISO),'Cette entrée n’est pas prévue à la date indiquée.');const rs=(e.receptions||[]).filter(r=>r.occurrenceISO===c.occurrenceISO);exige(!rs.some(r=>r.soldee),'Cette occurrence est déjà clôturée.');attendu=Math.max(0,applicable.montant-rs.reduce((n,r)=>n+r.montant,0));entrees=entrees.map(x=>x.id===e.id?{...x,receptions:[...(x.receptions||[]),{id:c.id,occurrenceISO:c.occurrenceISO!,montant:c.montant,soldee:!!c.soldeOccurrence}]}:x);}
  else entrees=[...entrees,{id:c.id,libelle:c.libelle.trim(),montant:c.montant,periode:'N/A',dateSpecifique:c.dateISO,certain:true,dejaRecue:true,imprevuOrigine:true}];
  const financement=e&&c.occurrenceISO?configurationEntreePourDate(root,e,c.occurrenceISO).financement:e?.financement;
  const mobilisation=financement?.nature==='epargne'?arrondi(c.montant):0;
  if(mobilisation){exige(mobilisation<=attendu&&mobilisation<=(epargne?.solde||0),'Le retrait ne peut dépasser l’épargne disponible ni la mobilisation restant à recevoir.');exige(mobilisation<=disponibleEpargneCompte(root,sourceEpargneCommande(root,c),e!.id),'Le compte d’épargne choisi ne couvre pas ce retrait après les autres mobilisations réservées.');epargne={solde:arrondi(epargne.solde-mobilisation),transferts:[...epargne.transferts,{id:c.id,date:c.dateISO,montant:mobilisation,sens:'vers_solde',type:'epargne_pure',commentaire:'Mobilisation prévue · '+e!.libelle}]};}
  registre.encaissements.push({mobilisationEpargne:mobilisation||undefined,id:c.id,libelle:c.libelle.trim(),montant:arrondi(c.montant),dateISO:c.dateISO,entreeId:e?.id,occurrenceISO:c.occurrenceISO,soldeOccurrence:!!c.soldeOccurrence,attendu,imprevuOrigine:!e});solde=arrondi(solde+c.montant);
 }else if(c.type==='annuler_paiement'){
  exige(c.motif.trim(),'Précisez le motif de correction.');const v=validations.find(v=>v.id===c.validationId);exige(v&&initial.commandes.includes(v.id)&&!v.annulePar&&!v.annulationDe&&!v.programmeId,'Ce paiement ne peut pas être corrigé ici.');exige(!v.cotisation,'Ce paiement vient de la liste d’une cotisation : il ne se corrige pas ici.');exige(!v.coffre,'Ce paiement se corrige dans la liste du coffre.');
  const s=v.typeSource&&v.occurrenceISO?{type:v.typeSource,id:v.typeSource==='charge'?v.chargeId:v.chargeId.slice(v.typeSource.length+1),dateISO:v.occurrenceISO}:undefined;
  for(const a of v.affectations||[])if(a.lien){credit(a.source,-a.montant);if(a.source.type==='charge')charges=charges.map(x=>x.id===a.source.id&&!x.echelonne?{...x,avances:(x.avances||[]).filter(a=>a.montant!==0)}:x);}
  if(s&&!v.affectationBudget){credit(s,-(v.montantCredite||0));for(const a of v.affectations||[])if(!a.lien&&cleEcheance(a.source)!==cleEcheance(s))credit(a.source,-a.montant);if(s.type==='charge')charges=charges.map(x=>x.id===s.id&&!x.echelonne?{...x,avances:(x.avances||[]).filter(a=>a.montant!==0)}:x);}
  // La part restée due à la personne suit le paiement qui l’a créée.
  exige(!validations.some(x=>x.chargeId==='engagement:du-'+v.id&&!x.annulePar&&!x.annulationDe),'Annulez d’abord les paiements du reste dû.');
  engagements=engagements.filter(e=>e.id!=='du-'+v.id);
  if(v.pret){const retour=entrees.find(e=>e.pret?.operationId===v.id);exige(!retour?.receptions?.length,'Annulez d’abord les remboursements reçus de '+v.pret+'.');entrees=entrees.filter(e=>e.pret?.operationId!==v.id);}
  validations=validations.map(x=>x.id===v.id?{...x,annulePar:c.id}:x);validations.push({...v,id:c.id,montantReel:-v.montantReel,annulationDe:v.id,annulePar:undefined});
  registre.decisions=registre.decisions.map(d=>d.id===v.id?{...d,annulePar:c.id}:d);reglements=reglements.filter(r=>r.id!==v.id&&!r.id.startsWith(v.id+'-avance-'));imprevus=imprevus.filter(i=>i.id!==v.id);solde=arrondi(solde+v.montantReel);
 }else if(c.type==='annuler_encaissement'){
  exige(c.motif.trim(),'Précisez le motif de correction.');const e=registre.encaissements.find(e=>e.id===c.encaissementId);exige(e&&!e.annulePar&&!e.annulationDe,'Encaissement déjà corrigé ou introuvable.');
  if(e.mobilisationEpargne){epargne={solde:arrondi(epargne.solde+e.mobilisationEpargne),transferts:[...epargne.transferts,{id:c.id,date:today,montant:e.mobilisationEpargne,sens:'vers_epargne',type:'epargne_pure',commentaire:'Annulation de la mobilisation · '+e.libelle}]};}
  e.annulePar=c.id;registre.encaissements.push({...e,id:c.id,montant:-e.montant,annulationDe:e.id,annulePar:undefined});entrees=entrees.map(x=>x.id===e.entreeId?{...x,receptions:(x.receptions||[]).filter(r=>r.id!==e.id)}:x.id===e.id?{...x,montant:0}:x);solde=arrondi(solde-e.montant);
 }else if(c.type==='observer'){
  exige(dateValide(c.debutISO)&&dateValide(c.finISO)&&c.finISO>=c.debutISO&&c.finISO<=today,'La période observée doit être valide et entièrement passée.');registre.observation={debutISO:c.debutISO,finISO:c.finISO};
 }else{
  const etat=verifierSource(c.source);exige(c.motif.trim(),'Précisez pourquoi cette échéance change.');
  if(c.type==='reporter_echeance')exige(dateValide(c.nouvelleDateISO)&&c.nouvelleDateISO>today,'Choisissez une nouvelle date à venir.');
  registre.decisions=registre.decisions.map(d=>cleEcheance(d.source)===cleEcheance(c.source)&&d.type==='reportee'?{...d,annulePar:c.id}:d);
  credit(c.source,etat.reste);if(c.type==='reporter_echeance')charges=[...charges,{id:'report-'+c.id,libelle:objet(c.source)!.libelle+' (report)',montant:etat.reste,type:'Fixe',periode:'Ponctuel',dateSpecifique:c.nouvelleDateISO,dateEffet:today,reportDe:c.source}];registre.decisions.push({id:c.id,source:c.source,type:c.type==='annuler_echeance'?'annulee':'reportee',dateHeure:now,montantAvant:etat.reste,montantPaye:0,economieConfirmee:c.type==='annuler_echeance'?etat.reste:0,nouvelleDateISO:c.type==='reporter_echeance'?c.nouvelleDateISO:undefined,motif:c.motif});
 }
 const libelle=c.type==='traiter_echeance'?(c.action==='engagement'?'Engagement conservé · ':c.action==='economie'?'Économie de non-consommation · ':'Besoin à reprogrammer · ')+objet(c.source)!.libelle:c.type==='verifier_echeance'?'Vérification · '+objet(c.source)!.libelle:c.type==='annuler_echeance'?'Échéance non due · '+objet(c.source)!.libelle:c.type==='reporter_echeance'?'Report · '+objet(c.source)!.libelle:c.type==='payer'||c.type==='encaisser'||c.type==='planifier'?c.libelle:c.type==='observer'?'Période historique confirmée':'Correction / décision financière';
 const journal=[...root.journal,{id:c.id,dateHeure:now,typeObjet:'validation' as const,libelle,ancienneValeur:{solde:root.soldeActuel},nouvelleValeur:c,differenceEstimee:arrondi(solde-root.soldeActuel)}];
 return {epargne,suiviFinancier:registre,soldeActuel:solde,charges,engagements,besoins,entrees,validations,reglements,imprevus,journal};
}
