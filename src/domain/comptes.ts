import {registreVide} from './resultatsTypes';
import type {AppStore} from '../store/useAppStore';
import {arrondi,dateValide,jourISO,reserveTotale} from '../programmes/finance';
import {epargneDisponible,disponibleEpargneCompte,reserveEpargneCompte} from './ressourcesCorrection';
import {enregistrerDepensesCoffre} from './coffreDepense';
import {prendreDuPlan,ajouterAuPlan,modifierDansPlan,verserAuPlan,type PlanF4} from './coffrePlan';
import {appliquerRapprochement,type RapprochementCompte,type LigneRapprochement} from './rapprochementComptes';
import {protegeSur,soldeLibre,montantCoffre,payeLigne,resteLigne,avanceLigne,type NatureLigne,type PaiementLigne,verifierCoffres,exigerOuverture,type CoffreF4,type ModeleCoffre,type OuvertureCoffre,type ObjectifCoffre} from './coffre';
export interface CompteF4 {id:string;nom:string;nature:'gestion'|'epargne';inclus:boolean;solde:number;/** Réserve confiée : l’argent n’est pas à l’utilisateur, il n’est pas compté dans son épargne. */aAutrui?:boolean;fenetre?:import('./fenetresArgent').ReglageFenetre}
export interface EcritureCompte {id:string;operationId:string;compteId:string;montant:number;dateISO:string;dateHeure:string;libelle:string;nature:'operation'|'transfert'|'rapprochement'}
export interface ComptabiliteF4 {rapprochements?:RapprochementCompte[];version:1;comptes:CompteF4[];ecritures:EcritureCompte[];gestionDefaut:string;epargneDefaut:string;commandes:string[];coffres?:CoffreF4[]}
export type CommandeCompte={id:string;now?:string}&(
 |{type:'initialiser'}|{type:'creer';nom:string;nature:'gestion'|'epargne'}
 /** Soldes dits au départ : créer le compte avec son montant, puis pouvoir changer son rôle ou le retirer. */
 |{type:'declarer';nom:string;nature:'gestion'|'epargne';solde:number}|{type:'nature';compteId:string;nature:'gestion'|'epargne'}|{type:'supprimer';compteId:string}
 |{type:'autrui';compteId:string;aAutrui:boolean}
 |{type:'renommer';compteId:string;nom:string}|{type:'inclure';compteId:string;inclus:boolean}
 |{type:'coffre_creer';nom:string;modele:ModeleCoffre;compteId?:string;montant:number;ouverture?:OuvertureCoffre;code?:number[];lieux?:string[];objectif?:ObjectifCoffre}|{type:'coffre_alimenter';coffreId:string;compteId:string;montant:number}|{type:'coffre_retirer';coffreId:string;compteId:string;montant:number;motif?:'objectif'}
 |{type:'coffre_prendre';coffreId:string;sourceType:NatureLigne;sourceId:string;montant:number}|{type:'coffre_ligne_retirer';coffreId:string;ligneId:string}
 |{type:'coffre_ligne_payee';coffreId:string;ligneId:string;montant:number;mode:'courant'|'hors';compteId?:string}|{type:'coffre_regulariser';coffreId:string;ligneId:string;rembourser:boolean}
 |{type:'coffre_emplacement';coffreId:string;nom:string;montant:number;lieu?:string}|{type:'coffre_supprimer';coffreId:string;versCoffre?:string}
 |{type:'coffre_modele';coffreId:string;modele:ModeleCoffre}|{type:'coffre_archiver';coffreId:string}
 |{type:'coffre_objectif';coffreId:string;objectif:ObjectifCoffre}|{type:'coffre_ouverture';coffreId:string;ouverture:OuvertureCoffre;code?:number[];lieux?:string[]}
 |{type:'coffre_ligne';coffreId:string;libelle:string;montant:number}|{type:'coffre_payer';coffreId:string;compteId:string;lignes:string[];montants?:Record<string,number>;valider?:boolean}
 |{type:'coffre_ligne_modifier';coffreId:string;ligneId:string;nature?:NatureLigne;dateISO?:string;libelle?:string;montant?:number}|{type:'coffre_annuler';coffreId:string;ligneId:string}
 |{type:'coffre_renommer';coffreId:string;nom:string}|{type:'coffre_lieu';coffreId:string;compteId:string;lieu:string}|{type:'coffre_ordre';coffreId:string;ordre:string[]}
 |{type:'defaut';compteId:string}|{type:'transfert';de:string;vers:string;montant:number;dateISO:string;note?:string}
 |{type:'rapprocher';compteId:string;solde:number;motif:string;dateISO:string;lignes?:LigneRapprochement[];remplaceRapprochementId?:string}
 |{type:'justifier_rapprochement';rapprochementId:string;motif:string;lignes:LigneRapprochement[]});
const exige=(ok:unknown,message:string)=>{if(!ok)throw Error(message);};
export const totauxComptes=(c:ComptabiliteF4)=>({gestion:arrondi(c.comptes.filter(c=>c.nature==='gestion'&&c.inclus).reduce((n,a)=>n+a.solde-protegeSur(c,a.id),0)),epargne:arrondi(c.comptes.filter(c=>c.nature==='epargne'&&!c.aAutrui).reduce((n,c)=>n+c.solde,0))});
export function verifierComptabilite(c:ComptabiliteF4){
 exige(c?.version===1&&Array.isArray(c.comptes)&&Array.isArray(c.ecritures)&&Array.isArray(c.commandes),'Registre de comptes invalide.');
 exige(new Set(c.comptes.map(c=>c.id)).size===c.comptes.length,'Comptes en double.');
 exige(c.comptes.every(c=>c.id&&c.nom?.trim()&&['gestion','epargne'].includes(c.nature)&&typeof c.inclus==='boolean'&&Number.isFinite(c.solde)&&(c.nature!=='epargne'||c.solde>=0)),'Compte invalide.');
 exige(c.comptes.some(a=>a.id===c.gestionDefaut&&a.nature==='gestion'&&a.inclus)&&c.comptes.some(a=>a.id===c.epargneDefaut&&a.nature==='epargne'),'Compte par défaut invalide.');
 exige(!c.comptes.some(a=>a.aAutrui&&(a.nature!=='epargne'||a.id===c.epargneDefaut)),'Un argent confié reste une réserve à part.');
 verifierCoffres(c);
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
/** Protéger ou libérer une somme : le solde du compte ne change pas, seul l'argent utilisable change. */
const estCoffre=(c:CommandeCompte):c is Extract<CommandeCompte,{type:`coffre_${string}`}>=>c.type.startsWith('coffre_');
function commandeCoffre(root:AppStore,b:ComptabiliteF4,c:Extract<CommandeCompte,{type:`coffre_${string}`}>,date:string):string{
 const liste=b.coffres!;
 const proteger=(coffre:CoffreF4,compteId:string,montant:number,type:'creation'|'depot')=>{
  const a=b.comptes.find(a=>a.id===compteId);exige(a&&!a.aAutrui,'Choisissez un compte à vous.');if(!a)return;
  const libre=a.nature==='epargne'?disponibleEpargneCompte({...root,comptabilite:b},a.id):soldeLibre(b,a);
  exige(montant<=libre,'Ce compte ne couvre pas ce montant.');
  const x=coffre.affectations.find(x=>x.compteId===a.id);if(x)x.montant=arrondi(x.montant+montant);else coffre.affectations.push({compteId:a.id,montant});
  coffre.mouvements.push({id:c.id,type,dateISO:date,compteId:a.id,montant,solde:montantCoffre(coffre)});
 };
 const valide=(m:number)=>{exige(Number.isFinite(m)&&arrondi(m)===m&&m>0&&m<=1e12,'Indiquez un montant positif.');return m;};
 if(c.type==='coffre_creer'){
  exige(c.nom.trim(),'Donnez un nom au coffre.');
  const coffre:CoffreF4={id:'coffre-'+c.id,nom:c.nom.trim(),modele:c.modele,creeLe:date,affectations:[],mouvements:[]};
  if(c.ouverture){exigerOuverture(c.ouverture,c.code,c.lieux);coffre.ouverture=c.ouverture;if(c.ouverture==='combinaison')coffre.code=[...c.code!];if(c.ouverture==='secrets')coffre.lieux=[...c.lieux!];}
  if(c.objectif)coffre.objectif={montant:valide(c.objectif.montant),libelle:c.objectif.libelle.trim(),depuis:date};
  if(c.montant){exige(c.compteId,'Choisissez le compte où se trouve cet argent.');proteger(coffre,c.compteId!,valide(c.montant),'creation');}
  else coffre.mouvements.push({id:c.id,type:'creation',dateISO:date,montant:0,solde:0});
  liste.push(coffre);return 'Coffre-fort créé · '+coffre.nom;
 }
 const coffre=liste.find(x=>x.id===c.coffreId&&!x.archive);exige(coffre,'Coffre introuvable.');if(!coffre)return '';
 if(c.type==='coffre_emplacement'){
  // Un nouvel emplacement : de l’argent pas encore dit à F4, créé comme compte et posé aussitôt au coffre.
  const nom=c.nom.trim();exige(nom,'Donnez un nom à cet emplacement.');exige(!b.comptes.some(a=>a.nom.trim().toLocaleLowerCase()===nom.toLocaleLowerCase()),'Ce nom existe déjà : choisissez-le dans la liste.');
  const id='compte-'+c.id,m=valide(c.montant);b.comptes.push({id,nom,nature:'gestion',inclus:true,solde:m});proteger(coffre,id,m,'depot');
  if(c.lieu?.trim())coffre.affectations=coffre.affectations.map(x=>x.compteId===id?{...x,lieu:c.lieu!.trim()}:x);
  return 'Nouvel emplacement au coffre · '+nom;
 }
 if(c.type==='coffre_supprimer'){
  // Rien ne bouge sur les comptes : le coffre lâche l’argent, ou un autre coffre le reprend. Le carnet est gardé.
  const autre=c.versCoffre?liste.find(x=>x.id===c.versCoffre&&!x.archive&&x.id!==coffre.id):undefined;exige(!c.versCoffre||autre,'Coffre introuvable.');
  coffre.affectations.slice().forEach((x,k)=>{
   coffre.affectations=coffre.affectations.filter(y=>y.compteId!==x.compteId);
   coffre.mouvements.push({id:c.id+'-s'+k,type:'retrait',motif:'objectif',dateISO:date,compteId:x.compteId,montant:x.montant,solde:montantCoffre(coffre)});
   if(autre){const y=autre.affectations.find(y=>y.compteId===x.compteId);if(y)y.montant=arrondi(y.montant+x.montant);else autre.affectations.push({...x});autre.mouvements.push({id:c.id+'-r'+k,type:'depot',dateISO:date,compteId:x.compteId,montant:x.montant,solde:montantCoffre(autre)});}
  });
  coffre.archive=true;return 'Coffre supprimé · '+coffre.nom;
 }
 if(c.type==='coffre_objectif'){const avant=coffre.objectif,montant=valide(c.objectif.montant),libelle=c.objectif.libelle.trim();coffre.objectif={montant,libelle,depuis:avant&&avant.montant===montant&&avant.libelle===libelle?avant.depuis:date};return 'Objectif du coffre · '+coffre.nom;}
 if(c.type==='coffre_ouverture'){exigerOuverture(c.ouverture,c.code,c.lieux);coffre.ouverture=c.ouverture;coffre.code=c.ouverture==='combinaison'?[...c.code!]:undefined;coffre.lieux=c.ouverture==='secrets'?[...c.lieux!]:undefined;return 'Ouverture du coffre · '+coffre.nom;}
 if(c.type==='coffre_ligne'){exige(coffre.objectif,'Donnez d’abord un objectif au coffre.');exige(c.libelle.trim(),'Nommez la ligne.');const m=valide(c.montant);(coffre.liste||=[]).push({id:c.id,libelle:c.libelle.trim(),montant:m,nature:'investissement',source:{id:'coffre-ligne-'+c.id,total:m,objet:{}}});return 'Liste du coffre · '+coffre.nom;}
 // La prise sur le plan et le retour au plan touchent aussi le plan : ils sont terminés par l’appelant.
 if(c.type==='coffre_prendre'){exige(coffre.objectif,'Donnez d’abord un objectif au coffre.');return 'Liste du coffre · '+coffre.nom;}
 if(c.type==='coffre_ligne_retirer'){const l=coffre.liste?.find(l=>l.id===c.ligneId);exige(l,'Ligne introuvable.');exige(!avanceLigne(l!),'Régularisez d’abord la somme avancée.');coffre.liste=coffre.liste!.filter(x=>x.id!==c.ligneId);return 'Retiré de la liste · '+l!.libelle;}
 if(c.type==='coffre_ligne_modifier'){
  exige(coffre.liste?.some(l=>l.id===c.ligneId),'Ligne introuvable.');exige(!c.dateISO||dateValide(c.dateISO),'Indiquez une date valide.');
  const avant=coffre.liste!.find(l=>l.id===c.ligneId)!;
  if(c.montant!==undefined){valide(c.montant);exige(c.montant>=payeLigne(avant),'Le montant ne peut pas être inférieur à ce qui est déjà payé.');}
  if(c.libelle!==undefined)exige(c.libelle.trim(),'Nommez la ligne.');
  coffre.liste=coffre.liste!.map(l=>l.id!==c.ligneId?l:{...l,...(c.libelle!==undefined?{libelle:c.libelle.trim()}:{}),...(c.montant!==undefined?{montant:c.montant,payeLe:payeLigne(l)>=c.montant?l.payeLe||date:undefined,paiements:l.paiements||(l.payeLe?[{id:'ancien-'+l.id,montant:l.montant,dateISO:l.payeLe,compteId:''}]:undefined)}:{}),...(c.nature?{nature:c.nature}:{}),...(c.dateISO!==undefined?{dateISO:c.dateISO||undefined}:{})});return 'Liste du coffre · '+coffre.nom;
 }
 // Confirmer un paiement : l'argent a été réglé hors de F4, il quitte le coffre et son compte.
 const bouger=(compteId:string,montant:number,libelle:string)=>{
  const a=b.comptes.find(a=>a.id===compteId);exige(a,'Compte introuvable.');if(!a)return;a.solde=arrondi(a.solde+montant);
  b.ecritures.push({id:c.id+'-'+a.id,operationId:c.id,compteId:a.id,montant,dateISO:date,dateHeure:c.now||date+'T12:00:00.000Z',libelle,nature:'operation'});
 };
 if(c.type==='coffre_ligne_payee'){
  const l=coffre.liste?.find(l=>l.id===c.ligneId);exige(l,'Ligne introuvable.');const m=valide(c.montant);exige(m<=resteLigne(l!),'Le paiement dépasse ce qui reste sur « '+l!.libelle+' ».');
  exige(c.mode==='courant'&&c.compteId,'Choisissez le compte qui a payé.');
  if(c.compteId){const a=b.comptes.find(a=>a.id===c.compteId);exige(a&&!a.aAutrui,'Choisissez un compte à vous.');exige(m<=a!.solde&&m<=soldeLibre(b,a!),'Ce compte ne couvre pas ce montant.');bouger(c.compteId,-m,'Payé · '+l!.libelle);}
  const n={...l!,paiements:[...(l!.paiements||(l!.payeLe?[{id:'ancien-'+l!.id,montant:l!.montant,dateISO:l!.payeLe,compteId:''}]:[])),{id:c.id,montant:m,dateISO:date,compteId:c.compteId||'',mode:c.mode,enCours:true}]};
  coffre.liste=coffre.liste!.map(x=>x.id!==n.id?x:{...n,payeLe:payeLigne(n)>=n.montant?date:undefined});
  return 'Avancé par le compte courant · '+l!.libelle;
 }
 if(c.type==='coffre_regulariser'){
  const l=coffre.liste?.find(l=>l.id===c.ligneId),du=l?avanceLigne(l):0;exige(du,'Rien à régulariser sur cette ligne.');
  let dest='';
  if(c.rembourser){
   exige(du<=montantCoffre(coffre),'Il n’y a pas assez au coffre.');
   dest=l!.paiements!.find(p=>p.mode==='courant')!.compteId||b.gestionDefaut;
   // Le coffre rend au compte courant : d’abord son propre argent déjà là, puis les autres mini coffres.
   const ordre=[...coffre.affectations].sort((x,y)=>Number(y.compteId===dest)-Number(x.compteId===dest));let reste=du,recu=0,k=0;
   for(const x of ordre){const m=arrondi(Math.min(reste,x.montant));if(!m)continue;reste=arrondi(reste-m);
    coffre.affectations=coffre.affectations.map(y=>y.compteId===x.compteId?{...y,montant:arrondi(y.montant-m)}:y).filter(y=>y.montant>0);
    if(x.compteId!==dest){bouger(x.compteId,-m,'Remboursement · '+l!.libelle);recu=arrondi(recu+m);}
    coffre.mouvements.push({id:c.id+'-'+k++,type:'retrait',motif:'objectif',dateISO:date,compteId:x.compteId,montant:m,solde:montantCoffre(coffre)});
   }
   if(recu)bouger(dest,recu,'Remboursement · '+l!.libelle);
  }
  coffre.liste=coffre.liste!.map(y=>y.id!==c.ligneId?y:{...y,paiements:y.paiements!.map(p=>p.mode!=='courant'?p:c.rembourser?{...p,mode:undefined,enCours:undefined,valideLe:date}:{...p,mode:'hors' as const})});
  return (c.rembourser?'Compte courant remboursé · ':'Laissé au compte courant · ')+l!.libelle;
 }
 if(c.type==='coffre_payer'){
  const figer=c.valider!==false;
  const l=(coffre.liste||[]).filter(x=>c.lignes.includes(x.id)&&resteLigne(x)>0);
  const part=(x:(typeof l)[number])=>{const m=c.montants?.[x.id];if(m===undefined)return resteLigne(x);exige(valide(m)<=resteLigne(x),'Le paiement dépasse ce qui reste sur « '+x.libelle+' ».');return m;};
  const parts=new Map(l.map(x=>[x.id,part(x)])),total=arrondi(Array.from(parts.values()).reduce((n,m)=>n+m,0));
  exige(l.length||figer&&(coffre.liste||[]).some(x=>x.paiements?.some(p=>p.enCours)),'Cochez au moins une ligne.');
  // Le mini coffre choisi paie d'abord ; s'il ne suffit pas, les suivants complètent.
  const sources=[...coffre.affectations.filter(x=>x.compteId===c.compteId),...coffre.affectations.filter(x=>x.compteId!==c.compteId)].map(x=>({compteId:x.compteId,dispo:x.montant}));
  exige(!total||coffre.affectations.some(x=>x.compteId===c.compteId),'Mini coffre introuvable.');
  exige(total<=montantCoffre(coffre),'Le coffre ne contient pas assez.');
  const tranches=new Map<string,{compteId:string;montant:number}[]>(),sorties=new Map<string,{montant:number;libelles:string[]}>();
  let k=0;
  for(const y of l){let du=parts.get(y.id)!;
   while(du>0&&k<sources.length){const src=sources[k],m=arrondi(Math.min(du,src.dispo));
    if(m>0){(tranches.get(y.id)||tranches.set(y.id,[]).get(y.id)!).push({compteId:src.compteId,montant:m});const t=sorties.get(src.compteId)||{montant:0,libelles:[]};t.montant=arrondi(t.montant+m);t.libelles.push(y.libelle);sorties.set(src.compteId,t);src.dispo=arrondi(src.dispo-m);du=arrondi(du-m);}
    if(src.dispo<=0)k++;
   }
  }
  const idPaiement=(compteId:string)=>sorties.size>1?c.id+'-'+compteId:c.id;
  for(const [compteId,t] of Array.from(sorties)){
   const x=coffre.affectations.find(x=>x.compteId===compteId)!;x.montant=arrondi(x.montant-t.montant);coffre.affectations=coffre.affectations.filter(x=>x.montant>0);
   bouger(compteId,-t.montant,'Payé · '+t.libelles.join(', '));
   coffre.mouvements.push({id:idPaiement(compteId),type:'retrait',motif:'objectif',dateISO:date,compteId,montant:t.montant,solde:montantCoffre(coffre)});
  }
  coffre.liste=coffre.liste!.map(y=>{
   const neufs=(tranches.get(y.id)||[]).map(t=>({id:idPaiement(t.compteId),montant:t.montant,dateISO:date,compteId:t.compteId,enCours:true})),anciens=y.paiements||(y.payeLe?[{id:'ancien-'+y.id,montant:y.montant,dateISO:y.payeLe,compteId:''}]:[]);
   let paiements:PaiementLigne[]=[...anciens,...neufs];
   if(figer)paiements=paiements.map(p=>p.enCours?{...p,enCours:undefined,validation:c.id,valideLe:date}:p);
   if(!paiements.length)return y;
   const n={...y,paiements};return{...n,payeLe:payeLigne(n)>=n.montant?n.payeLe||date:undefined};
  });
  return (figer?'Payé pour l’objectif · ':'Enregistré en cours · ')+coffre.nom;
 }
 if(c.type==='coffre_annuler'){
  const y=coffre.liste?.find(x=>x.id===c.ligneId),ouverts=(y?.paiements||[]).filter(p=>p.enCours);exige(ouverts.length,'Ce paiement est déjà validé.');
  for(const p of ouverts){
   // Payé hors du coffre : seul le compte débité, s’il y en a un, retrouve son argent.
   if(p.mode&&!p.compteId)continue;
   if(!p.mode){const x=coffre.affectations.find(x=>x.compteId===p.compteId);if(x)x.montant=arrondi(x.montant+p.montant);else coffre.affectations.push({compteId:p.compteId,montant:p.montant});}
   const a=b.comptes.find(a=>a.id===p.compteId);exige(a,'Compte introuvable.');a!.solde=arrondi(a!.solde+p.montant);
   b.ecritures.push({id:c.id+'-'+p.id+'-'+p.compteId,operationId:c.id,compteId:p.compteId,montant:p.montant,dateISO:date,dateHeure:c.now||date+'T12:00:00.000Z',libelle:'Annulé · '+y!.libelle,nature:'operation'});
   coffre.mouvements=coffre.mouvements.map(m=>m.id===p.id?{...m,montant:arrondi(m.montant-p.montant)}:m).filter(m=>m.type!=='retrait'||m.montant>0);
  }
  coffre.liste=coffre.liste!.map(x=>x.id===c.ligneId?{...x,payeLe:undefined,paiements:x.paiements!.filter(p=>!p.enCours)}:x);
  return 'Paiement annulé · '+coffre.nom;
 }
 if(c.type==='coffre_renommer'){exige(c.nom.trim(),'Donnez un nom au coffre.');coffre.nom=c.nom.trim();return 'Nom du coffre · '+coffre.nom;}
 if(c.type==='coffre_lieu'){exige(coffre.affectations.some(x=>x.compteId===c.compteId),'Mini coffre introuvable.');coffre.affectations=coffre.affectations.map(x=>x.compteId===c.compteId?{...x,lieu:c.lieu.trim()||undefined}:x);return 'Emplacement noté · '+coffre.nom;}
 if(c.type==='coffre_ordre'){const rang=(id:string)=>{const i=c.ordre.indexOf(id);return i<0?c.ordre.length:i;};coffre.affectations=[...coffre.affectations].sort((a,b)=>rang(a.compteId)-rang(b.compteId));return 'Ordre des mini coffres · '+coffre.nom;}
 if(c.type==='coffre_modele'){coffre.modele=c.modele;return 'Modèle de porte · '+coffre.nom;}
 if(c.type==='coffre_archiver'){exige(!montantCoffre(coffre),'Videz le coffre avant de l’archiver.');coffre.archive=true;return 'Coffre archivé · '+coffre.nom;}
 const montant=valide(c.montant);
 if(c.type==='coffre_alimenter'){proteger(coffre,c.compteId,montant,'depot');return 'Au coffre · '+coffre.nom;}
 const x=coffre.affectations.find(x=>x.compteId===c.compteId);exige(x&&montant<=x.montant,'Le coffre ne contient pas ce montant sur ce compte.');
 x!.montant=arrondi(x!.montant-montant);coffre.affectations=coffre.affectations.filter(x=>x.montant>0);
 coffre.mouvements.push({id:c.id,type:'retrait',dateISO:date,compteId:c.compteId,montant,solde:montantCoffre(coffre),...(c.motif==='objectif'&&coffre.objectif?{motif:'objectif' as const}:{})});
 return 'Retiré du coffre · '+coffre.nom;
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
 let libelle='Paramétrage des comptes';const epargne={...root.epargne,transferts:[...root.epargne.transferts]};let engagements=root.engagements,besoins=root.besoins,investissements=root.investissements,depenses:Partial<AppStore>={};
 if(c.type==='creer'){exige(c.nom.trim(),'Donnez un nom au compte.');b.comptes.push({id:'compte-'+c.id,nom:c.nom.trim(),nature:c.nature,inclus:c.nature==='gestion',solde:0});libelle='Création du compte · '+c.nom.trim();}
 else if(c.type==='declarer'){
  exige(c.nom.trim()&&Number.isFinite(c.solde)&&c.solde>=0&&c.solde<=1e12,'Un nom et un montant sont nécessaires.');
  const id='compte-'+c.id;b.comptes.push({id,nom:c.nom.trim(),nature:c.nature,inclus:c.nature==='gestion',solde:arrondi(c.solde)});
  // Le compte d’attente créé à l’activation s’efface dès qu’un vrai compte le remplace.
  const attente=c.nature==='gestion'?'principal':'epargne-principale',vide=b.comptes.find(a=>a.id===attente);
  if(vide&&!vide.solde&&!b.ecritures.some(e=>e.compteId===attente)){b.comptes=b.comptes.filter(a=>a.id!==attente);if(c.nature==='gestion')b.gestionDefaut=id;else b.epargneDefaut=id;}
  libelle='Solde déclaré · '+c.nom.trim();
 }
 else if(c.type==='nature'||c.type==='supprimer'){
  const a=compte(c.compteId);exige(!b.ecritures.some(e=>e.compteId===a.id),'Ce compte a déjà des mouvements : transférez son argent au lieu de changer son rôle.');
  exige(!root.entrees.some(e=>e.compteDefaut===a.id||e.financement?.compteEpargneId===a.id)&&![...root.charges,...root.engagements,...root.besoins].some(x=>x.compteDefaut===a.id),'Des postes utilisent encore ce compte.');
  exige(!protegeSur(b,a.id),'Ce compte protège un coffre-fort : retirez d’abord cet argent du coffre.');
  const ancienne=a.nature;
  if(c.type==='supprimer')b.comptes=b.comptes.filter(x=>x.id!==a.id);else{a.nature=c.nature;a.inclus=c.nature==='gestion';if(c.nature==='gestion')a.aAutrui=undefined;}
  // Il faut toujours un compte courant et une réserve par défaut.
  for(const [nature,cle,attente,nom] of [['gestion','gestionDefaut','principal','Solde principal'],['epargne','epargneDefaut','epargne-principale','Épargne']] as const){
   if(ancienne!==nature||b[cle]!==a.id||c.type==='nature'&&c.nature===nature)continue;
   let suivant=b.comptes.find(x=>x.nature===nature&&!x.aAutrui&&(nature==='epargne'||x.inclus));
   if(!suivant){suivant={id:attente,nom,nature,inclus:nature==='gestion',solde:0};b.comptes.push(suivant);}
   b[cle]=suivant.id;
  }
  libelle=(c.type==='supprimer'?'Retrait du compte · ':c.nature==='gestion'?'Compte courant · ':'Mise en réserve · ')+a.nom;
 }
 else if(c.type==='autrui'){
  const a=compte(c.compteId);exige(a.nature==='epargne','Mettez d’abord ce compte en réserve.');
  exige(!c.aAutrui||!reserveEpargneCompte(root,a.id),'Ce compte finance déjà une mobilisation prévue.');
  exige(!c.aAutrui||!protegeSur(b,a.id),'Ce compte protège un coffre-fort : retirez d’abord cet argent du coffre.');
  a.aAutrui=c.aAutrui||undefined;
  if(c.aAutrui&&b.epargneDefaut===a.id){let suivant=b.comptes.find(x=>x.nature==='epargne'&&!x.aAutrui);if(!suivant){suivant={id:'epargne-principale',nom:'Épargne',nature:'epargne',inclus:false,solde:0};b.comptes.push(suivant);}b.epargneDefaut=suivant.id;}
  libelle=(c.aAutrui?'Argent confié, hors épargne · ':'Argent personnel · ')+a.nom;
 }
 else if(estCoffre(c)){
  b.coffres=(b.coffres||[]).map(x=>({...x,affectations:x.affectations.map(a=>({...a})),mouvements:[...x.mouvements],liste:x.liste?.map(l=>({...l}))}));
  libelle=commandeCoffre(root,b,c,date);
  // Le plan reste le maître : le coffre ne retire rien ; il peut seulement y ajouter ou y renommer une ligne.
  const plan:PlanF4={besoins,engagements,investissements};let suite=plan;
  const cid=(c as {coffreId:string}).coffreId,avant=root.comptabilite?.coffres?.find(x=>x.id===cid);
  if(c.type==='coffre_prendre'){
   const coffre=b.coffres!.find(x=>x.id===cid)!;
   (coffre.liste||=[]).push({id:c.id,...prendreDuPlan(plan,root.comptabilite,c.sourceType,c.sourceId,c.montant)});
  }
  if(c.type==='coffre_supprimer')for(const l of avant?.liste||[])suite=verserAuPlan(suite,l);
  if(c.type==='coffre_ligne_retirer')suite=verserAuPlan(suite,avant!.liste!.find(l=>l.id===c.ligneId)!);
  if(c.type==='coffre_ligne')suite=ajouterAuPlan(suite,'coffre-ligne-'+c.id,c.libelle.trim(),c.montant);
  if(c.type==='coffre_ligne_modifier'){const l=avant!.liste!.find(l=>l.id===c.ligneId)!;suite=modifierDansPlan(suite,l,c.libelle?.trim(),c.dateISO);}
  if(c.type==='coffre_payer'||c.type==='coffre_ligne_payee'||c.type==='coffre_annuler'){
   const r=enregistrerDepensesCoffre(root,suite,avant,b.coffres!.find(x=>x.id===cid)!,c.id,now,date);suite=r.plan;
   if(r.ids.length){const registre=root.suiviFinancier||registreVide();depenses={validations:r.validations,reglements:r.reglements,suiviFinancier:{...registre,commandes:[...registre.commandes,...r.ids]}};}
  }
  besoins=suite.besoins;engagements=suite.engagements;investissements=suite.investissements;

 }
 else if(c.type==='renommer'){exige(c.nom.trim(),'Donnez un nom au compte.');compte(c.compteId).nom=c.nom.trim();}
 else if(c.type==='defaut'){const a=compte(c.compteId);if(a.nature==='gestion'){exige(a.inclus,'Incluez ce compte dans la gestion avant de le choisir par défaut.');b.gestionDefaut=a.id;}else{exige(!a.aAutrui,'Cet argent n’est pas à vous : choisissez une autre réserve.');b.epargneDefaut=a.id;}}
 else if(c.type==='inclure'){const a=compte(c.compteId);exige(a.nature==='gestion','L’épargne reste distincte du solde disponible.');exige(c.inclus||a.id!==b.gestionDefaut,'Choisissez d’abord un autre compte de gestion par défaut.');if(!c.inclus)exige(![...root.charges,...root.engagements,...root.besoins,...root.entrees].some(p=>p.compteDefaut===a.id),'Des postes utilisent encore ce compte. Modifiez leur compte dans la consultation avant de le retirer de la gestion.');if(!c.inclus)exige(!root.programmes.mouvements.some(m=>m.statut==='prevu'&&m.compteGestionId===a.id&&(m.source==='principal'||m.destination==='principal')),'Ce compte est utilisé par un financement prévu de Mini F4. Traitez cette prévision dans le projet avant de le retirer.');a.inclus=c.inclus;libelle=(c.inclus?'Inclure':'Retirer')+' du solde de gestion · '+a.nom;}
 else{
  exige(dateValide(c.dateISO)&&c.dateISO<=date,'Indiquez une date réelle valide.');
  const poster=(a:CompteF4,montant:number,nature:EcritureCompte['nature'])=>{a.solde=arrondi(a.solde+montant);b!.ecritures.push({id:c.id+'-'+a.id,operationId:c.id,compteId:a.id,montant,dateISO:c.dateISO,dateHeure:now,libelle,nature});};
  if(c.type==='rapprocher'){exige(Number.isFinite(c.solde)&&Math.abs(c.solde)<=1e12&&c.motif.trim(),'Solde et justification requis.');const a=compte(c.compteId);libelle='Rapprochement · '+a.nom+' · '+c.motif.trim();poster(a,arrondi(c.solde-a.solde),'rapprochement');}
  else{exige(Number.isFinite(c.montant)&&arrondi(c.montant)>0&&c.montant<=1e12&&c.de!==c.vers,'Montant positif et deux comptes différents requis.');const de=compte(c.de),vers=compte(c.vers);exige(c.montant<=de.solde,'Le compte source ne couvre pas le transfert.');exige(c.montant<=soldeLibre(b,de),'Une partie de ce compte est au coffre-fort : retirez-la d’abord du coffre.');
   if(de.nature==='epargne')exige(c.montant<=disponibleEpargneCompte(root,de.id),'Ce compte d’épargne finance déjà une mobilisation prévue. Réaffectez-la dans la Consultation avant de déplacer cette réserve.');
   libelle=de.nom+' → '+vers.nom+(c.note?' · '+c.note:'');poster(de,-arrondi(c.montant),'transfert');poster(vers,arrondi(c.montant),'transfert');
   // Argent confié : ce n’est ni un retrait ni un versement d’épargne, mais une somme à rendre.
   const confie=de.aAutrui?de:vers.aAutrui?vers:undefined;
   if(confie){
    exige((de.aAutrui?vers:de).nature==='gestion','Un argent confié ne passe que par un compte courant.');
    const cle='rendre-'+confie.id;
    if(de.aAutrui)engagements=[...engagements,{id:cle+'-'+c.id,libelle:'À rendre · '+confie.nom,montant:arrondi(c.montant),montantInitial:arrondi(c.montant),preteur:confie.nom}];
    else{let reste=arrondi(c.montant);engagements=engagements.map(e=>{if(!reste||!e.id.startsWith(cle+'-'))return e;const rendu=Math.min(reste,e.montant);reste=arrondi(reste-rendu);return{...e,montant:arrondi(e.montant-rendu)};}).filter(e=>!e.id.startsWith(cle+'-')||e.montant>0);}
   }
   else if(de.nature!==vers.nature)epargne.transferts.push({id:c.id,date:now,dateISO:c.dateISO,montant:arrondi(c.montant),sens:vers.nature==='epargne'?'vers_epargne':'vers_solde',type:'epargne_pure',commentaire:libelle});
  }
 }
 verifierComptabilite(b);const totaux=totauxComptes(b);
 epargne.transferts=epargne.transferts.map(t=>t.id===c.id?{...t,effetSoldeGestion:arrondi(totaux.gestion-root.soldeActuel)}:t);
 // Les fonds réservés des projets et les mobilisations prévues ne sont jamais libérés par un virement.
 if(c.type!=='rapprocher'&&totaux.gestion<root.soldeActuel)exige(totaux.gestion>=Math.min(root.soldeActuel,Math.max(0,reserveTotale(root.programmes))),'Des fonds sont réservés aux Mini F4 : libérez leur réserve avant ce transfert.');
 if(c.type!=='rapprocher'&&!c.type.startsWith('coffre_')&&c.type!=='autrui'&&c.type!=='nature'&&c.type!=='supprimer'&&totaux.epargne<root.epargne.solde)exige(root.epargne.solde-totaux.epargne<=epargneDisponible(root),'Une part de l’épargne finance déjà une entrée prévue.');
 return{...depenses,...(engagements!==root.engagements?{engagements}:{}),...(besoins!==root.besoins?{besoins}:{}),...(investissements!==root.investissements?{investissements}:{}),comptabilite:b,soldeActuel:totaux.gestion,epargne:{...epargne,solde:totaux.epargne},journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'solde',libelle,ancienneValeur:{comptes:root.comptabilite?.comptes,gestionDefaut:root.comptabilite?.gestionDefaut,epargneDefaut:root.comptabilite?.epargneDefaut},nouvelleValeur:c,differenceEstimee:arrondi(totaux.gestion-root.soldeActuel)}]};
}
