import type {ModeleCoffre} from '../../domain/coffre';
export interface PorteProps{
 nom:string;modele:ModeleCoffre;montant:string;preservation:number;niveau:string;record:number;alerte?:string;vide:boolean;
 emplacements:{nom:string;montant:string}[];carnet:{libelle:string;valeur:string}[];montantBrut:number;
 onModele:(m:ModeleCoffre)=>void;onQuitter:()=>void;onAlimenter:()=>void;onRetirer:()=>void;onArchiver:()=>void;
}
