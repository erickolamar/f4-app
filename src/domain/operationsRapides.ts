import type {AppStore} from '../store/useAppStore';
import type {NatureSaisie} from './saisieRapide';
import type {ReferenceEcheance} from './resultatsTypes';
import {enumererEcheances} from './echeances';
import {configurationEntreePourDate,entreeApplicable} from './versionsFinancieres';
import {arrondi,dateValide,occurrencesProgramme} from '../programmes/finance';
export interface OperationRapide {id:string;posteId:string;dateISO:string;libelle:string;montant:number;categorie?:string;source?:ReferenceEcheance;chargeId?:string;entreeId?:string}
/** Lecture des échéances restantes du seul jour choisi ; aucune écriture ni hypothèse financière. */
export function operationsRapides(root:AppStore,contexte:string,dateISO:string,nature:NatureSaisie):OperationRapide[]{
 if(!dateValide(dateISO))return [];
 if(contexte!=='personnel'){const p=root.programmes.items.find(p=>p.id===contexte);if(!p||p.statut==='termine')return [];return occurrencesProgramme(root.programmes,p,dateISO,dateISO).filter(o=>o.dateISO===dateISO&&o.ligne.nature===(nature==='entree'?'entree':'depense')&&o.reste>0).map(o=>{const type=o.ligne.rubrique==='engagement'?'engagement':o.ligne.rubrique==='besoin'?'besoin':'charge';return{id:o.ligne.nature+'|'+o.ligne.id+'|'+dateISO,posteId:o.ligne.id,dateISO,libelle:o.ligne.libelle,montant:o.reste,categorie:root.detailsOperations?.[contexte+'|'+o.ligne.id]?.categorie||o.ligne.categorie||(o.ligne.configuration as {categorie?:string}|undefined)?.categorie,source:nature==='sortie'?{type,id:o.ligne.id,dateISO}:undefined,chargeId:nature==='sortie'&&type==='charge'?o.ligne.id:undefined,entreeId:nature==='entree'?o.ligne.id:undefined};});}
 if(nature==='sortie')return enumererEcheances(root,dateISO,dateISO).filter(e=>e.dateISO===dateISO&&e.reste>0&&e.statut!=='reportee'&&e.statut!=='annulee').map(e=>({id:e.source.type+'|'+e.source.id+'|'+dateISO,posteId:e.source.id,dateISO,libelle:e.libelle,montant:e.reste,categorie:root.detailsOperations?.['personnel|'+e.source.id]?.categorie||(e.source.type==='charge'?root.charges.find(c=>c.id===e.source.id)?.categorie:undefined),source:e.source,chargeId:e.source.type==='charge'?e.source.id:undefined}));
 return root.entrees.flatMap(e=>{const cfg=configurationEntreePourDate(root,e,dateISO);if(e.dejaRecue||!entreeApplicable(cfg,dateISO))return [];const receptions=(e.receptions||[]).filter(r=>r.occurrenceISO===dateISO);if(receptions.some(r=>r.soldee))return [];const reste=arrondi(cfg.montant-receptions.reduce((n,r)=>n+r.montant,0));return reste>0?[{id:'entree|'+e.id+'|'+dateISO,posteId:e.id,dateISO,libelle:e.libelle,montant:reste,categorie:root.detailsOperations?.['personnel|'+e.id]?.categorie||cfg.categorie,entreeId:e.id}]:[];});
}
