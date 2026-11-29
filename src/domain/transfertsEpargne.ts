import type {AppStore,AffectationEpargne,TransfertEpargne} from '../store/useAppStore';
import {arrondi,dateLocale,dateValide,jourISO,montantValide,reserveTotale} from '../programmes/finance';
import {montantEpargneRestanteJour,montantInvestissementRestantJour} from './diagnostic';
import {epargneDisponible,disponibleEpargneCompte} from './ressourcesCorrection';
import {MAX_JOURS_PROJECTION} from './limitesProjection';
import {synchroniserComptes} from './comptes';

export interface OptionsTransfertEpargne {id?:string;now?:string;dateISO?:string;affectation?:AffectationEpargne;gestionId?:string;epargneId?:string}
export interface CommandeTransfertEpargne extends OptionsTransfertEpargne {id:string;sens:TransfertEpargne['sens'];montant:number;type?:TransfertEpargne['type'];commentaire?:string}
export function disponiblePourEpargne(root:Pick<AppStore,'soldeActuel'|'programmes'>){return Math.max(0,arrondi(root.soldeActuel-Math.max(0,reserveTotale(root.programmes))));}
/** Les candidats ne sont pas affectés automatiquement : c'est une décision explicite. */
export function versementsEpargnePrevus(root:Pick<AppStore,'epargnesRegulieres'|'investissements'|'epargne'>,debutISO:string,finISO:string){
 const lignes:{nature?:'reguliere'|'investissement';regleId:string;dateISO:string;libelle:string;reste:number}[]=[];
 if(!dateValide(debutISO)||!dateValide(finISO))return lignes;
 for(let d=dateLocale(debutISO),i=0;jourISO(d)<=finISO&&i<MAX_JOURS_PROJECTION;i++,d.setDate(d.getDate()+1))for(const r of root.epargnesRegulieres){const reste=montantEpargneRestanteJour(r,d,root.epargne.transferts);if(reste>0)lignes.push({regleId:r.id,dateISO:jourISO(d),libelle:r.libelle,reste});}
 for(let d=dateLocale(debutISO),i=0;jourISO(d)<=finISO&&i<MAX_JOURS_PROJECTION;i++,d.setDate(d.getDate()+1))for(const r of root.investissements.filter(r=>r.type==='epargne_programmee')){const reste=montantInvestissementRestantJour(r,d,root.epargne.transferts);if(reste>0)lignes.push({nature:'investissement',regleId:r.id,dateISO:jourISO(d),libelle:r.libelle,reste});}
 return lignes.sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.libelle.localeCompare(b.libelle));
}
/** Un transfert est atomique et rejouable, sans revenu, consommation ou économie fictive. */
export function appliquerTransfertEpargne(root:AppStore,c:CommandeTransfertEpargne):Partial<AppStore>{
 return synchroniserComptes(root,executerTransfertEpargne(root,c),{gestionId:c.gestionId,epargneId:c.epargneId,id:c.id,now:c.now,dateISO:c.dateISO});
}
function executerTransfertEpargne(root:AppStore,c:CommandeTransfertEpargne):Partial<AppStore>{
 if(!c.id?.trim())throw Error('Référence du transfert manquante.');
 if(root.epargne.transferts.some(t=>t.id===c.id))return {};
 if(root.contexteMini||root.contexteRevision)throw Error('Les transferts réels se font depuis votre F4 personnel.');
 if(!montantValide(c.montant))throw Error('Précisez un montant positif et valide.');
 if(!Number.isFinite(root.soldeActuel)||!Number.isFinite(root.epargne.solde))throw Error('Vérifiez les soldes avant de transférer.');
 if(!['vers_epargne','vers_solde'].includes(c.sens)||c.type&&!['epargne_pure','investissement'].includes(c.type))throw Error('Choisissez un sens de transfert valide.');
 const now=c.now||new Date().toISOString(),instant=new Date(now),dateISO=c.dateISO||jourISO(instant),montant=arrondi(c.montant),versEpargne=c.sens==='vers_epargne';
 if(!Number.isFinite(instant.getTime())||!dateValide(dateISO)||dateISO>jourISO(instant))throw Error('Un transfert réel doit avoir une date effective valide.');
 const disponible=versEpargne?disponiblePourEpargne(root):epargneDisponible(root);
 if(!Number.isFinite(disponible))throw Error('Vérifiez les sommes réservées avant de transférer.');
 if(montant>disponible)throw Error(versEpargne?'Le montant dépasse le solde libre : une part est réservée aux Mini F4.':'Le montant dépasse l’épargne libre : une part finance déjà une entrée programmée.');
 if(!versEpargne&&montant>disponibleEpargneCompte(root,c.epargneId))throw Error('Le compte d’épargne choisi ne couvre pas le retrait après ses mobilisations réservées.');
 let affectation:AffectationEpargne|undefined;
 if(c.affectation){
  const a=c.affectation,inv=a.nature==='investissement'?root.investissements.find(i=>i.id===a.regleId&&i.type==='epargne_programmee'):undefined,r=a.nature==='investissement'?inv:root.epargnesRegulieres.find(r=>r.id===a.regleId);
  if(a.nature&&!['reguliere','investissement'].includes(a.nature))throw Error('Nature de la contribution inconnue.');
  if(!versEpargne||!r||!dateValide(a.dateISO)||!montantValide(a.montant))throw Error('Choisissez une mise de côté prévue valide.');
  const part=arrondi(a.montant),reste=inv?montantInvestissementRestantJour(inv,dateLocale(a.dateISO),root.epargne.transferts):montantEpargneRestanteJour(r as AppStore['epargnesRegulieres'][number],dateLocale(a.dateISO),root.epargne.transferts);
  if(part>montant||part>reste)throw Error('La part affectée dépasse le montant transféré ou ce qui reste prévu.');
  affectation={regleId:r.id,dateISO:a.dateISO,montant:part,...(inv?{nature:'investissement' as const}:{})};
 }
 const delta=versEpargne?-montant:montant,soldeActuel=arrondi(root.soldeActuel+delta),reserve=arrondi(root.epargne.solde-delta);
 const transfert:TransfertEpargne={id:c.id,date:now,dateISO,montant,sens:c.sens,type:c.type||'epargne_pure',commentaire:c.commentaire?.trim()||undefined,...(affectation?{affectation}:{})};
 return {soldeActuel,epargne:{solde:reserve,transferts:[...root.epargne.transferts,transfert]},journal:[...root.journal,{id:'journal-'+c.id,dateHeure:now,typeObjet:'epargne',libelle:versEpargne?'Transfert vers l’épargne':'Retrait vers le disponible',ancienneValeur:{solde:root.soldeActuel,reserve:root.epargne.solde},nouvelleValeur:{transfertId:c.id,dateISO,solde:soldeActuel,reserve,sens:c.sens,montant,...(affectation?{affectation}:{})},differenceEstimee:delta,commentaire:c.commentaire}]};
}
