export interface DemandeRevision {methode:string;args:unknown[];contexte:string;format?:'rapide'|'complet';libelle?:string;cible?:{type:string;id:string}}
type Ecoute=(d:DemandeRevision)=>void;
let ecoute:Ecoute|undefined;
const ouvertures=new Set<()=>void>();
export function suivreOuvertureRevision(fn:()=>void){ouvertures.add(fn);return()=>{ouvertures.delete(fn);};}
export function installerRevisionPlan(fn:Ecoute){ecoute=fn;return()=>{if(ecoute===fn)ecoute=undefined;};}
export function demanderRevisionPlan(d:DemandeRevision){if(!ecoute)return false;ecoute(d);ouvertures.forEach(fn=>fn());return true;}
export function reevaluerPlan(contexte='personnel',format?:'rapide'|'complet'){return demanderRevisionPlan({methode:'revoir',args:[],contexte,format,libelle:'Réévaluer mon plan'});}
export function parametrerDepense(cible:{type:string;id:string},contexte='personnel'){return demanderRevisionPlan({methode:'revoir',args:[],contexte,format:'complet',cible,libelle:'Consultation · paramétrage futur de la dépense'});}
