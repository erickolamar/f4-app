import React,{useState} from 'react';
import AjusterChoix from './AjusterChoix';
import EspaceExplication from './EspaceExplication';
import {lireArchiveFlux} from '../domain/exploration';
/** Toutes les entrées rapides rejoignent le même plan, sa confirmation et son rapport conservé. */
export default function StudioAjustement({visible,onClose,chargeId,onTermine,avecChoix=false}:{avecChoix?:boolean;visible:boolean;onClose:()=>void;chargeId?:string;onTermine?:(resume:{libelle:string;montantAvant:number;montantApres:number;soldeMinAvant:number;soldeMinApres:number;manqueAvant:number;manqueApres:number})=>void}){
 const [comme,setComme]=useState(false);
 if(!visible)return null;
 if(avecChoix&&!comme&&!chargeId)return <AjusterChoix onClose={onClose} onComme={()=>setComme(true)}/>;
 return <EspaceExplication mode={chargeId?"poste":"plan"} cible={chargeId?{type:'charge',id:chargeId}:undefined} onClose={()=>{setComme(false);onClose();}} onTermine={p=>{const m=p.modifications.find(m=>m.cible.id===chargeId)||p.modifications[0],avant=m?lireArchiveFlux(p.composition).find(f=>f.source?.id===m.cible.id)?.montant:undefined;if(m&&avant!==undefined&&p.rapport)onTermine?.({libelle:m.libelle,montantAvant:avant,montantApres:m.montant,soldeMinAvant:p.avant.minimum,soldeMinApres:p.rapport.apres.minimum,manqueAvant:p.avant.manque,manqueApres:p.rapport.apres.manque});}}/>;
}
