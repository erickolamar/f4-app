import React from 'react';
import EspaceExplication from './EspaceExplication';
import {lireArchiveFlux} from '../domain/exploration';
/** Toutes les entrées rapides rejoignent le même plan, sa confirmation et son rapport conservé. */
export default function StudioAjustement({visible,onClose,chargeId,onTermine}:{visible:boolean;onClose:()=>void;chargeId?:string;onTermine?:(resume:{libelle:string;montantAvant:number;montantApres:number;soldeMinAvant:number;soldeMinApres:number;manqueAvant:number;manqueApres:number})=>void}){
 if(!visible)return null;
 return <EspaceExplication mode={chargeId?"poste":"plan"} cible={chargeId?{type:'charge',id:chargeId}:undefined} onClose={onClose} onTermine={p=>{const m=p.modifications.find(m=>m.cible.id===chargeId)||p.modifications[0],avant=m?lireArchiveFlux(p.composition).find(f=>f.source?.id===m.cible.id)?.montant:undefined;if(m&&avant!==undefined&&p.rapport)onTermine?.({libelle:m.libelle,montantAvant:avant,montantApres:m.montant,soldeMinAvant:p.avant.minimum,soldeMinApres:p.rapport.apres.minimum,manqueAvant:p.avant.manque,manqueApres:p.rapport.apres.manque});}}/>;
}
