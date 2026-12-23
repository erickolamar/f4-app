import {paiementSource,montantAffecteSource} from './liaison';
import {getMontantChargePourDate} from '../domain/charges';
import type { EntreeFinanciere, Besoin, Charge, Engagement, Imprevu, JournalEntry, ValidationSuivi } from '../store/useAppStore';
import type { CommandeProgramme, ProgrammesState, MouvementProgramme, Programme, OperationProgramme } from './types';
import { arrondi, cleSource, dateValide, fondsProgramme, jourISO, montantValide, normaliserProgrammes, reserveTotale, occurrencesProgramme } from './finance';
import { partPropre } from './finance';
import {limiterLiaisons,MOTIF_RETRAIT_LISTE,regrouperEcritures} from '../domain/operations';
import {montantLie} from '../domain/resultatsTypes';
import { snapshotRapport } from './projection';
import type {AppStore} from '../store/useAppStore';
import {comptabiliserProgramme,compteHistoriqueProgramme} from './comptesProgramme';
export interface RacineProgrammes {comptabilite?:AppStore['comptabilite'];epargne?:AppStore['epargne'];soldeActuel:number;programmes:ProgrammesState;charges:Charge[];besoins:Besoin[];engagements:Engagement[];journal:JournalEntry[];validations:ValidationSuivi[];imprevus:Imprevu[];reglements?:{id:string;chargeId:string;libelle:string;dateISO:string;montant:number;regleLe:string}[];entrees?:EntreeFinanciere[]}
function exige(ok:unknown,message:string):asserts ok {if(!ok)throw Error(message);}
export function appliquerCommandeProgramme(root:RacineProgrammes,c:CommandeProgramme):Partial<RacineProgrammes> {
 return commandeAvecCompte(root,c);
}
function commandeAvecCompte(root:RacineProgrammes,c:CommandeProgramme,historiqueAutorise?:string):Partial<RacineProgrammes>{
 return comptabiliserProgramme(root,c,executerCommandeProgramme(root,c,historiqueAutorise),historiqueAutorise);
}
function executerCommandeProgramme(root:RacineProgrammes,c:CommandeProgramme,historiqueAutorise?:string):Partial<RacineProgrammes> {
 const initial=normaliserProgrammes(root.programmes);
 if(initial.commandes.includes(c.id))return {};
 exige(c.id&&c.programmeId,'Référence de commande manquante.');
 if(c.type==='financer'){
  exige(c.action&&['reserver','liberer','mouvement'].includes(c.action.type),'Action de financement invalide.');
  let travail=root;
  if(c.mode)travail={...travail,...appliquerCommandeProgramme(travail,{id:c.id+'-mode',programmeId:c.programmeId,now:c.now,type:'mode',mode:c.mode})};
  travail={...travail,...appliquerCommandeProgramme(travail,{...c.action,id:c.id+'-fonds',programmeId:c.programmeId,now:c.now,compteGestionId:c.compteGestionId})};
  travail={...travail,programmes:{...travail.programmes,commandes:[...travail.programmes.commandes,c.id]}};
  const final:Partial<RacineProgrammes>={};for(const k of Object.keys(travail) as (keyof RacineProgrammes)[])if(travail[k]!==root[k]&&typeof travail[k]!=='function')(final as any)[k]=travail[k];return final;
 }
 if(c.type==='corriger_operation'){
  const avant=initial.operations.find(o=>o.id===c.operationId&&o.programmeId===c.programmeId);
  exige(avant,'Opération introuvable.');exige(!avant.origineReprise,'Cette reprise se corrige depuis son paiement d’origine dans F4.');
  const intermediaire={...root,...appliquerCommandeProgramme(root,{id:c.id+'-annulation',programmeId:c.programmeId,now:c.now,type:'annuler_operation',operationId:avant.id,motif:c.motif})};
  const ancienCompte=compteHistoriqueProgramme(root,avant.id);
  const nouveau=commandeAvecCompte(intermediaire,{id:c.id+'-operation',programmeId:c.programmeId,now:c.now,compteGestionId:c.compteGestionId||ancienCompte,type:'operation',operation:{nature:avant.nature,compte:avant.compte,ligneId:c.horsPlan?undefined:c.ligneId||avant.ligneId,occurrenceISO:c.horsPlan?undefined:c.occurrenceISO||avant.occurrenceISO||avant.dateISO,liaisons:limiterLiaisons(avant.liaisons,c.montant),soldeOccurrence:avant.soldeOccurrence,imprevuOrigine:c.horsPlan?true:c.ligneId?false:avant.imprevuOrigine,avancerSurplus:c.horsPlan?false:avant.avancerSurplus,montant:c.montant,dateISO:c.dateISO,libelle:c.libelle}},ancienCompte);
  const programmes={...nouveau.programmes!,commandes:[...nouveau.programmes!.commandes,c.id],operations:nouveau.programmes!.operations.map(o=>o.id!==c.id+'-operation'?o:{...o,correctionDe:avant.id,qualificationCourante:!c.horsPlan&&!c.ligneId&&avant.qualificationCourante?{...avant.qualificationCourante,dateDecision:o.createdAt,affectations:avant.qualificationCourante.affectations.map(a=>({...a,montant:c.montant}))}:undefined,qualificationInitiale:o.qualificationInitiale?{...o.qualificationInitiale,affectations:o.qualificationInitiale.affectations.map(a=>({...a,plafond:avant.qualificationInitiale?.affectations.find(x=>x.source.type===a.source.type&&x.source.id===a.source.id&&x.source.dateISO===a.source.dateISO)?.plafond??a.plafond}))}:o.qualificationInitiale})};
  const corrigee=programmes.operations.find(o=>o.id===c.id+'-operation'),q=corrigee?.qualificationInitiale;
  return {...nouveau,programmes,validations:nouveau.validations!.map(v=>v.id===c.id+'-operation'?{...v,correctionDe:avant.id,qualificationInitiale:q,qualificationCourante:corrigee?.qualificationCourante}:v)};
 }
 const state:ProgrammesState={...initial,items:initial.items.map(p=>({...p})),lignes:[...initial.lignes],mouvements:[...initial.mouvements],operations:[...initial.operations],rapports:[...initial.rapports],evenements:[...initial.evenements],commandes:[...initial.commandes,c.id]};
 let solde=root.soldeActuel;let validations=[...root.validations],imprevus=[...root.imprevus];
 let charges=root.charges,besoins=root.besoins,engagements=root.engagements,reglements=root.reglements,entrees=root.entrees;
 const entreeRetour=(programme:Programme,id:string,montant:number,dateISO:string)=>{if(entrees&&!entrees.some(e=>e.mouvementProgrammeId===id))entrees=[...entrees,{id:'retour-'+id,libelle:'Retour · '+programme.titre,montant,periode:'N/A',dateSpecifique:dateISO,certain:true,origineProgramme:programme.id,mouvementProgrammeId:id}];};
 const reconnaitre=(pr:Programme)=>{const paie=paiementSource(root,pr),reste=arrondi(paie.montant-montantAffecteSource(state,pr));if(reste>0)state.mouvements.push({id:c.id+'-deja-paye',programmeId:pr.id,nature:'apport',source:'externe',destination:pr.id,montant:reste,dateISO:today,statut:'confirme',certain:true,sourceF4:true,reglementsSource:paie.ids,commentaire:'Somme déjà payée dans F4, reprise sans second débit'});};
 const now=c.now||new Date().toISOString(),today=jourISO(new Date(now));
 let p=state.items.find(p=>p.id===c.programmeId);
 const avant=p?{...p,fonds:fondsProgramme(state,p.id),ligne:c.type==='ligne'?state.lignes.find(l=>l.id===c.ligne.id):undefined}:undefined;
 if(c.type==='creer'){
  exige(!p,'Ce programme existe déjà.');exige(c.titre.trim(),'Donnez un nom au programme.');exige(montantValide(c.budget),'Le budget doit être positif.');exige(dateValide(c.debutISO)&&dateValide(c.finISO)&&c.finISO>=c.debutISO,'Vérifiez les dates du programme.');
  if(c.source){exige(dateValide(c.source.dateISO),'Précisez la date de la dépense source.');exige(!state.items.some(x=>cleSource(x.source)===cleSource(c.source)),'Cette échéance possède déjà un programme.');const source=c.source.type==='charge'?root.charges.find(x=>x.id===c.source!.id):c.source.type==='besoin'?root.besoins.find(x=>x.id===c.source!.id):root.engagements.find(x=>x.id===c.source!.id);exige(source,'La dépense source n’existe plus.');if(c.source.type==='charge')exige(getMontantChargePourDate({...source,avances:[]} as Charge,new Date(c.source.dateISO+'T12:00:00'))>0,'Cette échéance n’est pas applicable à cette date.');}
  p={id:c.programmeId,titre:c.titre.trim(),budget:arrondi(c.budget),debutISO:c.debutISO,finISO:c.finISO,mode:c.mode,statut:'brouillon',reserve:0,source:c.source,createdAt:now,updatedAt:now,interfaceF4:c.interfaceF4,liaison:c.interfaceF4?(c.source?'lie':'independant'):undefined};state.items.push(p);
  if(c.interfaceF4&&c.source)reconnaitre(p);
 }else{
  exige(p,'Programme introuvable.');
  exige(p.statut!=='termine'||c.type==='rapport'||c.type==='reouvrir'||(c.type==='mouvement'&&c.mouvement.nature==='restitution'&&c.mouvement.statut==='confirme'),'Le programme est clôturé. Son historique reste consultable.');
  const protege=reserveTotale(state)-p.reserve;
  const historiqueExclu=historiqueAutorise&&root.comptabilite?.comptes.some(a=>a.id===historiqueAutorise&&a.nature==='gestion'&&!a.inclus);
  const debitPrincipal=(montant:number)=>{exige(historiqueExclu||montant<=arrondi(solde-protege),'Le disponible libre ne couvre pas ce mouvement (autres réserves protégées).');solde=arrondi(solde-montant);p!.reserve=arrondi(Math.max(0,p!.reserve-montant));};
  const confirmer=(m:MouvementProgramme)=>{
   exige(m.statut==='prevu','Ce mouvement est déjà confirmé.');exige(m.dateISO<=today,'Un mouvement futur reste prévu jusqu’à sa date réelle.');
   if(m.source==='principal')debitPrincipal(m.montant);
   else if(m.source!=='externe'){exige(fondsProgramme(state,m.source)>=m.montant,'Fonds du programme insuffisants.');}
   if(m.destination==='principal'){solde=arrondi(solde+m.montant);entreeRetour(p!,m.id,m.montant,m.dateISO);}
   m.statut='confirme';
  };
  switch(c.type){
   case 'synchroniser_source': reconnaitre(p);break;
   case 'payer_source':{
    exige(p.source,'Ce projet ne possède pas de ligne liée dans F4.');exige(montantValide(c.montant),'Montant invalide.');
    reconnaitre(p);const reste=arrondi(p.budget-montantAffecteSource(state,p));exige(c.montant<=reste,'Le montant dépasse l’affectation restant à régler.');debitPrincipal(c.montant);
    state.mouvements.push({id:c.id+'-affectation',programmeId:p.id,nature:'transfert',source:'principal',destination:p.id,montant:c.montant,dateISO:today,statut:'confirme',certain:true,sourceF4:true,reglementsSource:[c.id],commentaire:'Affectation de la ligne F4 au projet'});
    reglements=[...(reglements||[]),{id:c.id,chargeId:p.source.type==='charge'?p.source.id:p.source.type+':'+p.source.id,libelle:p.titre,dateISO:p.source.dateISO,montant:c.montant,regleLe:now}];
    if(p.source.type==='charge')charges=charges.map(x=>x.id===p!.source!.id?{...x,avances:[...(x.avances||[]),{date:p!.source!.dateISO,montant:c.montant}]}:x);
    if(p.source.type==='besoin'&&c.montant===reste)besoins=besoins.map(x=>x.id===p!.source!.id?{...x,realise:true}:x);
    p.mode='transfert';state.lignes=state.lignes.map(l=>l.programmeId===p!.id&&!state.operations.some(o=>o.ligneId===l.id)?{...l,payeur:'programme'}:l);break;
   }
   case 'modifier':
    exige(c.titre.trim()&&montantValide(c.budget),'Nom et budget valides requis.');exige(dateValide(c.debutISO)&&dateValide(c.finISO)&&c.finISO>=c.debutISO,'Dates invalides.');
    Object.assign(p,{titre:c.titre.trim(),budget:arrondi(c.budget),debutISO:c.debutISO,finISO:c.finISO});break;
   case 'ligne':{
    const l=c.ligne;const variable=l.rubrique==='charge'&&(l.configuration as Charge|undefined)?.type==='Variable'&&((l.configuration as Charge).tranchesHebdo||[]).some(t=>montantValide(t.montant));exige(l.libelle.trim()&&(montantValide(l.montant)||l.montant===0&&(variable||!!l.configuration&&state.lignes.some(x=>x.id===l.id&&x.programmeId===p!.id))),'Indiquez un libellé et un montant positif.');
    exige(!l.dateISO||dateValide(l.dateISO)&&l.dateISO>=p.debutISO&&l.dateISO<=p.finISO,'La date doit appartenir au programme.');exige(!l.finISO||dateValide(l.finISO)&&l.finISO>= (l.dateISO||p.debutISO)&&l.finISO<=p.finISO,'La fin de répétition doit appartenir au programme.');
    const existante=state.lignes.find(x=>x.id===l.id);exige(!existante||existante.programmeId===p.id,'Ligne d’un autre programme.');
    state.lignes=state.lignes.filter(x=>x.id!==l.id);const effet=(l.configuration as Charge|undefined)?.dateEffet?.slice(0,10);const dateEffet=effet&&effet>today?effet:today;
    const versionsPlanning=existante?[...(existante.versionsPlanning||[]),{dateEffet,avant:{...existante,versionsPlanning:undefined}}]:l.versionsPlanning;
    state.lignes.push({...l,versionsPlanning,programmeId:p.id,libelle:l.libelle.trim(),montant:arrondi(l.montant)});
    if(p.statut==='brouillon')p.statut='planifie';break;
   }
   case 'verifier_echeance':{
    const l=state.lignes.find(l=>l.id===c.ligneId&&l.programmeId===p!.id);exige(l&&dateValide(c.dateISO)&&c.dateISO<=today,'Échéance à vérifier introuvable.');if(c.etat==='non_consomme'){exige(l.nature==='depense'&&(l.configuration as Charge|undefined)?.type==='Variable','Une obligation fixe ne disparaît pas par non-consommation.');exige(!occurrencesProgramme(state,p,c.dateISO,c.dateISO).some(o=>o.ligne.id===l.id&&o.dateISO===c.dateISO&&o.paye>0),'Un paiement partiel doit être conservé : confirmez ou soldez explicitement son reste.');}state.lignes=state.lignes.map(x=>x!==l?x:{...x,verifications:[...(x.verifications||[]).filter(v=>v.dateISO!==c.dateISO),{dateISO:c.dateISO,etat:c.etat}]});break;}
   case 'supprimer_ligne':
    exige(!state.operations.some(o=>o.ligneId===c.ligneId),'Cette ligne possède des opérations. Conservez-la et ajustez les prochaines échéances.');
    // Retirer les prévisions futures conserve aussi les anciennes occurrences non payées.
    state.lignes=state.lignes.map(l=>l.programmeId===p!.id&&l.id===c.ligneId?{...l,annulee:true,versionsPlanning:[...(l.versionsPlanning||[]),{dateEffet:today,avant:{...l,versionsPlanning:undefined}}]}:l);break;
   case 'mode':
    p.mode=c.mode;
    state.lignes=state.lignes.map(l=>l.programmeId===p!.id&&l.nature==='depense'&&!state.operations.some(o=>o.ligneId===l.id)?{...l,payeur:c.mode==='transfert'?'programme':'principal'}:l);break;
   case 'reserver':
    exige(montantValide(c.montant),'Montant positif requis.');exige(c.montant<=arrondi(solde-reserveTotale(state)),'Le disponible libre est insuffisant pour cette réserve.');p.reserve=arrondi(p.reserve+c.montant);break;
   case 'liberer':
    exige(montantValide(c.montant)&&c.montant<=p.reserve,'La libération dépasse la réserve.');p.reserve=arrondi(p.reserve-c.montant);break;
   case 'mouvement':{
    const m=c.mouvement;exige(montantValide(m.montant)&&dateValide(m.dateISO),'Montant et date valides requis.');exige(m.dateISO<=p.finISO,'Le financement dépasse la fin du programme. Ajustez sa période.');
    exige((m.nature==='transfert'&&m.source==='principal'&&m.destination===p.id)||(m.nature==='apport'&&m.source==='externe'&&m.destination===p.id)||(m.nature==='restitution'&&m.source===p.id&&m.destination==='principal'),'Origine et destination incohérentes.');
    const mouvement={...m,montant:arrondi(m.montant),id:c.id,programmeId:p.id,statut:'prevu' as 'prevu'|'confirme'};
    if(m.statut==='confirme')confirmer(mouvement);state.mouvements.push(mouvement);
    if(m.destination===p.id){p.mode='transfert';state.lignes=state.lignes.map(l=>l.programmeId===p!.id&&l.nature==='depense'&&!state.operations.some(o=>o.ligneId===l.id)?{...l,payeur:'programme'}:l);}
    break;
   }
   case 'confirmer_mouvement':{
    const index=state.mouvements.findIndex(m=>m.id===c.mouvementId&&m.programmeId===p!.id);exige(index>=0,'Mouvement introuvable.');exige(dateValide(c.dateISO),'Date réelle invalide.');const m={...state.mouvements[index],dateISO:c.dateISO};confirmer(m);state.mouvements[index]=m;break;
   }
   case 'supprimer_mouvement':
    exige(state.mouvements.some(m=>m.id===c.mouvementId&&m.programmeId===p!.id&&m.statut==='prevu'),'Seul un financement encore prévu peut être retiré.');state.mouvements=state.mouvements.filter(m=>m.id!==c.mouvementId);break;
   case 'operation':{
    const o=c.operation;exige(montantValide(o.montant)&&o.libelle.trim()&&dateValide(o.dateISO),'Libellé, montant et date valides requis.');exige(o.dateISO<=today,'Une opération future doit être planifiée, pas enregistrée comme réalisée.');
    exige(o.dateISO>=p.debutISO&&o.dateISO<=p.finISO,'La date de l’opération doit appartenir au programme. Ajustez sa période si nécessaire.');
    const occurrence=o.ligneId?occurrencesProgramme(state,p).find(x=>x.ligne.id===o.ligneId&&x.dateISO===(o.occurrenceISO||o.dateISO)):undefined;
    if(o.ligneId){const l=state.lignes.find(l=>l.id===o.ligneId&&l.programmeId===p!.id);exige(l&&l.nature===o.nature,'Ligne planifiée introuvable.');exige(occurrence&&!occurrence.soldee&&occurrence.reste>0,'Cette échéance est déjà soldée ou n’existe pas.');}
    const reserveConsommee=o.nature==='depense'&&o.compte==='principal'?Math.min(p.reserve,o.montant):0;
    if(o.nature==='depense'){if(o.compte==='principal')debitPrincipal(o.montant);else exige(o.montant<=fondsProgramme(state,p.id),'Fonds détenus insuffisants. Transférez les fonds ou choisissez un paiement depuis F4.');}
    else if(o.compte==='principal'){solde=arrondi(solde+o.montant);p.reserve=arrondi(p.reserve+o.montant);}
    let affectations:import('../domain/ecarts').QualificationPaiement['affectations']=occurrence?[{source:{type:occurrence.ligne.rubrique==='engagement'?'engagement':occurrence.ligne.rubrique==='besoin'?'besoin':'charge',id:occurrence.ligne.id,dateISO:occurrence.dateISO},plafond:occurrence.prevu,montant:partPropre(o)}]:[];
    if(o.avancerSurplus){exige(o.nature==='depense'&&occurrence&&!o.soldeOccurrence,'Une avance concerne une dépense prévue, sans clôture exceptionnelle.');let restant=partPropre(o);affectations=[];for(const x of occurrencesProgramme(state,p).filter(x=>x.ligne.id===o.ligneId&&x.dateISO>=occurrence!.dateISO&&x.reste>0&&!x.soldee)){const part=Math.min(restant,x.reste);if(part>0)affectations.push({source:{type:x.ligne.rubrique==='engagement'?'engagement':x.ligne.rubrique==='besoin'?'besoin':'charge',id:x.ligne.id,dateISO:x.dateISO},plafond:x.prevu,montant:part});restant=arrondi(restant-part);if(restant<=0)break;}exige(restant===0,'Le projet ne comporte pas assez d’échéances pour cette avance.');}
    const enAttente=occurrence?.ligne.planification?.etat==='a_integrer'||occurrence?.ligne.configuration?.planification?.etat==='a_integrer';
    // Une opération entièrement faite de lignes liées règle des postes prévus : ce n’est pas un imprévu.
    const lies=o.nature==='depense'?o.liaisons||[]:[],couvert=!occurrence&&lies.length>0&&montantLie(lies)>=o.montant;
    if(lies.length&&(occurrence||couvert)){const prevues=occurrencesProgramme(state,p);for(const l of lies)if(couvert||l.apart)affectations.push({source:l.source,plafond:prevues.find(x=>x.ligne.id===l.source.id&&x.dateISO===l.source.dateISO)?.prevu||l.montant,montant:l.montant});}
    const qualificationInitiale:import('../domain/ecarts').QualificationPaiement={version:1,origine:occurrence&&!enAttente||couvert?'prevu':'hors_plan',dateDecision:now,affectations};
    const operation={...o,id:c.id,programmeId:p.id,createdAt:now,reserveConsommee,libelle:o.libelle.trim(),imprevuOrigine:o.nature==='depense'&&!couvert&&(!o.ligneId||enAttente),qualificationInitiale};
    state.operations.push(operation);p.statut='en_cours';
    if(o.nature==='depense'&&p.liaison!=='independant'){
     const ligne=state.lignes.find(l=>l.id===o.ligneId);
     validations.push({id:c.id,...(o.liaisons?.length?{liaisons:o.liaisons}:{}),qualificationInitiale,date:o.dateISO,chargeId:'programme:'+p.id,libelle:p.titre+' · '+o.libelle,montantPrevu:occurrence?.prevu||ligne?.montant||0,montantReel:o.montant,imprévu:operation.imprevuOrigine,programmeId:p.id,operationProgrammeId:c.id,comptePaiement:o.compte});
     if(operation.imprevuOrigine)imprevus.push({id:c.id,date:o.dateISO,libelle:p.titre+' · '+o.libelle,montant:arrondi(o.montant-montantLie(lies))});
    }
    break;
   }
   case 'annuler_operation':{
    exige(c.motif.trim(),'Précisez le motif de correction.');const o=state.operations.find(o=>o.id===c.operationId&&o.programmeId===p!.id);exige(!o?.origineReprise,'Cette reprise s’annule depuis son paiement d’origine dans F4.');exige(o&&!o.annulationDe&&!state.operations.some(a=>a.annulationDe===o.id),'Cette opération ne peut plus être annulée.');
    if(o.compte==='principal'){if(o.nature==='depense'){solde=arrondi(solde+o.montant);p.reserve=arrondi(p.reserve+(o.reserveConsommee||0));}else{const origineCompte=root.comptabilite?.comptes.find(a=>a.id===compteHistoriqueProgramme(root,o.id)),disponible=origineCompte&&!origineCompte.inclus?origineCompte.solde:solde-(reserveTotale(state)-p.reserve);exige(o.montant<=disponible,'Solde insuffisant sur le compte d’origine pour annuler cette entrée.');solde=arrondi(solde-o.montant);p.reserve=Math.max(0,arrondi(p.reserve-o.montant));}}
    else if(o.nature==='entree')exige(o.montant<=fondsProgramme(state,p.id),'Ces fonds ont déjà été consommés.');
    state.operations.push({...o,id:c.id,nature:o.nature==='depense'?'entree':'depense',ligneId:undefined,soldeOccurrence:false,annulationDe:o.id,createdAt:now});
    validations=validations.filter(v=>v.operationProgrammeId!==o.id);imprevus=imprevus.filter(i=>i.id!==o.id);break;
   }
   case 'requalifier_historique':{
    const l=state.lignes.find(l=>l.id===c.ligneId&&l.programmeId===p!.id),cfg=l?.configuration as Charge|undefined;
    exige(l&&l.nature==='depense'&&cfg?.origineImprevuId&&dateValide(cfg.dateEffet)&&c.motif.trim(),'Prévision future et motif requis.');
    exige(c.operationIds.length&&new Set(c.operationIds).size===c.operationIds.length&&Number.isFinite(c.plafond)&&c.plafond>=0,'Sélection et plafond valides requis.');
    for(const id of c.operationIds){
     const o=state.operations.find(o=>o.id===id&&o.programmeId===p!.id&&o.nature==='depense'&&!o.annulationDe&&!state.operations.some(a=>a.annulationDe===o.id));
     exige(o&&o.dateISO<cfg!.dateEffet!,'Le paiement doit précéder la prévision future.');
     const qualification:import('../domain/ecarts').QualificationPaiement={version:1,origine:'prevu',dateDecision:now,affectations:[{source:{type:'charge',id:l.id,dateISO:o.dateISO},plafond:c.plafond,montant:o.montant}]};
     const initiale=o.qualificationInitiale||{version:1 as const,origine:o.imprevuOrigine?'hors_plan' as const:'indetermine' as const,dateDecision:o.createdAt,affectations:[]};
     state.operations=state.operations.map(x=>x.id===id?{...x,qualificationInitiale:initiale,qualificationCourante:qualification}:x);
     validations=validations.map(v=>v.operationProgrammeId===id?{...v,qualificationInitiale:initiale,qualificationCourante:qualification}:v);
    }
    break;
   }
   case 'observer':
    exige(dateValide(c.debutISO)&&dateValide(c.finISO)&&c.debutISO>=p.debutISO&&c.finISO<=p.finISO&&c.finISO<=today&&c.finISO>=c.debutISO,'La période complète doit être passée et appartenir au projet.');
    p.observation={debutISO:c.debutISO,finISO:c.finISO};break;
   case 'rapport':
    exige(dateValide(c.debutISO)&&dateValide(c.finISO)&&c.finISO>=c.debutISO,'Période du rapport invalide.');
    state.rapports.push({id:c.id,programmeId:p.id,generatedAt:now,calculVersion:1,debutISO:c.debutISO,finISO:c.finISO,snapshot:snapshotRapport(state,p,solde,c.debutISO,c.finISO,root),cloture:false});break;
   case 'reouvrir':
    exige(p.statut==='termine','Ce programme est déjà ouvert.');p.statut='en_cours';break;
   case 'statut':
    exige(c.statut!=='termine','Utilisez la clôture pour traiter le reliquat.');p.statut=c.statut;break;
   case 'clore':{
    exige(!state.mouvements.some(m=>m.programmeId===p!.id&&m.statut==='prevu'),'Traitez les financements encore prévus avant de clôturer.');
    exige(c.confirmerRestants||!occurrencesProgramme(state,p).some(o=>o.ligne.nature==='depense'&&o.reste>0),'Confirmez explicitement la clôture avec des dépenses non réalisées.');
    const reste=fondsProgramme(state,p.id);exige(reste>=0,'Le programme présente un découvert.');
    if(reste>0&&c.reliquat!=='garder'){
     const destination=c.reliquat==='restituer'?'principal':c.destinationId;
     exige(destination&&destination!==p.id&&(destination==='principal'||state.items.some(x=>x.id===destination&&x.statut!=='termine')),'Choisissez un programme destinataire actif.');
     state.mouvements.push({id:c.id+'-reliquat',programmeId:p.id,nature:'restitution',source:p.id,destination,montant:reste,dateISO:today,statut:'confirme',certain:true});if(destination==='principal'){solde=arrondi(solde+reste);entreeRetour(p,c.id+'-reliquat',reste,today);}
    }
    p.reserve=0;p.statut='termine';
    state.rapports.push({id:c.id,programmeId:p.id,generatedAt:now,calculVersion:1,debutISO:p.debutISO,finISO:p.finISO,snapshot:snapshotRapport(state,p,solde,p.debutISO,p.finISO,root),cloture:true});break;
   }
  }
 }
 p!.updatedAt=now;
 state.evenements.push({id:c.id,programmeId:p!.id,dateHeure:now,action:c.type,commentaire:c.type==='annuler_operation'||c.type==='requalifier_historique'?c.motif:undefined,avant,apres:{...p!,fonds:fondsProgramme(state,p!.id),commande:c}});
 const journal=[...root.journal,{id:c.id,dateHeure:now,typeObjet:'programme' as const,libelle:p!.titre+' · '+c.type,ancienneValeur:avant,nouvelleValeur:{...p!,fonds:fondsProgramme(state,p!.id),commande:c},commentaire:c.type==='annuler_operation'||c.type==='requalifier_historique'?c.motif:undefined,differenceEstimee:arrondi(solde-root.soldeActuel)}];
 return {programmes:state,soldeActuel:solde,journal,validations,imprevus,charges,besoins,engagements,...(reglements?{reglements}:{}),...(entrees?{entrees}:{})};
}

/** Même opération du projet, même jour, nouveau montant : la liste avance sans multiplier les mouvements. */
export function ajusterOperationMini(root:RacineProgrammes,c:{id:string;now?:string;programmeId:string;operationId:string;montant:number;libelle?:string;ligneId?:string;occurrenceISO?:string;liaisons?:import('../domain/resultatsTypes').LiaisonPaiement[];soldeOccurrence?:boolean}):Partial<RacineProgrammes>{
 if(root.programmes.commandes.includes(c.id))return {};
 const avant=root.programmes.operations.find(o=>o.id===c.operationId&&o.programmeId===c.programmeId&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id));
 exige(avant&&!avant.origineReprise,'Cette opération ne peut plus suivre sa liste. Corrigez-la depuis sa fiche.');
 if(!(c.montant>0))return appliquerCommandeProgramme(root,{id:c.id,now:c.now,programmeId:c.programmeId,type:'annuler_operation',operationId:avant.id,motif:MOTIF_RETRAIT_LISTE});
 const now=c.now||new Date().toISOString(),retrait=c.id+'-retrait',compte=compteHistoriqueProgramme(root,avant.id);
 const a={...root,...appliquerCommandeProgramme(root,{id:retrait,now,programmeId:c.programmeId,type:'annuler_operation',operationId:avant.id,motif:'Suivi de la liste'})};
 const sans={...a,journal:root.journal,programmes:{...a.programmes,commandes:root.programmes.commandes.filter(x=>x!==avant.id),operations:a.programmes.operations.filter(o=>o.id!==avant.id&&o.id!==retrait),evenements:root.programmes.evenements}};
 // Un poste déjà réglé en entier ne reçoit pas de paiement de plus : le surplus reste une dépense du projet.
 const p=sans.programmes.items.find(p=>p.id===c.programmeId)!,ligneId=c.ligneId||avant.ligneId,occurrenceISO=ligneId?c.occurrenceISO||avant.occurrenceISO||avant.dateISO:undefined,du=occurrencesProgramme(sans.programmes,p).some(o=>o.ligne.id===ligneId&&o.dateISO===occurrenceISO&&o.reste>0);
 const libelle=c.libelle?.trim()||avant.libelle,b={...sans,...commandeAvecCompte(sans,{id:avant.id,now,programmeId:c.programmeId,compteGestionId:compte,type:'operation',operation:{nature:avant.nature,compte:avant.compte,libelle,montant:c.montant,dateISO:avant.dateISO,ligneId:du?ligneId:undefined,occurrenceISO:du?occurrenceISO:undefined,soldeOccurrence:c.soldeOccurrence??avant.soldeOccurrence,avancerSurplus:!c.soldeOccurrence&&avant.avancerSurplus,imprevuOrigine:!du,liaisons:c.liaisons}},compte)};
 const nouvelle=b.programmes.operations.find(o=>o.id===avant.id)!,plafonds=new Map((avant.qualificationInitiale?.affectations||[]).map(x=>[x.source.id+'|'+x.source.dateISO,x.plafond])),q=nouvelle.qualificationInitiale,qualificationInitiale=q&&{...q,affectations:q.affectations.map(x=>({...x,plafond:plafonds.get(x.source.id+'|'+x.source.dateISO)??x.plafond}))},final={...nouvelle,createdAt:avant.createdAt,...(avant.correctionDe?{correctionDe:avant.correctionDe}:{}),qualificationInitiale};
 const mouvement={id:c.id,programmeId:c.programmeId,dateHeure:now,action:'operation',avant:{montant:avant.montant},apres:{commande:{type:'ajuster_operation',operationId:avant.id,montant:c.montant}}};
 return{soldeActuel:b.soldeActuel,charges:b.charges,besoins:b.besoins,engagements:b.engagements,reglements:b.reglements,entrees:b.entrees,imprevus:b.imprevus,
  validations:b.validations.map(v=>v.operationProgrammeId===avant.id?{...v,qualificationInitiale}:v),
  programmes:{...b.programmes,commandes:[...b.programmes.commandes,c.id],operations:root.programmes.operations.map(o=>o.id===avant.id?final:o),evenements:[...root.programmes.evenements,mouvement]},
  ...(root.comptabilite&&b.comptabilite?{comptabilite:regrouperEcritures(root.comptabilite,b.comptabilite,c.id,avant.id,now)}:{}),
  journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'programme' as const,libelle:p.titre+' · '+libelle,ancienneValeur:{montant:avant.montant},nouvelleValeur:{commande:{type:'ajuster_operation',operationId:avant.id,dateISO:avant.dateISO,montant:c.montant}},differenceEstimee:arrondi(b.soldeActuel-root.soldeActuel),commentaire:'Liste mise à jour : seule la différence est comptée.'}]};
}
