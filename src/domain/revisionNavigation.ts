export interface DemandeRevision {methode:string;args:unknown[];contexte:string;format?:'rapide'|'complet';libelle?:string}
type Ecoute=(d:DemandeRevision)=>void;
let ecoute:Ecoute|undefined;
export function installerRevisionPlan(fn:Ecoute){ecoute=fn;return()=>{if(ecoute===fn)ecoute=undefined;};}
export function demanderRevisionPlan(d:DemandeRevision){if(!ecoute)return false;ecoute(d);return true;}
export function reevaluerPlan(contexte='personnel',format?:'rapide'|'complet'){return demanderRevisionPlan({methode:'revoir',args:[],contexte,format,libelle:'Réévaluer mon plan'});}
