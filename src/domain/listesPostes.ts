import type {AppStore} from '../store/useAppStore';
import {completerNonDetaille,totalLignes,type LigneBrouillon,type LigneListe,type ListeDepense} from './listes';

/** La liste de détail d’un poste de consultation, toujours facultative. */
export type TypePoste='charge'|'engagement'|'besoin';
export const cleModele=(contexte:string,id:string)=>contexte+'|'+id;
/** Ce qui revient garde une liste modèle, copiée pour chaque date ; le reste porte directement sa liste. */
export function revient(root:AppStore,type:TypePoste,id:string):boolean{
 if(type==='charge'){const c=root.charges.find(x=>x.id===id);return !!c&&c.periode!=='Ponctuel';}
 return type==='engagement'&&!!root.engagements.find(x=>x.id===id)?.echelonne;
}
/** Lignes prêtes à garder : un montant conservé au-dessus du total devient « non détaillé ». */
export function lignesGardees(lignes:LigneBrouillon[],montant:number):LigneListe[]{
 const l:LigneListe[]=lignes.map(({horsPlan:_,...x})=>({...x,versements:[]}));
 return montant>totalLignes(l)?completerNonDetaille(l,montant):l;
}
/** La copie d’une date : la modifier ou la pointer ne change ni le modèle ni les autres dates. */
export function copieModele(contexte:string,type:TypePoste,id:string,dateISO:string,titre:string,modele:LigneListe[]):ListeDepense{
 return{id:'liste-'+id+'-'+dateISO,contexte,titre,dateISO,pointage:true,source:{type,id,dateISO},lignes:modele.map(x=>({...x,id:x.id+'-'+dateISO,versements:[]}))};
}
/** La liste d’un poste à date unique : la prévision suit son total. */
export function listeUnique(contexte:string,type:TypePoste,id:string,dateISO:string,titre:string,lignes:LigneListe[]):ListeDepense{
 return{id:'liste-'+id,contexte,titre,dateISO,pointage:false,creee:true,source:{type,id,dateISO},lignes};
}
