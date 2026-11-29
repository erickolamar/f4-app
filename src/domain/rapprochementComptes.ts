import type {AppStore} from '../store/useAppStore';
import type {CommandeCompte} from './comptes';
import type {ReferenceEcheance} from './resultatsTypes';
import {appliquerCommandeCompteSimple} from './comptes';
import {appliquerCommandeFinanciere} from './operations';
import {configurationEntreePourDate} from './versionsFinancieres';
import {compteEpargneMobilisation} from './ressourcesCorrection';
import {arrondi,dateValide,jourISO,montantValide} from '../programmes/finance';

export type LigneRapprochement={id:string;libelle:string;montant:number;dateISO:string}&(
 |{type:'depense';source?:ReferenceEcheance;soldeOccurrence?:boolean;avancerSurplus?:boolean}
 |{type:'entree';entreeId?:string;occurrenceISO?:string;soldeOccurrence?:boolean;compteEpargneId?:string}
 |{type:'transfert';autreCompteId:string;sens:'entree'|'sortie'}
 |{type:'correction';sens:'entree'|'sortie'});
export interface VersionRapprochement {id:string;dateHeure:string;motif:string;lignes:LigneRapprochement[];operations:string[];reste:number}
export interface RapprochementCompte {version:1;id:string;compteId:string;dateISO:string;dateHeure:string;soldeAvant:number;soldeConstate:number;ecartInitial:number;reste:number;versions:VersionRapprochement[];empreinte:string;remplacePar?:string}
type CommandeRapprochement=Extract<CommandeCompte,{type:'rapprocher'|'justifier_rapprochement'}>;
function exige(ok:unknown,msg:string):asserts ok {if(!ok)throw Error(msg);}
const operations=(r:RapprochementCompte)=>r.versions.flatMap(v=>v.operations);
/** Seuls les faits liés comptent : une autre dépense ne périme pas ce constat. */
export function empreinteRapprochement(s:AppStore,ids:string[]):string{
 const relies=new Set(ids);let ajout=true;
 while(ajout){ajout=false;for(const v of [...s.validations,...s.suiviFinancier.encaissements])if(v.correctionDe&&relies.has(v.correctionDe)&&!relies.has(v.id)){relies.add(v.id);ajout=true;}}
 return JSON.stringify({paiements:s.validations.filter(v=>relies.has(v.id)),entrees:s.suiviFinancier.encaissements.filter(v=>relies.has(v.id)),comptes:s.comptabilite?.ecritures.filter(e=>relies.has(e.operationId))});
}
export function etatRapprochement(s:AppStore,r:RapprochementCompte){return{...r,aRevoir:empreinteRapprochement(s,operations(r))!==r.empreinte};}
export function rapprochementsARevoir(s:AppStore){return (s.comptabilite?.rapprochements||[]).filter(r=>!r.remplacePar&&etatRapprochement(s,r).aRevoir);}
/** Un seul patch final : les opérations retrouvées et le reliquat aboutissent au solde constaté. */
export function appliquerRapprochement(s:AppStore,c:CommandeRapprochement):Partial<AppStore>{
 exige(!s.contexteMini&&!s.contexteRevision,'Rapprochez les comptes depuis votre F4 personnel.');
 exige(s.comptabilite&&c.id?.trim(),'Compte et référence de rapprochement requis.');
 if(s.comptabilite.commandes.includes(c.id))return {};
 exige(!s.journal.some(j=>j.id===c.id)&&!s.suiviFinancier.commandes.includes(c.id),'Cette référence appartient déjà à une autre opération.');
 const now=c.now||new Date().toISOString(),today=jourISO(new Date(now));
 exige(Number.isFinite(new Date(now).getTime())&&c.motif?.trim(),'Précisez la raison de ce rapprochement.');
 const ancien=c.type==='justifier_rapprochement'?s.comptabilite.rapprochements?.find(r=>r.id===c.rapprochementId):undefined;
 if(c.type==='justifier_rapprochement'){
  exige(ancien,'Rapprochement introuvable.');exige(!etatRapprochement(s,ancien).aRevoir,'Une opération liée a été corrigée. Vérifiez à nouveau le solde réel de ce compte.');
  exige(!ancien.remplacePar,'Ce constat a été remplacé par une vérification plus récente.');
  exige(ancien.reste!==0,'Ce rapprochement est déjà entièrement expliqué.');
 }
 const compteId=ancien?.compteId||(c.type==='rapprocher'?c.compteId:''),compte=s.comptabilite.comptes.find(a=>a.id===compteId);
 exige(compte,'Compte introuvable.');
 const remplace=c.type==='rapprocher'&&c.remplaceRapprochementId?s.comptabilite.rapprochements?.find(r=>r.id===c.remplaceRapprochementId):undefined;
 if(c.type==='rapprocher'&&c.remplaceRapprochementId)exige(remplace&&remplace.compteId===compteId&&!remplace.remplacePar&&etatRapprochement(s,remplace).aRevoir,'Choisissez le constat de ce compte qui doit être revérifié.');
 const dateISO=ancien?.dateISO||(c.type==='rapprocher'?c.dateISO:''),cible=c.type==='rapprocher'?c.solde:compte.solde;
 exige(dateValide(dateISO)&&dateISO<=today&&Number.isFinite(cible)&&Math.abs(cible)<=1e12&&arrondi(cible)===cible,'Solde réel et date valides requis, avec deux décimales au maximum.');
 exige(c.type!=='rapprocher'||dateISO===today,'Le rapprochement constate le solde actuel. Pour une opération passée, indiquez sa date dans les justifications.');
 exige(compte.nature!=='epargne'||cible>=0,'Un compte d’épargne ne peut pas être négatif.');
 const lignes=c.lignes||[];
 exige(Array.isArray(lignes)&&lignes.length<=100,'Cent justifications au maximum par validation.');
 exige(c.type!=='justifier_rapprochement'||lignes.length,'Ajoutez au moins une opération ou une explication.');
 const connus=new Set(ancien?.versions.flatMap(v=>v.lignes.map(l=>l.id))||[]);
 exige(new Set(lignes.map(l=>l.id)).size===lignes.length&&lignes.every(l=>l.id?.trim()&&!connus.has(l.id)),'Chaque justification doit avoir sa propre référence.');
 let travail=s,explique=0;const ids:string[]=[],reference=ancien?.id||c.id;
 for(const l of lignes){
  exige(montantValide(l.montant)&&l.libelle?.trim()&&dateValide(l.dateISO)&&l.dateISO<=dateISO,'Une opération retrouvée doit avoir un montant positif et une date réelle au plus tard au constat.');
  const id=c.id+'|ligne|'+l.id;
  exige(!travail.suiviFinancier.commandes.includes(id)&&!travail.comptabilite!.commandes.includes(id),'Cette opération a déjà été prise en compte.');
  const avant=travail.comptabilite!.comptes.find(a=>a.id===compteId)!.solde;
  if(l.type==='correction'){
   exige(['entree','sortie'].includes(l.sens),'Sens de la correction invalide.');
   explique=arrondi(explique+(l.sens==='entree'?l.montant:-l.montant));continue;
  }
  if(l.type==='transfert'){
   exige(['entree','sortie'].includes(l.sens)&&l.autreCompteId!==compteId,'Choisissez un autre compte pour le transfert.');
   // Ne jamais débiter une seconde fois une contrepartie déjà incluse dans un constat.
   exige(!travail.comptabilite!.rapprochements?.some(r=>r.compteId===l.autreCompteId&&r.dateISO>=l.dateISO&&!r.remplacePar),'L’autre compte a déjà été rapproché depuis cette date. Vérifiez ses mouvements avant de recréer ce transfert.');
   travail={...travail,...appliquerCommandeCompteSimple(travail,{id,now,type:'transfert',de:l.sens==='entree'?l.autreCompteId:compteId,vers:l.sens==='entree'?compteId:l.autreCompteId,montant:l.montant,dateISO:l.dateISO,note:l.libelle})};
  }else{
   exige(compte.nature==='gestion'&&compte.inclus,'Les entrées et dépenses du plan s’enregistrent sur un compte de gestion inclus. Pour ce compte, expliquez un transfert ou une correction de relevé.');
   exige(l.type==='depense'||l.type==='entree','Type de justification inconnu.');
   if(l.type==='entree'&&l.entreeId){
    const e=travail.entrees.find(e=>e.id===l.entreeId),cfg=e&&configurationEntreePourDate(travail,e,l.occurrenceISO||l.dateISO),epargne=cfg?.financement?.nature==='epargne'?(l.compteEpargneId||compteEpargneMobilisation(travail,cfg)):undefined;
    exige(!epargne||!travail.comptabilite!.rapprochements?.some(r=>r.compteId===epargne&&r.dateISO>=l.dateISO&&!r.remplacePar),'Le compte d’épargne a déjà été rapproché depuis cette date. Vérifiez sa contrepartie avant de recréer ce retrait.');
   }
   travail={...travail,...appliquerCommandeFinanciere(travail,l.type==='depense'?{id,now,type:'payer',compteId,libelle:l.libelle,montant:l.montant,dateISO:l.dateISO,source:l.source,soldeOccurrence:l.soldeOccurrence,avancerSurplus:l.avancerSurplus}:{id,now,type:'encaisser',compteId,libelle:l.libelle,montant:l.montant,dateISO:l.dateISO,entreeId:l.entreeId,occurrenceISO:l.occurrenceISO,soldeOccurrence:l.soldeOccurrence,compteEpargneId:l.compteEpargneId})};
   // Une justification ultérieure classe un mouvement déjà compris dans le constat.
   // Le prix réel reste consultable ; son effet nouveau sur le solde est nul.
   travail={...travail,validations:travail.validations.map(v=>v.id===id?{...v,rapprochementId:reference,...(ancien?{effetSoldeGestion:0}:{})}:v),suiviFinancier:{...travail.suiviFinancier,encaissements:travail.suiviFinancier.encaissements.map(e=>e.id===id?{...e,rapprochementId:reference,...(ancien?{effetSoldeGestion:0}:{})}:e)}};
  }
  const apres=travail.comptabilite!.comptes.find(a=>a.id===compteId)!.solde;
  if(ancien&&compte.nature==='gestion'&&compte.inclus){
   // Le retrait/transfert retrouvé est lui aussi déjà compris dans le constat.
   // Sa contrepartie reste réelle, sans flux historique supplémentaire sur ce compte.
   travail={...travail,epargne:{...travail.epargne,transferts:travail.epargne.transferts.map(t=>t.id===id?{...t,effetSoldeGestion:arrondi((t.effetSoldeGestion||0)-(apres-avant))}:t)}};
  }
  explique=arrondi(explique+apres-avant);ids.push(id);
 }
 const reste=arrondi((ancien?.reste??(cible-compte.solde))-explique);
 const patch=appliquerCommandeCompteSimple(travail,{id:c.id,now,type:'rapprocher',compteId,solde:cible,motif:c.motif,dateISO:c.type==='rapprocher'?dateISO:today});
 travail={...travail,...patch};
 const version:VersionRapprochement={id:c.id,dateHeure:now,motif:c.motif.trim(),lignes:JSON.parse(JSON.stringify(lignes)),operations:ids,reste};
 const r:RapprochementCompte=ancien?{...ancien,reste,versions:[...ancien.versions,version]}:{version:1,id:c.id,compteId,dateISO,dateHeure:now,soldeAvant:compte.solde,soldeConstate:cible,ecartInitial:arrondi(cible-compte.solde),reste,versions:[version],empreinte:''};
 r.empreinte=empreinteRapprochement(travail,operations(r));
 const ecarts=s.ecartsNonJustifies.filter(e=>e.rapprochementId!==r.id&&(!remplace||e.rapprochementId!==remplace.id));
 if(reste!==0)ecarts.push({id:'ecart-compte|'+r.id,rapprochementId:r.id,compteId,dateHeure:now,montant:Math.abs(reste),sens:reste>0?'entree':'sortie'});
 const journal=travail.journal.map(j=>j.id===c.id?{...j,libelle:(ancien?'Justification du rapprochement · ':'Rapprochement · ')+compte.nom,nouvelleValeur:{...c,rapprochementId:r.id},commentaire:ancien?'Qualification de faits déjà compris dans le solde constaté. Le compte rapproché conserve son solde actuel.':'Solde réellement constaté, opérations identifiées et reliquat conservés séparément.'}:j);
 const changements:Partial<AppStore>={...travail,comptabilite:{...travail.comptabilite!,rapprochements:[...(s.comptabilite.rapprochements||[]).filter(x=>x.id!==r.id).map(x=>x.id===remplace?.id?{...x,remplacePar:r.id}:x),r]},ecartsNonJustifies:ecarts,journal};
 // Le magasin ne reçoit que les collections modifiées, jamais un état temporaire complet.
 const resultat:Partial<AppStore>={};for(const k of Object.keys(changements) as (keyof AppStore)[])if(changements[k]!==s[k]&&typeof changements[k]!=='function')(resultat as any)[k]=changements[k];return resultat;
}

/** Un rapport périmé reste importable ; un rapport structurellement incohérent est refusé. */
export function verifierRapprochements(s:AppStore){
 const rs=s.comptabilite?.rapprochements;if(rs===undefined)return;
 exige(Array.isArray(rs)&&new Set(rs.map(r=>r.id)).size===rs.length,'Registre des rapprochements invalide.');
 for(const r of rs){
  exige(r?.version===1&&r.id&&s.comptabilite?.comptes.some(c=>c.id===r.compteId)&&dateValide(r.dateISO)&&Number.isFinite(new Date(r.dateHeure).getTime())&&[r.soldeAvant,r.soldeConstate,r.ecartInitial,r.reste].every(Number.isFinite)&&r.ecartInitial===arrondi(r.soldeConstate-r.soldeAvant)&&typeof r.empreinte==='string','Constat de rapprochement invalide.');
  exige(Array.isArray(r.versions)&&r.versions.length>0&&r.versions[0].id===r.id&&new Set(r.versions.map(v=>v.id)).size===r.versions.length,'Versions de rapprochement invalides.');
  if(r.remplacePar)exige(rs.some(x=>x.id===r.remplacePar&&x.id!==r.id&&x.compteId===r.compteId&&new Date(x.dateHeure)>=new Date(r.dateHeure)),'Constat de remplacement introuvable.');
  let reste=r.ecartInitial;const ids=new Set<string>();
  for(const v of r.versions){
   exige(s.comptabilite?.commandes.includes(v.id)&&v.motif?.trim()&&Number.isFinite(new Date(v.dateHeure).getTime())&&Array.isArray(v.lignes)&&Array.isArray(v.operations),'Justification de rapprochement invalide.');
   const attendues:string[]=[];
   for(const l of v.lignes){
    exige(l?.id&&!ids.has(l.id)&&l.libelle?.trim()&&montantValide(l.montant)&&dateValide(l.dateISO)&&l.dateISO<=r.dateISO&&['depense','entree','transfert','correction'].includes(l.type),'Ligne de rapprochement invalide.');ids.add(l.id);
    const sens=l.type==='depense'?-1:l.type==='entree'?1:l.sens==='entree'?1:l.sens==='sortie'?-1:0;
    exige(sens!==0,'Sens de justification invalide.');reste=arrondi(reste-sens*l.montant);
    if(l.type!=='correction'){
     const id=v.id+'|ligne|'+l.id;attendues.push(id);exige(s.suiviFinancier.commandes.includes(id)||s.comptabilite?.commandes.includes(id),'Preuve d’opération rapprochée absente.');
     const preuve=s.journal.find(j=>j.id===id)?.nouvelleValeur;
     exige(preuve&&preuve.montant===l.montant&&preuve.dateISO===l.dateISO&&preuve.libelle?.trim()===l.libelle.trim()||l.type==='transfert'&&preuve?.montant===l.montant&&preuve.dateISO===l.dateISO,'Justification sans preuve financière correspondante.');
     if(l.type==='transfert')exige(preuve.type==='transfert'&&preuve.de===(l.sens==='entree'?l.autreCompteId:r.compteId)&&preuve.vers===(l.sens==='entree'?r.compteId:l.autreCompteId),'Comptes du transfert justifié incohérents.');
     else exige(preuve.type===(l.type==='depense'?'payer':'encaisser')&&preuve.compteId===r.compteId,'Compte de l’opération justifiée incohérent.');
    }
   }
   exige(v.reste===reste&&JSON.stringify(v.operations)===JSON.stringify(attendues),'Total de justification de rapprochement incohérent.');
  }
  exige(r.reste===reste,'Reliquat de rapprochement incohérent.');
 }
}
