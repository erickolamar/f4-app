import type {AppStore} from '../store/useAppStore';
import type {RacineProgrammes} from './commands';
import type {CommandeProgramme} from './types';
import {synchroniserComptes} from '../domain/comptes';
import {compteSourcePourDate} from '../domain/affectationComptes';
import {jourISO,arrondi} from './finance';

/** L'ancien solde non réparti n'est jamais réattribué à une banque inventée. */
export function compteHistoriqueProgramme(root:RacineProgrammes,id:string){
 const o=root.programmes.operations.find(o=>o.id===id);
 return o?.compteGestionId||(root.comptabilite?.comptes.some(c=>c.id==='principal')?'principal':undefined);
}

/** Pont vers le registre commun : les fonds internes restent distincts du cash personnel. */
export function comptabiliserProgramme(root:RacineProgrammes,c:CommandeProgramme,patch:Partial<RacineProgrammes>,historiqueAutorise?:string):Partial<RacineProgrammes>{
 if(!Object.keys(patch).length)return patch;
 if(!root.comptabilite){if(c.compteGestionId||c.type==='operation'&&c.operation.compteGestionId||c.type==='mouvement'&&c.mouvement.compteGestionId)throw Error('Activez les comptes avant de choisir un compte pour le projet.');return patch;}
 if(patch.comptabilite)return patch;
 const b=root.comptabilite,complet=root as AppStore,p=root.programmes.items.find(p=>p.id===c.programmeId);
 const origine=c.type==='annuler_operation'?root.programmes.operations.find(o=>o.id===c.operationId):undefined;
 const mouvement=c.type==='mouvement'?c.mouvement:c.type==='confirmer_mouvement'?root.programmes.mouvements.find(m=>m.id===c.mouvementId):undefined;
 const personnel=c.type==='payer_source'||c.type==='operation'&&c.operation.compte==='principal'||origine?.compte==='principal'||mouvement&&(mouvement.source==='principal'||mouvement.destination==='principal')||c.type==='clore'&&c.reliquat==='restituer'&&(patch.soldeActuel??root.soldeActuel)!==root.soldeActuel;
 if(!personnel)return patch;
 const ancienneOrigine=origine?compteHistoriqueProgramme(root,origine.id):undefined;
 const compteId=ancienneOrigine||c.compteGestionId||(c.type==='operation'?c.operation.compteGestionId:undefined)||mouvement?.compteGestionId||(c.type==='payer_source'?compteSourcePourDate(complet,p?.source):undefined)||b.gestionDefaut;
 if(origine&&!ancienneOrigine)throw Error('L’ancien compte n’est pas identifié. Vérifiez le solde réel avant de corriger cette ancienne opération.');
 const compte=b.comptes.find(a=>a.id===compteId),ancienAutorise=ancienneOrigine||historiqueAutorise;
 if(!compte||compte.nature!=='gestion'||!compte.inclus&&compte.id!==ancienAutorise)throw Error('Choisissez un compte de gestion inclus pour cette opération du projet.');
 const dateISO=c.type==='operation'?c.operation.dateISO:c.type==='confirmer_mouvement'?c.dateISO:c.type==='mouvement'?c.mouvement.dateISO:jourISO(new Date(c.now||Date.now()));
 const resultat=synchroniserComptes(complet,patch as Partial<AppStore>,{gestionId:compteId,id:c.id,now:c.now,dateISO,autoriserHorsGestion:compte.id===ancienAutorise});
 const effet=arrondi((resultat.soldeActuel??root.soldeActuel)-root.soldeActuel);
 const nouvellesOperations=new Set((patch.programmes?.operations||[]).filter(o=>!root.programmes.operations.some(a=>a.id===o.id)&&o.compte==='principal').map(o=>o.id));
 const programmes=patch.programmes?{...patch.programmes,
  operations:patch.programmes.operations.map(o=>nouvellesOperations.has(o.id)?{...o,compteGestionId:compteId,effetSoldeGestion:effet}:o),
  mouvements:patch.programmes.mouvements.map(m=>(!root.programmes.mouvements.some(a=>a.id===m.id)||c.type==='confirmer_mouvement'&&m.id===c.mouvementId)&&(m.source==='principal'||m.destination==='principal')?{...m,compteGestionId:compteId}:m)
 }:undefined;
 return {...resultat,...(programmes?{programmes}:{}),...(patch.validations?{validations:patch.validations.map(v=>!root.validations.some(a=>a.id===v.id)?{...v,compteGestionId:compteId,effetSoldeGestion:effet}:v)}:{}),
  ...(resultat.journal?{journal:resultat.journal.map(j=>j.id===c.id?{...j,nouvelleValeur:{...j.nouvelleValeur,compteGestionId:compteId}}:j)}:{})} as Partial<RacineProgrammes>;
}
