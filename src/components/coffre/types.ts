import type {ModeleCoffre,ObjectifCoffre,OuvertureCoffre} from '../../domain/coffre';
export interface PorteProps{
 nom:string;modele:ModeleCoffre;montant:string;montantBrut:number;preservation:number;niveau:string;record:number;alerte?:string;vide:boolean;
 ouverture:OuvertureCoffre;code?:number[];lieux?:string[];objectif?:ObjectifCoffre;paye:number;
 emplacements:{compteId:string;nom:string;valeur:number}[];carnet:{libelle:string;valeur:string}[];
 liste:{id:string;libelle:string;montant:number;paye:boolean}[];
 /** Comptes dont l'argent libre peut entrer au coffre. */
 sources:{id:string;nom:string;max:number}[];
 /** Vue reçue par lien : on regarde, on ne change rien. */
 invite?:boolean;
 /** Renvoie le message d'erreur, ou null si la commande est faite. */
 onCommande:(commande:Record<string,unknown>)=>string|null;
 lien?:()=>string;onQuitter:()=>void;
}
