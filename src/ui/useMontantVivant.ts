import {useEffect,useRef} from 'react';
import {apparaitre,envol,rouleaux} from './effets';

/** Un montant qui change s’envole ; `rouleau` fait tourner les chiffres à l’ouverture de l’écran.
 * `favorableSiHausse` : faux pour des sorties ou des dettes. Un autre contexte (`identite`) n’anime rien. */
export function useMontantVivant(valeur:number,{identite='',rouleau=false,leger=false,favorableSiHausse=true,actif=true}:{identite?:string;rouleau?:boolean;leger?:boolean;favorableSiHausse?:boolean;actif?:boolean}={}){
 const ref=useRef<any>(null),avant=useRef<{valeur:number;identite:string}|undefined>(undefined);
 useEffect(()=>{const a=avant.current;avant.current={valeur,identite};
  if(!actif||!Number.isFinite(valeur))return;
  if(leger){if(!a||a.valeur!==valeur)apparaitre(ref.current);return;}
  if(!a){if(rouleau){const t=setTimeout(()=>rouleaux(ref.current),120);return()=>clearTimeout(t);}return;}
  if(a.identite!==identite||a.valeur===valeur||!Number.isFinite(a.valeur))return;
  const ecart=valeur-a.valeur;envol(ref.current,ecart,(ecart>0)===favorableSiHausse,(ecart>0?'+ ':'− ')+Math.round(Math.abs(ecart)).toLocaleString('fr-FR'));
 },[valeur,identite,actif]);
 return ref;
}
