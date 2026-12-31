/** Fenêtres Épargne et Tontine : réglages, versements confirmés, argent reçu et gardé, transfert, liste.
 *  Tout est rangé dans les objets existants (compte, investissement) : sauvegarde et réinitialisation suivent. */
import type {AppStore,Investissement,ValidationSuivi} from '../store/useAppStore';
import {arrondi,jourISO,dateValide} from '../programmes/finance';
import {synchroniserComptes,appliquerCommandeCompte} from './comptes';
import {protegeSur,soldeLibre} from './coffre';
import {montantInvestissementJour} from './diagnostic';

export interface InfoFenetre {k:'lieu'|'qui'|'note';t:string}
export interface ReglageFenetre {dispo?:1|2|3;teinte?:0|1|2;infos?:InfoFenetre[];/** Épargne : date à partir de laquelle elle est prévue d’être utilisée. */disponibleLe?:string;archive?:boolean}
export interface SuiviTontine extends ReglageFenetre {
 membres?:number;noms?:string[];objectif?:{n:string;m:number};
 /** Faux : la somme reçue reste dans la tontine. Sinon elle entre dans le solde courant. */entree?:boolean;
 liste?:{id:string;n:string;m:number;payeLe?:string}[];
 /** Versements confirmés, un par échéance. */versements?:{id:string;echeanceISO:string;montant:number;dateISO:string;dejaCompte?:boolean}[];
 /** Argent reçu à son tour, gardé ici tant qu’il n’est ni transféré ni dépensé. */recus?:{id:string;montant:number;dateISO:string}[];
 sorties?:{id:string;type:'courant'|'liste';montant:number;dateISO:string}[];
 arretee?:boolean;
}
export interface MouvementFenetre {dateISO:string;libelle:string;montant:number}
export const ID_EPARGNE_SEULE='epargne';

const exige:(ok:unknown,m:string)=>asserts ok=(ok,m)=>{if(!ok)throw Error(m);};
const somme=(l:{montant:number}[]|undefined)=>arrondi((l||[]).reduce((n,x)=>n+x.montant,0));
const positif=(m:number)=>{exige(Number.isFinite(m)&&arrondi(m)===m&&m>0&&m<=1e12,'Indiquez un montant positif.');return m;};
const local=(iso:string)=>new Date(iso.slice(0,10)+'T12:00:00');

/* ---------- Tontine ---------- */
export const estTontine=(i:Investissement)=>i.type==='cotisation'&&i.frequence!=='Ponctuel';
/** Les échéances d’une cotisation, depuis son début (bornées). */
export function echeancesTontine(i:Investissement,max=60):string[]{
 if(!i.dateDebut)return [];const r:string[]=[],d=new Date(i.dateDebut.slice(0,10)+'T00:00:00'),actif={...i,statut:'actif' as const};
 for(let n=0;n<2000&&r.length<max;n++,d.setDate(d.getDate()+1)){if(i.dateFin&&jourISO(d)>i.dateFin.slice(0,10))break;if(montantInvestissementJour(actif,d)>0)r.push(jourISO(d));}
 return r;
}
export interface EtatTontine {
 verses:number;nbVerses:number;bloque:number;recu:number;garde:number;paye:number;/** Ce qui reste à recevoir à son tour. */attendu:number;total:number;
 places:number;maPlace:number;echeances:string[];aConfirmer:string[];prochaine?:string;jourDuTour:boolean;
}
export function etatTontine(i:Investissement,aujourdhui=jourISO()):EtatTontine{
 const t=i.tontine||{},verses=somme(t.versements),recu=somme(t.recus),sorties=somme(t.sorties),garde=arrondi(Math.max(0,recu-sorties));
 const attendu=i.retourRecu?0:i.retourMontant||0,total=arrondi(recu+attendu);
 const places=t.noms?.length||t.membres||(total&&i.montantPeriodique?Math.max(1,Math.round(total/i.montantPeriodique)):0);
 const echeances=echeancesTontine(i,Math.max(places,1)+36),faites=new Set((t.versements||[]).map(v=>v.echeanceISO));
 const tour=i.retourDate?.slice(0,10);let maPlace=-1;
 if(tour&&echeances.length){maPlace=echeances.filter(d=>d<=tour).length-1;if(maPlace<0)maPlace=0;if(places&&maPlace>=places)maPlace=places-1;}
 return {verses,nbVerses:(t.versements||[]).length,bloque:i.retourRecu?0:arrondi(Math.max(0,verses-recu)),recu,garde,
  paye:somme((t.sorties||[]).filter(s=>s.type==='liste')),attendu,total,places,maPlace,echeances,
  aConfirmer:t.arretee?[]:echeances.filter(d=>d<=aujourdhui&&!faites.has(d)),prochaine:t.arretee?undefined:echeances.find(d=>d>aujourdhui&&!faites.has(d)),
  jourDuTour:!t.arretee&&attendu>0&&!!tour&&tour<=aujourdhui};
}
/** Les cotisations à montrer : en cours, ou détenant encore de l’argent. */
export function tontinesVisibles(root:Pick<AppStore,'investissements'>){
 return root.investissements.filter(i=>estTontine(i)&&(()=>{const e=etatTontine(i);return !!(e.garde||e.bloque)||!i.retourRecu&&i.statut!=='termine'&&!i.tontine?.arretee;})());
}

export type CommandeFenetre={id:string;now?:string}&(
 |{type:'reglage_tontine';invId:string;patch:Partial<Pick<SuiviTontine,'dispo'|'teinte'|'infos'|'membres'|'noms'|'objectif'|'entree'>>}
 |{type:'reglage_epargne';compteId:string;patch:Partial<ReglageFenetre>}
 |{type:'tontine_nom';invId:string;nom:string}|{type:'tontine_versement_montant';invId:string;montant:number}|{type:'tontine_date_tour';invId:string;dateISO:string}
 |{type:'tontine_verser';invId:string;echeances:string[];dejaCompte?:boolean}
 |{type:'tontine_recevoir';invId:string;montant:number}
 |{type:'tontine_transferer';invId:string;montant:number}
 |{type:'tontine_liste_ajouter';invId:string;libelle:string;montant:number}
 |{type:'tontine_liste_retirer';invId:string;ligneId:string}
 |{type:'tontine_liste_payer';invId:string;lignes:string[]}
 |{type:'tontine_arreter';invId:string}
 |{type:'epargne_transferer';compteId:string;montant:number}
 |{type:'epargne_supprimer';compteId:string});

const journal=(root:AppStore,id:string,now:string,objetId:string,libelle:string,difference:number,valeur:Record<string,unknown>={}):AppStore['journal']=>
 [...root.journal,{id,dateHeure:now,typeObjet:'investissement',libelle,nouvelleValeur:{investissementId:objetId,...valeur},differenceEstimee:difference}];
/** Entrée ou sortie du compte courant : même écriture que partout. */
const courant=(root:AppStore,montant:number,id:string,now:string,libelle:string,objetId:string):Partial<AppStore>=>{
 const patch:Partial<AppStore>={soldeActuel:arrondi(root.soldeActuel+montant),journal:journal(root,id,now,objetId,libelle,montant)};
 return synchroniserComptes(root,patch,{id,now,dateISO:jourISO(new Date(now)),libelle});
};

export function appliquerFenetre(root:AppStore,c:CommandeFenetre):Partial<AppStore>{
 exige(!root.contexteMini&&!root.contexteRevision,'Faites cette action dans votre F4 personnel.');
 const now=c.now||new Date().toISOString(),jour=jourISO(new Date(now));
 if(c.type==='reglage_epargne'){
  const b=root.comptabilite;if(!b){return {epargne:{...root.epargne,fenetre:{...root.epargne.fenetre,...c.patch}}};}
  exige(b.comptes.some(a=>a.id===c.compteId),'Compte introuvable.');
  return {comptabilite:{...b,comptes:b.comptes.map(a=>a.id===c.compteId?{...a,fenetre:{...a.fenetre,...c.patch}}:a)}};
 }
 if(c.type==='epargne_transferer'){
  const m=positif(c.montant),b=root.comptabilite;
  if(b){const a=b.comptes.find(a=>a.id===c.compteId);exige(a,'Compte introuvable.');exige(m<=soldeLibre(b,a),'Ce compte ne couvre pas ce montant.');return appliquerCommandeCompte(root,{type:'transfert',id:c.id,now,de:a.id,vers:b.gestionDefaut,montant:m,dateISO:jour});}
  exige(m<=root.epargne.solde,'Ce montant dépasse votre épargne.');
  return {soldeActuel:arrondi(root.soldeActuel+m),epargne:{...root.epargne,solde:arrondi(root.epargne.solde-m)},journal:journal(root,c.id,now,ID_EPARGNE_SEULE,'Épargne vers le courant',m)};
 }
 if(c.type==='epargne_supprimer'){
  const b=root.comptabilite;exige(b,'Ce solde d’épargne ne peut pas être supprimé.');
  const a=b.comptes.find(a=>a.id===c.compteId);exige(a,'Compte introuvable.');exige(!protegeSur(b,a.id),'Ce compte protège un coffre-fort : retirez d’abord cet argent du coffre.');
  // Le solde revient au courant ; le compte est rangé, son historique reste.
  let patch:Partial<AppStore>=a.solde>0?appliquerCommandeCompte(root,{type:'transfert',id:c.id,now,de:a.id,vers:b.gestionDefaut,montant:a.solde,dateISO:jour}):{};
  const suite=(patch.comptabilite||b);
  return {...patch,comptabilite:{...suite,comptes:suite.comptes.map(x=>x.id===a.id?{...x,fenetre:{...x.fenetre,archive:true}}:x)}};
 }
 const inv=root.investissements.find(i=>i.id===c.invId);exige(inv,'Cotisation introuvable.');
 const t=inv.tontine||{},e=etatTontine(inv,jour);
 const ecrire=(x:Partial<Investissement>,suivi?:Partial<SuiviTontine>)=>root.investissements.map(i=>i.id===inv.id?{...i,...x,...(suivi?{tontine:{...t,...suivi}}:{})}:i);
 if(c.type==='reglage_tontine'){if(c.patch.objectif)positif(c.patch.objectif.m);return {investissements:ecrire({},c.patch)};}
 if(c.type==='tontine_nom'){exige(c.nom.trim(),'Donnez un nom.');return {investissements:ecrire({libelle:c.nom.trim()})};}
 if(c.type==='tontine_versement_montant')return {investissements:ecrire({montantPeriodique:positif(c.montant)})};
 if(c.type==='tontine_date_tour'){exige(dateValide(c.dateISO),'Indiquez une date valide.');return {investissements:ecrire({retourDate:c.dateISO})};}
 if(c.type==='tontine_verser'){
  const dus=c.echeances.filter(d=>e.aConfirmer.includes(d));exige(dus.length,'Aucun versement à confirmer.');
  const neufs=dus.map((d,n)=>({id:c.id+'-'+n,echeanceISO:d,montant:montantInvestissementJour({...inv,statut:'actif'},new Date(d+'T00:00:00'))||inv.montantPeriodique,dateISO:jour,...(c.dejaCompte?{dejaCompte:true}:{})}));
  const total=somme(neufs),investissements=ecrire({},{versements:[...(t.versements||[]),...neufs]});
  if(c.dejaCompte)return {investissements,journal:journal(root,c.id,now,inv.id,'Versement déjà compté · '+inv.libelle,0)};
  return {...courant(root,-total,c.id,now,'Versement · '+inv.libelle,inv.id),investissements};
 }
 if(c.type==='tontine_recevoir'){
  exige(e.attendu>0,'Ce tour a déjà été reçu.');const m=positif(c.montant);exige(m<=e.attendu,'Ce montant dépasse ce qui est attendu.');
  const reste=arrondi(e.attendu-m),continuer=!inv.dateFin||inv.dateFin.slice(0,10)>=jour;
  const suite=reste?{retourMontant:reste}:{retourRecu:true,retourMontant:arrondi(e.recu+m),statut:continuer?'actif' as const:'termine' as const};
  // Même trace que tout retour reçu. Case cochée : la somme entre au courant ; sinon elle reste dans la tontine.
  const recus=[...(t.recus||[]),{id:c.id,montant:m,dateISO:jour}],trace=journal(root,'retour-'+inv.id+'-'+c.id,now,inv.id,'Retour reçu · '+inv.libelle,0,{montantRecu:m,dateISO:jour});
  if(t.entree===false)return {investissements:ecrire(suite,{recus}),journal:trace};
  return {...courant({...root,journal:trace},m,c.id+'-entree',now,'Tontine vers le courant · '+inv.libelle,inv.id),investissements:ecrire(suite,{recus,sorties:[...(t.sorties||[]),{id:c.id+'-entree',type:'courant',montant:m,dateISO:jour}]})};
 }
 if(c.type==='tontine_transferer'){
  const m=positif(c.montant);exige(m<=e.garde,'La tontine ne détient pas ce montant.');
  return {...courant(root,m,c.id,now,'Tontine vers le courant · '+inv.libelle,inv.id),investissements:ecrire({},{sorties:[...(t.sorties||[]),{id:c.id,type:'courant',montant:m,dateISO:jour}]})};
 }
 if(c.type==='tontine_liste_ajouter'){exige(c.libelle.trim(),'Donnez un nom à la ligne.');return {investissements:ecrire({},{liste:[...(t.liste||[]),{id:c.id,n:c.libelle.trim(),m:positif(c.montant)}]})};}
 if(c.type==='tontine_liste_retirer')return {investissements:ecrire({},{liste:(t.liste||[]).filter(l=>l.id!==c.ligneId||!!l.payeLe)})};
 if(c.type==='tontine_liste_payer'){
  const lignes=(t.liste||[]).filter(l=>c.lignes.includes(l.id)&&!l.payeLe),total=arrondi(lignes.reduce((n,l)=>n+l.m,0));
  exige(lignes.length&&total<=e.garde,'La tontine ne couvre pas ces lignes.');
  // Une dépense comme une autre, payée avec l’argent de la cotisation : le courant ne bouge pas.
  const validations:ValidationSuivi[]=lignes.map((l,n)=>({id:c.id+'-'+n,date:jour,chargeId:'cotisation:'+inv.id+':'+l.id,libelle:l.n,montantPrevu:0,montantReel:l.m,imprévu:false,effetSoldeGestion:0,compteGestionId:root.comptabilite?.gestionDefaut,
   qualificationInitiale:{version:1,origine:'indetermine',dateDecision:now,affectations:[]},cotisation:{id:inv.id,nom:inv.libelle}}));
  return {validations:[...root.validations,...validations],suiviFinancier:{...root.suiviFinancier,commandes:[...root.suiviFinancier.commandes,...validations.map(v=>v.id)]},
   journal:[...root.journal,...validations.map(v=>({id:v.id,dateHeure:now,typeObjet:'investissement' as const,libelle:'Payé avec la cotisation · '+v.libelle,nouvelleValeur:{investissementId:inv.id},differenceEstimee:0}))],
   investissements:ecrire({},{liste:(t.liste||[]).map(l=>lignes.includes(l)?{...l,payeLe:jour}:l),sorties:[...(t.sorties||[]),{id:c.id,type:'liste',montant:total,dateISO:jour}]})};
 }
 // Arrêter : les versements faits restent ; les versements à venir sortent du Mast-Plan.
 const veille=local(jour);veille.setDate(veille.getDate()-1);
 return {investissements:ecrire({dateFin:jourISO(veille),statut:e.bloque||e.garde||e.attendu&&e.verses?inv.statut:'termine'},{arretee:true}),journal:journal(root,c.id,now,inv.id,'Cotisation arrêtée · '+inv.libelle,0)};
}
