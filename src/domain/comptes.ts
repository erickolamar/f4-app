import type {AppStore} from '../store/useAppStore';
import {arrondi,dateValide,jourISO,reserveTotale} from '../programmes/finance';
import {epargneDisponible,disponibleEpargneCompte} from './ressourcesCorrection';
import {appliquerRapprochement,type RapprochementCompte,type LigneRapprochement} from './rapprochementComptes';
export interface CompteF4 {id:string;nom:string;nature:'gestion'|'epargne';inclus:boolean;solde:number}
export interface EcritureCompte {id:string;operationId:string;compteId:string;montant:number;dateISO:string;dateHeure:string;libelle:string;nature:'operation'|'transfert'|'rapprochement'}
export interface ComptabiliteF4 {rapprochements?:RapprochementCompte[];version:1;comptes:CompteF4[];ecritures:EcritureCompte[];gestionDefaut:string;epargneDefaut:string;commandes:string[]}
export type CommandeCompte={id:string;now?:string}&(
 |{type:'initialiser'}|{type:'creer';nom:string;nature:'gestion'|'epargne'}
 |{type:'renommer';compteId:string;nom:string}|{type:'inclure';compteId:string;inclus:boolean}
 |{type:'defaut';compteId:string}|{type:'transfert';de:string;vers:string;montant:number;dateISO:string;note?:string}
 |{type:'rapprocher';compteId:string;solde:number;motif:string;dateISO:string;lignes?:LigneRapprochement[];remplaceRapprochementId?:string}
 |{type:'justifier_rapprochement';rapprochementId:string;motif:string;lignes:LigneRapprochement[]});
const exige=(ok:unknown,message:string)=>{if(!ok)throw Error(message);};
export const totauxComptes=(c:ComptabiliteF4)=>({gestion:arrondi(c.comptes.filter(c=>c.nature==='gestion'&&c.inclus).reduce((n,c)=>n+c.solde,0)),epargne:arrondi(c.comptes.filter(c=>c.nature==='epargne').reduce((n,c)=>n+c.solde,0))});
export function verifierComptabilite(c:ComptabiliteF4){
 exige(c?.version===1&&Array.isArray(c.comptes)&&Array.isArray(c.ecritures)&&Array.isArray(c.commandes),'Registre de comptes invalide.');
 exige(new Set(c.comptes.map(c=>c.id)).size===c.comptes.length,'Comptes en double.');
 exige(c.comptes.every(c=>c.id&&c.nom?.trim()&&['gestion','epargne'].includes(c.nature)&&typeof c.inclus==='boolean'&&Number.isFinite(c.solde)&&(c.nature!=='epargne'||c.solde>=0)),'Compte invalide.');
 exige(c.comptes.some(a=>a.id===c.gestionDefaut&&a.nature==='gestion'&&a.inclus)&&c.comptes.some(a=>a.id===c.epargneDefaut&&a.nature==='epargne'),'Compte par défaut invalide.');
 exige(c.ecritures.every(e=>c.comptes.some(c=>c.id===e.compteId)&&Number.isFinite(e.montant)&&dateValide(e.dateISO)),'Écriture de compte invalide.');
}
/** Pont de compatibilité : les anciens mutateurs sont comptabilisés dans le même set atomique. */
export function synchroniserComptes(root:AppStore,patch:Partial<AppStore>,options?:{gestionId?:string;epargneId?:string;id?:string;dateISO?:string;now?:string;libelle?:string;autoriserHorsGestion?:boolean}):Partial<AppStore>{
 const b=root.comptabilite;if(!b||patch.comptabilite||root.contexteMini)return patch;
 const dg=arrondi((patch.soldeActuel??root.soldeActuel)-root.soldeActuel),de=arrondi((patch.epargne?.solde??root.epargne.solde)-root.epargne.solde);if(!dg&&!de)return patch;
 const nouveauJournal=(patch.journal||[]).filter(j=>!root.journal.some(a=>a.id===j.id)),j=nouveauJournal.slice(-1)[0];
 const now=options?.now||j?.dateHeure||new Date().toISOString(),id=options?.id||j?.id||'compte-'+now,libelle=options?.libelle||j?.libelle||'Mouvement de solde',dateISO=options?.dateISO||jourISO(new Date(now));
 const comptes=b.comptes.map(c=>({...c})),ecritures=[...b.ecritures];
 for(const [montant,compteId,nature] of [[dg,options?.gestionId||b.gestionDefaut,'gestion'],[de,options?.epargneId||b.epargneDefaut,'epargne']] as const){if(!montant)continue;const c=comptes.find(c=>c.id===compteId);exige(c&&c.nature===nature&&(nature==='epargne'||c.inclus||options?.autoriserHorsGestion),'Choisissez un compte de gestion inclus ou un compte d’épargne valide.');if(!c)continue;c.solde=arrondi(c.solde+montant);exige(c.nature!=='epargne'||c.solde>=0,'Ce compte d’épargne ne couvre pas le retrait. Choisissez un autre compte ou transférez entre vos épargnes.');ecritures.push({id:id+'-'+nature,operationId:id,compteId,montant,dateISO,dateHeure:now,libelle,nature:'operation'});}
 const comptabilite={...b,comptes,ecritures};verifierComptabilite(comptabilite);
 // Une correction peut porter sur un compte depuis exclu : son mouvement reste réel,
 // mais seuls les comptes inclus contribuent au solde et à la projection personnels.
 const totaux=totauxComptes(comptabilite),difference=arrondi(totaux.gestion-root.soldeActuel);
 return {...patch,comptabilite,soldeActuel:totaux.gestion,...(patch.journal?{journal:patch.journal.map(j=>j.id===id?{...j,differenceEstimee:difference}:j)}:{})};
}
/** Les virements internes ne sont ni des revenus ni des dépenses de consommation. */
export function appliquerCommandeCompte(root:AppStore,c:CommandeCompte):Partial<AppStore>{
 if(c.type==='rapprocher'||c.type==='justifier_rapprochement')return appliquerRapprochement(root,c);
 return appliquerCommandeCompteSimple(root,c);
}
/** Primitive interne : les rapprochements publics passent par leur registre et leurs justifications. */
export function appliquerCommandeCompteSimple(root:AppStore,c:Exclude<CommandeCompte,{type:'justifier_rapprochement'}>):Partial<AppStore>{
 exige(!root.contexteMini&&!root.contexteRevision,'Gérez les comptes depuis votre F4 personnel.');
 exige(c.id,'Référence requise.');if(root.comptabilite?.commandes.includes(c.id))return {};
 const now=c.now||new Date().toISOString(),date=jourISO(new Date(now));let b=root.comptabilite;
 if(c.type==='initialiser'){
  if(b)return {};
  b={version:1,comptes:[{id:'principal',nom:'Solde principal à répartir',nature:'gestion',inclus:true,solde:root.soldeActuel},{id:'epargne-principale',nom:'Épargne existante',nature:'epargne',inclus:false,solde:root.epargne.solde}],gestionDefaut:'principal',epargneDefaut:'epargne-principale',ecritures:[],commandes:[c.id]};
  return{comptabilite:b,journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'solde',libelle:'Activation des comptes',nouvelleValeur:b,commentaire:'Soldes repris sans inventer l’affectation des anciennes opérations.'}]};
 }
 exige(b,'Activez les comptes avant de les gérer.');if(!b)return {};
 verifierComptabilite(b);b={...b,comptes:b.comptes.map(c=>({...c})),ecritures:[...b.ecritures],commandes:[...b.commandes,c.id]};
 const compte=(id:string)=>{const a=b!.comptes.find(a=>a.id===id);exige(a,'Compte introuvable.');return a!;};
 let libelle='Paramétrage des comptes';const epargne={...root.epargne,transferts:[...root.epargne.transferts]};
 if(c.type==='creer'){exige(c.nom.trim(),'Donnez un nom au compte.');b.comptes.push({id:'compte-'+c.id,nom:c.nom.trim(),nature:c.nature,inclus:c.nature==='gestion',solde:0});libelle='Création du compte · '+c.nom.trim();}
 else if(c.type==='renommer'){exige(c.nom.trim(),'Donnez un nom au compte.');compte(c.compteId).nom=c.nom.trim();}
 else if(c.type==='defaut'){const a=compte(c.compteId);if(a.nature==='gestion'){exige(a.inclus,'Incluez ce compte dans la gestion avant de le choisir par défaut.');b.gestionDefaut=a.id;}else b.epargneDefaut=a.id;}
 else if(c.type==='inclure'){const a=compte(c.compteId);exige(a.nature==='gestion','L’épargne reste distincte du solde disponible.');exige(c.inclus||a.id!==b.gestionDefaut,'Choisissez d’abord un autre compte de gestion par défaut.');if(!c.inclus)exige(![...root.charges,...root.engagements,...root.besoins,...root.entrees].some(p=>p.compteDefaut===a.id),'Des postes utilisent encore ce compte. Modifiez leur compte dans la consultation avant de le retirer de la gestion.');if(!c.inclus)exige(!root.programmes.mouvements.some(m=>m.statut==='prevu'&&m.compteGestionId===a.id&&(m.source==='principal'||m.destination==='principal')),'Ce compte est utilisé par un financement prévu de Mini F4. Traitez cette prévision dans le projet avant de le retirer.');a.inclus=c.inclus;libelle=(c.inclus?'Inclure':'Retirer')+' du solde de gestion · '+a.nom;}
 else{
  exige(dateValide(c.dateISO)&&c.dateISO<=date,'Indiquez une date réelle valide.');
  const poster=(a:CompteF4,montant:number,nature:EcritureCompte['nature'])=>{a.solde=arrondi(a.solde+montant);b!.ecritures.push({id:c.id+'-'+a.id,operationId:c.id,compteId:a.id,montant,dateISO:c.dateISO,dateHeure:now,libelle,nature});};
  if(c.type==='rapprocher'){exige(Number.isFinite(c.solde)&&Math.abs(c.solde)<=1e12&&c.motif.trim(),'Solde et justification requis.');const a=compte(c.compteId);libelle='Rapprochement · '+a.nom+' · '+c.motif.trim();poster(a,arrondi(c.solde-a.solde),'rapprochement');}
  else{exige(Number.isFinite(c.montant)&&arrondi(c.montant)>0&&c.montant<=1e12&&c.de!==c.vers,'Montant positif et deux comptes différents requis.');const de=compte(c.de),vers=compte(c.vers);exige(c.montant<=de.solde,'Le compte source ne couvre pas le transfert.');
   if(de.nature==='epargne')exige(c.montant<=disponibleEpargneCompte(root,de.id),'Ce compte d’épargne finance déjà une mobilisation prévue. Réaffectez-la dans la Consultation avant de déplacer cette réserve.');
   libelle=de.nom+' → '+vers.nom+(c.note?' · '+c.note:'');poster(de,-arrondi(c.montant),'transfert');poster(vers,arrondi(c.montant),'transfert');
   if(de.nature!==vers.nature)epargne.transferts.push({id:c.id,date:now,dateISO:c.dateISO,montant:arrondi(c.montant),sens:vers.nature==='epargne'?'vers_epargne':'vers_solde',type:'epargne_pure',commentaire:libelle});
  }
 }
 verifierComptabilite(b);const totaux=totauxComptes(b);
 epargne.transferts=epargne.transferts.map(t=>t.id===c.id?{...t,effetSoldeGestion:arrondi(totaux.gestion-root.soldeActuel)}:t);
 // Les fonds réservés des projets et les mobilisations prévues ne sont jamais libérés par un virement.
 if(c.type!=='rapprocher'&&totaux.gestion<root.soldeActuel)exige(totaux.gestion>=Math.min(root.soldeActuel,Math.max(0,reserveTotale(root.programmes))),'Des fonds sont réservés aux Mini F4 : libérez leur réserve avant ce transfert.');
 if(c.type!=='rapprocher'&&totaux.epargne<root.epargne.solde)exige(root.epargne.solde-totaux.epargne<=epargneDisponible(root),'Une part de l’épargne finance déjà une entrée prévue.');
 return{comptabilite:b,soldeActuel:totaux.gestion,epargne:{...epargne,solde:totaux.epargne},journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'solde',libelle,ancienneValeur:{comptes:root.comptabilite?.comptes,gestionDefaut:root.comptabilite?.gestionDefaut,epargneDefaut:root.comptabilite?.epargneDefaut},nouvelleValeur:c,differenceEstimee:arrondi(totaux.gestion-root.soldeActuel)}]};
}
