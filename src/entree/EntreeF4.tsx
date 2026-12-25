/** Hors navigateur, l’entrée animée n’est pas encore disponible : on passe directement au parcours. */
import {useEffect} from 'react';
export default function EntreeF4({onTerminer}:{onTerminer:(prenom:string)=>void;onRestaurer:()=>void}){
 useEffect(()=>{onTerminer('');},[]);
 return null;
}
