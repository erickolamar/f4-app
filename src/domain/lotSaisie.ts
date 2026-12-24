import {rangementPonctuel} from './rangement';
import {nonConsommationsPourPaiement} from './suiviEcheances';
import {datesEntreeProches} from './versionsFinancieres';
import type {AppStore} from '../store/useAppStore';
import type {ReferenceEcheance} from './resultatsTypes';
import type {DetailsOperation} from './saisieTypes';
import {appliquerCommandeFinanciere} from './operations';
import {appliquerCommandeProgramme} from '../programmes/commands';
import {dateValide,jourISO,budgetProgramme} from '../programmes/finance';
import {vueAjustement} from './ajustements';
import {calculerResultats} from './resultats';
import {ligneDepuisF4} from '../programmes/vueF4';
export interface LigneSaisie {compteId?:string;id:string;libelle:string;montant:number;dateISO:string;nature:'sortie'|'entree';prevue:boolean;certain?:boolean;categorie?:string;commentaire?:string;source?:ReferenceEcheance;entreeId?:string;horsPlan?:boolean;occurrenceISO?:string;decision?:'partiel'|'economie'|'avance'|'surplus';details?:DetailsOperation['details'];exclue?:boolean}
export function validerVentilation(details:DetailsOperation['details'],parent?:number,ancienTotal?:number){const ids=new Set<string>();let total=0;for(const d of details){if(!d.id||ids.has(d.id)||!d.libelle.trim()||!Number.isFinite(d.montant)||d.montant<=0)throw Error('Détail invalide : donnez un nom, un montant positif et une référence unique.');ids.add(d.id);total+=d.montant;}if(parent!==undefined&&Math.round(total*100)>Math.round(parent*100)&&(ancienTotal===undefined||total>=ancienTotal))throw Error('Les détails dépassent le montant parent.');return total;}
/** Copie transactionnelle : tous les contrôles réussissent avant le seul set du store. */
export function preparerLotSaisie(root:AppStore,contexte:string,id:string,lignes:LigneSaisie[],origine:DetailsOperation['origine']='liste'):Partial<AppStore>{
 if(root.lotsSaisie?.includes(id))return {};
 if(!lignes.some(l=>!l.exclue))throw Error('La liste ne contient aucune opération à enregistrer.');
 if(lignes.length>200)throw Error('Limitez une liste à 200 lignes.');
 let vue=root;const ids=new Set<string>();for(const l of lignes.filter(l=>!l.exclue)){
  if(ids.has(l.id))throw Error('Référence de ligne en double.');ids.add(l.id);
  if(!l.libelle.trim()||!Number.isFinite(l.montant)||l.montant<=0||l.montant>1e12||!dateValide(l.dateISO))throw Error('Une ligne contient un montant, un libellé ou une date invalide.');
  if(l.prevue&&l.dateISO<jourISO()||!l.prevue&&l.dateISO>jourISO())throw Error('Vérifiez les dates et le statut des lignes.');
  if(l.prevue&&l.nature==='entree'&&typeof l.certain!=='boolean')throw Error('Confirmez la certitude des entrées à prévoir.');
  const operationId=id+'-'+l.id;
  if(contexte==='personnel'){
   let source=l.source,entreeId=l.entreeId;const r=calculerResultats(vue,l.dateISO>jourISO()?l.dateISO:jourISO());
   const nonConsommees=nonConsommationsPourPaiement(vue,source?.dateISO||l.dateISO,source?undefined:l.libelle),candidats=[...r.plan.echeances.filter(e=>!nonConsommees.some(n=>n.cle===e.cle)),...nonConsommees];
   if(!l.prevue&&l.nature==='sortie'&&!source&&!l.horsPlan){const cs=(l.horsPlan?[]:candidats).filter(e=>e.reste>0&&(e.libelle.trim().toLocaleLowerCase()===l.libelle.trim().toLocaleLowerCase()||nonConsommees.some(n=>n.cle===e.cle))).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));const postes=[...new Set(cs.map(e=>e.source.type+'|'+e.source.id))];if(postes.length>1)throw Error('Plusieurs postes correspondent à '+l.libelle+'. Choisissez sa prévision.');source=cs[0]?.source;}
   const e=source?candidats.find(e=>e.source.id===source!.id&&e.source.type===source!.type&&e.source.dateISO===source!.dateISO):undefined;
   if(!l.prevue&&e&&l.montant!==e.reste&&!l.decision)throw Error(l.libelle+' : confirmez paiement partiel, économie, avance ou dépassement.');
   if(!l.prevue&&l.nature==='entree'&&!entreeId&&!l.horsPlan){const es=vue.entrees.filter(e=>!e.dejaRecue&&e.libelle.trim().toLocaleLowerCase()===l.libelle.trim().toLocaleLowerCase());if(es.length>1)throw Error('Plusieurs entrées correspondent à '+l.libelle+'. Choisissez sa prévision.');entreeId=es[0]?.id;}
   const cfg=entreeId?vue.entrees.find(e=>e.id===entreeId):undefined;
   const c=l.prevue?{id:operationId,compteId:l.compteId,type:'planifier' as const,nature:l.nature,libelle:l.libelle,montant:l.montant,dateISO:l.dateISO,certain:l.certain,categorie:l.categorie,...(l.nature==='sortie'?{rangement:rangementPonctuel(l.libelle)}:{})}:l.nature==='sortie'?{id:operationId,compteId:l.compteId,type:'payer' as const,libelle:l.libelle,montant:l.montant,dateISO:l.dateISO,source,soldeOccurrence:l.decision==='economie',avancerSurplus:l.decision==='avance'}:{id:operationId,type:'encaisser' as const,libelle:l.libelle,montant:l.montant,dateISO:l.dateISO,entreeId,occurrenceISO:l.occurrenceISO||(cfg?datesEntreeProches(vue,cfg,l.dateISO)[0]:undefined)};
   vue={...vue,...appliquerCommandeFinanciere(vue,c)};
  }else{
   const p=vue.programmes.items.find(p=>p.id===contexte);if(!p)throw Error('Mini F4 introuvable.');
   if(l.prevue){const rubrique=l.nature==='entree'?'entree':rangementPonctuel(l.libelle),configuration:any={id:operationId,libelle:l.libelle,montant:l.montant,periode:'Ponctuel',type:'Variable',dateSpecifique:l.dateISO,certain:l.certain,planification:{etat:'a_integrer'}};vue={...vue,...appliquerCommandeProgramme(vue,{id:operationId,programmeId:contexte,type:'ligne',ligne:{...ligneDepuisF4(p,rubrique,configuration),planification:{etat:'a_integrer'}}})};}
   else{const cs=(l.horsPlan?[]:budgetProgramme(vue.programmes,p).occurrences).filter(o=>o.reste>0&&o.ligne.nature===(l.nature==='entree'?'entree':'depense')&&(l.source?o.ligne.id===l.source.id:o.ligne.libelle.trim().toLocaleLowerCase()===l.libelle.trim().toLocaleLowerCase())).map(o=>({reste:o.reste,dateISO:o.dateISO,source:{type:o.ligne.rubrique==='engagement'?'engagement':o.ligne.rubrique==='besoin'?'besoin':'charge',id:o.ligne.id,dateISO:o.dateISO}})).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));if(new Set(cs.map(e=>e.source.id)).size>1&&!l.source)throw Error('Choisissez le poste Mini F4 de '+l.libelle);const e=cs[0];if(l.nature==='sortie'&&e&&e.reste!==l.montant&&!l.decision)throw Error(l.libelle+' : confirmez la nature du paiement.');vue={...vue,...appliquerCommandeProgramme(vue,{id:operationId,programmeId:contexte,type:'operation',operation:{nature:l.nature==='entree'?'entree':'depense',libelle:l.libelle,montant:l.montant,dateISO:l.dateISO,compte:'programme',ligneId:e?.source.id,occurrenceISO:e?.source.dateISO,soldeOccurrence:l.decision==='economie',avancerSurplus:l.decision==='avance',imprevuOrigine:!e}})};}
  }
  validerVentilation(l.details||[],l.montant);
  vue={...vue,detailsOperations:{...vue.detailsOperations,[contexte+'|'+operationId]:{contexte,operationId,categorie:l.categorie,commentaire:l.commentaire?.trim()||undefined,details:l.details||[],origine,lotId:id}}};
 }
 const patch:Partial<AppStore>={};for(const k of ['soldeActuel','charges','entrees','engagements','besoins','validations','reglements','imprevus','journal','suiviFinancier','programmes','detailsOperations'] as const)if(vue[k]!==root[k])(patch as any)[k]=vue[k];
 patch.lotsSaisie=[...(root.lotsSaisie||[]),id];patch.journal=[...(patch.journal||root.journal),{id,dateHeure:new Date().toISOString(),typeObjet:'validation',libelle:'Liste enregistrée · '+lignes.filter(l=>!l.exclue).length+' opération(s)',nouvelleValeur:{contexte,lotId:id,origine,lignes:lignes.filter(l=>!l.exclue)},commentaire:'Écriture groupée atomique ; les détails analytiques ne sont pas des mouvements supplémentaires.'}];return patch;
}
