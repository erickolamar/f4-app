import React,{useState} from 'react';
import {useAppStore} from '../store/useAppStore';
import {useProgrammesNavigation} from '../programmes/navigation';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {type PlanAjustement} from '../domain/ajustements';
import {type CibleAjustement} from '../domain/exploration';
import ExplorationFinanciere,{type RacineExplication,type ArchiveExplication} from './ExplorationFinanciere';
import PlanAjustementFenetre from './PlanAjustementFenetre';
import BilanEcheances from './BilanEcheances';
import {Action} from '../programmes/ui';
type Ecran={mode:'exploration';initial:RacineExplication;archive?:ArchiveExplication}|{mode:'plan';cible?:CibleAjustement;planId?:string;rapport?:boolean}|{mode:'historique'}|{mode:'echeance';cle:string};
export default function EspaceExplication({initial='isf',mode='exploration',cible,onClose,onTermine}:{initial?:RacineExplication;mode?:'exploration'|'plan'|'historique';cible?:CibleAjustement;onClose:()=>void;onTermine?:(plan:PlanAjustement)=>void}){
 const [pile,setPile]=useState<Ecran[]>([{mode,initial,cible} as Ecran]),h=usePlanAjustement(),r=useResultatsFinanciers(),nav=useProgrammesNavigation();
 const courant=pile[pile.length-1],push=(e:Ecran)=>setPile(p=>[...p,e]);
 const fermer=()=>{const p=courant.mode==='plan'?useAppStore.getState().plansAjustement?.find(p=>p.id===courant.planId):undefined;if(p?.phase==='applique'&&onTermine){onClose();onTermine(p);return;}if(pile.length>1)setPile(p=>p.slice(0,-1));else onClose();};
 const rapport=(id:string)=>{const p=h.plans.find(p=>p.id===id);setPile(xs=>[...(xs[xs.length-1].mode==='historique'?xs:xs.slice(0,-1)),{mode:'plan',planId:id||undefined,rapport:id?true:false}]);};
 const terminer=()=>{if(courant.mode==='plan'){const p=useAppStore.getState().plansAjustement?.find(p=>p.id===courant.planId);if(p&&p.phase==='applique'){onClose();onTermine?.(p);return;}}fermer();};
 return <>{pile.map((ecran,index)=>{const visible=index===pile.length-1;
  if(ecran.mode==='echeance')return <BilanEcheances key={index+'|echeance'} visible={visible} echeances={r.plan.echeances} initialCle={ecran.cle} onClose={fermer}/>;
  if(ecran.mode==='exploration')return <ExplorationFinanciere key={index+'|exploration'} visible={visible} initial={ecran.initial} archive={ecran.archive} onClose={fermer} onSimuler={cible=>push({mode:'plan',cible})} onEcheance={cle=>push({mode:'echeance',cle})} onProgramme={id=>{onClose();nav.ouvrir(id);}}/>;
  return <PlanAjustementFenetre key={index+'|'+ecran.mode} visible={visible} historique={ecran.mode==='historique'} cible={ecran.mode==='plan'?ecran.cible:undefined} planId={ecran.mode==='plan'?ecran.planId:undefined} rapport={ecran.mode==='plan'&&ecran.rapport} onClose={fermer} onRapport={rapport} onExplorer={(initial,archive)=>push({mode:'exploration',initial,archive})} onTermine={terminer}/>;
 })}</>;

}
export function HistoriqueAjustements(){
 const h=usePlanAjustement(),[ouvert,setOuvert]=useState(false);
 return <><Action secondaire label={'Plans d’ajustement · '+h.plans.filter(p=>p.phase!=='brouillon').length+' rapport(s)'+(h.plan?' · essais en cours':'')} onPress={()=>setOuvert(true)}/>{ouvert?<EspaceExplication mode="historique" onClose={()=>setOuvert(false)}/>:null}</>;
}
