import type {ExecutionListe,ModeleCoffre,NatureLigne,ObjectifCoffre,OuvertureCoffre} from '../../domain/coffre';
export interface LigneVue{id:string;libelle:string;montant:number;paye:boolean;reste?:number;nature?:NatureLigne;dateISO?:string;total?:number;avance?:number;paiements?:{montant:number;dateISO:string;enCours?:boolean;mode?:'courant'|'hors'}[]}
export interface PorteProps{
 nom:string;modele:ModeleCoffre;montant:string;montantBrut:number;preservation:number;niveau:string;record:number;alerte?:string;vide:boolean;
 ouverture:OuvertureCoffre;code?:number[];lieux?:string[];objectif?:ObjectifCoffre;paye:number;
 creeLe?:string;depuis?:string;suivant?:string;palier?:string;
 emplacements:{compteId:string;nom:string;valeur:number;depuis?:string;lieu?:string}[];carnet:{libelle:string;valeur:string;execution?:string;compteId?:string}[];
 liste:LigneVue[];executions?:ExecutionListe[];
 /** Les autres coffres et les comptes courants, pour verser le reliquat d’un coffre supprimé. */
 autresCoffres?:{id:string;nom:string}[];comptes?:{id:string;nom:string}[];
 /** Renvoie le message d’erreur, ou null : supprime le coffre et garde les lignes non payées dans le plan. */
 onSupprimer?:(vers:{coffre?:string;compte?:string})=>string|null;
 planDisponible?:{type:NatureLigne;id:string;libelle:string;montant:number;dateISO?:string}[];
 /** Comptes dont l'argent libre peut entrer au coffre. */
 sources:{id:string;nom:string;max:number}[];
 /** Vue reçue par lien : on regarde, on ne change rien. */
 invite?:boolean;
 /** Renvoie le message d'erreur, ou null si la commande est faite. */
 onCommande:(commande:Record<string,unknown>)=>string|null;
 lien?:()=>string;onQuitter:()=>void;
}
