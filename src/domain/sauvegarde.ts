import {verifierConstatsPlacements} from './patrimoine';
import {verifierRevues} from './revuesPeriodiques';
import {verifierComptabilite,totauxComptes} from './comptes';
import {verifierRapprochements} from './rapprochementComptes';
import type {AppStore} from '../store/useAppStore';
import {verifierBudget,type ChargeBudget} from './budgets';
import {dateValide,dateLocale} from '../programmes/finance';
/** Format portable versionné. L'import ne touche jamais au stockage avant validation. */
export const FORMAT_SAUVEGARDE='f4-sauvegarde';
const collections=['charges','engagements','besoins','entrees','validations','reglements','journal','imprevus','investissements','epargnesRegulieres','ajustementsSolde'];
function objet(v:any){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function controler(v:any,niveau=0){
 if(niveau>100)throw Error('Sauvegarde trop imbriquée.');
 if(typeof v==='number'&&!Number.isFinite(v))throw Error('Nombre invalide dans la sauvegarde.');
 if(v&&typeof v==='object')for(const [k,x]of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Clé non autorisée dans la sauvegarde.');controler(x,niveau+1);}
}
export function lireSauvegarde(texte:string):Record<string,any>{
 if(texte.length>50*1024*1024)throw Error('Sauvegarde trop volumineuse (maximum 50 Mo).');
 let v:any;try{v=JSON.parse(texte);}catch{throw Error('Ce fichier ne contient pas un JSON lisible.');}
 if(v?.format===FORMAT_SAUVEGARDE){if(v.version!==1)throw Error('Version de sauvegarde non prise en charge.');v=v.donnees;}
 else if(v?.format==='f4-sauvegarde-brute'){const brut=v.stockage?.['miniF4-storage-v2'];if(typeof brut!=='string')throw Error('Données principales absentes de la copie brute.');return lireSauvegarde(brut);}
 else if(objet(v?.state)){if(v.version!==undefined&&v.version!==0)throw Error('Version de stockage non prise en charge.');v=v.state;}
 if(!objet(v)||typeof v.soldeActuel!=='number'||!Number.isFinite(v.soldeActuel))throw Error('Sauvegarde F4 invalide : solde manquant ou invalide.');
 for(const c of collections)if(!Array.isArray(v[c]))throw Error('Sauvegarde F4 incomplète : '+c+'.');
 for(const c of ['charges','engagements','besoins','entrees'])for(const x of v[c])if(!objet(x)||typeof x.id!=='string'||typeof x.libelle!=='string'||typeof x.montant!=='number'||!Number.isFinite(x.montant)||x.montant<0)throw Error('Poste financier invalide : '+c+'.');
 for(const c of v.charges){if(c.budget)verifierBudget(c as ChargeBudget);if(c.suiviEcheance&&(!dateValide(c.suiviEcheance.debutISO)||!['automatique','validation'].includes(c.suiviEcheance.mode)||c.suiviEcheance.persistante&&!['Mensuel','Ponctuel'].includes(c.periode)&&!c.echelonne))throw Error('Règle de suivi d’échéance invalide.');}
 const traitements=v.suiviFinancier?.traitementsEcheances;if(traitements!==undefined){if(!Array.isArray(traitements)||new Set(traitements.map((t:any)=>t.id)).size!==traitements.length)throw Error('Registre de traitement des échéances invalide.');for(const t of traitements){const preuve=v.journal.find((j:any)=>j.id===t.id)?.nouvelleValeur;if(!t.id||!dateValide(t.source?.dateISO)||!['charge','besoin'].includes(t.source.type)||!['engagement','economie','attente'].includes(t.action)||!(t.montantInitial>0)||!Number.isFinite(new Date(t.dateHeure).getTime())||preuve?.type!=='traiter_echeance'||preuve.action!==t.action||JSON.stringify(preuve.source)!==JSON.stringify(t.source)||!v.suiviFinancier.commandes.includes(t.id)||t.annulePar&&!v.suiviFinancier.commandes.includes(t.annulePar))throw Error('Traitement d’échéance sans preuve correspondante.');}}

 if(!objet(v.profile)||typeof v.onboardingDone!=='boolean')throw Error('Profil F4 incomplet.');
 if(v.programmes&&v.programmes.schemaVersion!==1)throw Error('Version des Mini F4 non prise en charge.');
 if(v.epargne&&(typeof v.epargne.solde!=='number'||!Number.isFinite(v.epargne.solde)))throw Error('Solde d’épargne invalide.');
 for(const [liste,champ]of [[v.validations,'montantReel'],[v.programmes?.operations||[],'montant'],[v.programmes?.mouvements||[],'montant'],[v.suiviFinancier?.encaissements||[],'montant']] as const)for(const x of liste){
  if(!objet(x)||typeof x.id!=='string'||typeof x[champ]!=='number'||!Number.isFinite(x[champ]))throw Error('Écriture financière invalide dans la sauvegarde.');
  if(x[champ]<0){const origine=liste.find((o:any)=>o.id===x.annulationDe);if(!origine||origine.annulePar!==x.id||origine[champ]!==-x[champ])throw Error('Contre-écriture négative sans opération d’origine vérifiable.');}
 }
 for(const [cle,champs] of [['programmes',['items','lignes','mouvements','operations','evenements','rapports','commandes']],['suiviFinancier',['commandes','decisions','encaissements']],['epargne',['transferts']]] as const){if(v[cle]!==undefined){if(!objet(v[cle]))throw Error('Collection invalide : '+cle);for(const c of champs)if(!Array.isArray(v[cle][c]))throw Error('Collection incomplète : '+cle+'.'+c);}}
 if(v.comptabilite){verifierComptabilite(v.comptabilite);const t=totauxComptes(v.comptabilite);if(Math.abs(t.gestion-v.soldeActuel)>.005||Math.abs(t.epargne-(v.epargne?.solde||0))>.005)throw Error('Les soldes des comptes ne correspondent pas aux totaux de la sauvegarde.');}
 for(const p of v.validations){const a=p.affectationBudget;if(a&&(!objet(a)||a.chargeId!==p.chargeId||!dateValide(a.debutISO)||!dateValide(a.finISO)||a.finISO<a.debutISO||Math.round((dateLocale(a.finISO).getTime()-dateLocale(a.debutISO).getTime())/86400000)>730||!Number.isFinite(a.plafond)||a.plafond<=0))throw Error('Affectation de budget invalide dans la sauvegarde.');}
 const clotures=v.suiviFinancier?.cloturesBudget;
 if(clotures!==undefined){if(!Array.isArray(clotures)||new Set(clotures.map((c:any)=>c.id)).size!==clotures.length)throw Error('Registre de clôture des budgets invalide.');for(const c of clotures){
  if(!objet(c)||c.version!==1||!c.id||!['validation','automatique'].includes(c.mode)||!dateValide(c.debutISO)||!dateValide(c.finISO)||!dateValide(c.dateValidation)||c.dateValidation<=c.finISO||typeof c.empreinte!=='string'||!objet(c.configuration)||c.configuration.id!==c.chargeId||c.configuration.montant!==c.plafond||![c.plafond,c.depense,c.economie,c.depassement].every(Number.isFinite)||c.depense<0||Math.abs(c.economie-Math.max(0,c.plafond-c.depense))>.005||Math.abs(c.depassement-Math.max(0,c.depense-c.plafond))>.005)throw Error('Bilan de budget invalide dans la sauvegarde.');verifierBudget(c.configuration as ChargeBudget);
 }}
 for(const [liste,champ,sens]of [[v.validations,'montantReel',-1],[v.suiviFinancier?.encaissements||[],'montant',1],[v.epargne?.transferts||[],'montant',0]] as const)for(const x of liste){
  if(x.compteGestionId!==undefined&&(!v.comptabilite||!v.comptabilite.comptes.some((c:any)=>c.id===x.compteGestionId&&c.nature==='gestion')))throw Error('Compte d’origine d’une opération introuvable dans la sauvegarde.');
  if(x.compteEpargneId!==undefined&&(!v.comptabilite||!v.comptabilite.comptes.some((c:any)=>c.id===x.compteEpargneId&&c.nature==='epargne')))throw Error('Compte d’épargne d’une opération introuvable dans la sauvegarde.');
  const effet=x.effetSoldeGestion;
  if(effet!==undefined&&(typeof effet!=='number'||!Number.isFinite(effet)||Math.abs(effet)>.005&&Math.abs(effet-(sens?sens*x[champ]:(x.sens==='vers_solde'?1:-1)*x[champ]))>.005))throw Error('Effet d’une opération sur le solde suivi invalide.');
 }
 for(const e of v.entrees){const f=e.financement;if(!f)continue;for(const [id,nature] of [[f.compteEpargneId,'epargne'],[f.compteGestionId,'gestion']])if(id!==undefined&&(!v.comptabilite||!v.comptabilite.comptes.some((c:any)=>c.id===id&&c.nature===nature)))throw Error('Compte d’une ressource prévue introuvable dans la sauvegarde.');}
 for(const j of v.journal){const r=j.nouvelleValeur;if(j.typeObjet==='investissement'&&j.id?.startsWith('retour-')&&r?.compteReceptionId!==undefined&&(!v.comptabilite||!v.comptabilite.comptes.some((c:any)=>c.id===r.compteReceptionId&&c.nature===(r.versEpargne?'epargne':'gestion'))))throw Error('Compte de réception d’un retour introuvable dans la sauvegarde.');}
 for(const [liste,operation]of [[v.programmes?.mouvements||[],false],[v.programmes?.operations||[],true]] as const)for(const x of liste){
  if(x.compteGestionId!==undefined&&(!v.comptabilite||!v.comptabilite.comptes.some((c:any)=>c.id===x.compteGestionId&&c.nature==='gestion')||operation&&x.compte!=='principal'||!operation&&x.source!=='principal'&&x.destination!=='principal'))throw Error('Compte personnel d’une opération Mini F4 invalide.');
  if(operation&&x.effetSoldeGestion!==undefined&&(!Number.isFinite(x.effetSoldeGestion)||Math.abs(x.effetSoldeGestion)>.005&&Math.abs(x.effetSoldeGestion-(x.nature==='entree'?1:-1)*x.montant)>.005))throw Error('Effet Mini F4 sur le solde suivi invalide.');
 }
 verifierConstatsPlacements(v as AppStore);verifierRevues(v as AppStore);verifierRapprochements(v as AppStore);controler(v);return v;
}
export function creerSauvegarde(donnees:unknown,date=new Date().toISOString()){
 const brut=JSON.parse(JSON.stringify(donnees));lireSauvegarde(JSON.stringify(brut));
 return{format:FORMAT_SAUVEGARDE,version:1,date,donnees:brut};
}
/** Une restauration remplace les données, sans importer des fonctions ou des clés étrangères. */
export function donneesRestaurees(defaut:Record<string,any>,v:Record<string,any>){
 const resultat:Record<string,any>={};for(const [k,d]of Object.entries(defaut))if(typeof d!=='function')resultat[k]=v[k]===undefined?(d===undefined?undefined:JSON.parse(JSON.stringify(d))):v[k];
 // Ces marqueurs décrivent une vue temporaire et ne doivent pas survivre à une restauration.
 delete resultat.contexteMini;resultat.contexteRevision=false;return resultat;
}
