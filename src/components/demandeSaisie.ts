import type {OperationRapide} from '../domain/operationsRapides';
import type {PosteEpinglable} from '../domain/saisieCarnet';
/** Ce que la bulle du « + » demande à Saisir : Saisir l’exécute avec ses propres gestes. */
export type DemandeSaisie={type:'carte';carte:OperationRapide}|{type:'epingle';epingle:PosteEpinglable}|{type:'detail';carte?:OperationRapide;epingle?:PosteEpinglable};
let attente:DemandeSaisie|undefined,ecouteur:(()=>void)|undefined;
export function demanderSaisie(d:DemandeSaisie){attente=d;ecouteur?.();}
export function prendreDemande(){const d=attente;attente=undefined;return d;}
export function ecouterDemandes(f:()=>void){ecouteur=f;return()=>{if(ecouteur===f)ecouteur=undefined;};}
