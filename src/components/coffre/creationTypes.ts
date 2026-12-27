import type {ModeleCoffre,ObjectifCoffre,OuvertureCoffre} from '../../domain/coffre';
export interface CreationProps{
 nom:string;sources:{id:string;nom:string;max:number}[];onRetour:()=>void;
 onCreer:(c:{nom:string;modele:ModeleCoffre;ouverture:OuvertureCoffre;code?:number[];lieux?:string[];objectif?:ObjectifCoffre;compteId?:string;montant:number})=>string|null;
}
