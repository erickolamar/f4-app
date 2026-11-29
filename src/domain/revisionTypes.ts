import type {HorizonAnalyse} from './horizon';
import type {ResultatsFinanciers} from './resultats';
export interface Planification {etat:'a_integrer'|'confirmee';revisionId?:string;dateDecision?:string}
export interface DiagnosticPlan {id:string;contexte:string;dateHeure:string;referenceISO:string;finISO:string;empreinte:string;resultats:ResultatsFinanciers;format:'rapide'|'complet';horizon?:HorizonAnalyse}
export interface RevisionPlan {id:string;contexte:string;dateHeure:string;libelle:string;format:'rapide'|'complet';avant:DiagnosticPlan;apres:DiagnosticPlan;changements:string[];risqueAccepte:boolean}
export type NatureMouvement='charge'|'engagement'|'besoin'|'imprevu'|'entree'|'epargne'|'investissement'|'mini'|'solde'|'transfert'|'perimetre';
export interface MouvementSolde {id:string;contexte:string;dateISO:string;dateHeure:string;libelle:string;montant:number;soldeAvant?:number;soldeApres?:number;nature:NatureMouvement;references:string[];source?:{type:'paiement'|'entree'|'journal';id:string};preuve:'ecriture'|'historique'}
