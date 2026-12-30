import NouvelleRessourceCorrection from './NouvelleRessourceCorrection';
import type {ModificationPlan} from '../domain/ajustements';
import RapportAjustementFenetre from './RapportAjustementFenetre';
import AjustementRessources from './AjustementRessources';
import ProgrammeAjustement from './ProgrammeAjustement';
import FicheDepense from './FicheDepense';
import AjustementSpecifique from './AjustementSpecifique';
import {cleEcheance} from '../domain/echeances';
import React,{useState} from 'react';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {useProgrammesNavigation} from '../programmes/navigation';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {type PlanAjustement} from '../domain/ajustements';
import {type CibleAjustement} from '../domain/exploration';
import ExplorationFinanciere,{type RacineExplication,type ArchiveExplication} from './ExplorationFinanciere';
import PlanAjustementFenetre from './PlanAjustementFenetre';
import BilanEcheances from './BilanEcheances';
import ExplorationEcarts from './ExplorationEcarts';
import FichePaiement from './FichePaiement';
import type {NatureEcart} from '../domain/ecarts';
import {Action} from '../programmes/ui';
type Ecran={mode:'nouvelle-ressource';mesure:ModificationPlan}|{mode:'poste';cible:CibleAjustement;simulation?:boolean;periode?:{debutISO:string;finISO:string}}|{mode:'ecarts';initial:NatureEcart;periode?:{debutISO:string;finISO:string}}|{mode:'paiement';id:string}|{mode:'exploration';initial:RacineExplication;archive?:ArchiveExplication;simulation?:boolean;dateInitiale?:string;fluxInitial?:string}|{mode:'plan';cible?:CibleAjustement;planId?:string;rapport?:boolean;vueInitiale?:'probleme'|'solutions'|'resultat';mesureId?:string;periode?:{debutISO:string;finISO:string}}|{mode:'historique'}|{mode:'echeance';cle:string};
export default function EspaceExplication({planISF,cheminInitial,initial='isf',mode='exploration',cible,planId,dateInitiale,fluxInitial,simulationInitiale=false,onClose,onTermine,periodeEcarts,onPlanification,onOptionsPoste,outilInitial}:{planISF?:boolean;cheminInitial?:string[];simulationInitiale?:boolean;outilInitial?:import('./AjustementSpecifique').OutilAjustement;dateInitiale?:string;fluxInitial?:string;planId?:string;onOptionsPoste?:()=>void;onPlanification?:()=>void;periodeEcarts?:{debutISO:string;finISO:string};initial?:RacineExplication|'imprevus'|'economies-reelles'|'depenses-reelles'|'prevu-reel';mode?:'exploration'|'plan'|'historique'|'poste'|'ajuster';cible?:CibleAjustement;onClose:()=>void;onTermine?:(plan:PlanAjustement)=>void}){
 const api=useRacineF4();
 const [pile,setPile]=useState<Ecran[]>([mode==='ajuster'&&cible?{mode:'plan',cible}:mode==='plan'&&planId?{mode:'plan',planId,rapport:true}:mode==='exploration'&&['imprevus','economies-reelles','depenses-reelles','prevu-reel'].includes(initial)?{mode:'ecarts',periode:periodeEcarts,initial:initial==='economies-reelles'?'economies':initial==='depenses-reelles'?'depenses':initial==='prevu-reel'?'prevu':'imprevus'}:{mode,initial,cible,dateInitiale,fluxInitial,simulation:simulationInitiale} as Ecran]),h=usePlanAjustement(),r=useResultatsFinanciers(),nav=useProgrammesNavigation();
 const courant=pile[pile.length-1],push=(e:Ecran)=>setPile(p=>[...p,e]);
 const revenirProgramme=()=>setPile(xs=>{const i=xs.map(e=>e.mode==='plan'&&!e.cible&&!e.rapport&&!e.planId).lastIndexOf(true);return i>=0?xs.slice(0,i+1):[...xs.slice(0,-1),{mode:'plan'}];});
 const ajuster=(c?:CibleAjustement)=>push({mode:'plan',cible:c});
 const voirResultat=()=>setPile(xs=>{const i=xs.findIndex(e=>e.mode==='plan'&&!e.cible&&!e.rapport&&!e.planId);return [...(i>=0?xs.slice(0,i):[]),{mode:'plan',vueInitiale:'resultat'}];});
 const fermer=()=>{const p=courant.mode==='plan'?api.getState().plansAjustement?.find(p=>p.id===courant.planId):undefined;if(p?.phase==='applique'&&onTermine){onClose();onTermine(p);return;}if(pile.length>1)setPile(p=>p.slice(0,-1));else onClose();};
 const rapport=(id:string)=>{const p=h.plans.find(p=>p.id===id);setPile(xs=>[...(xs[xs.length-1].mode==='historique'?xs:xs.slice(0,-1)),{mode:'plan',planId:id||undefined,rapport:id?true:false,cible:!id&&h.plan?.mode==='specifique'?h.plan.cibleInitiale:undefined}]);};
 const terminer=()=>{if(courant.mode==='plan'){const p=api.getState().plansAjustement?.find(p=>p.id===courant.planId);if(p&&p.phase==='applique'){onClose();onTermine?.(p);return;}}fermer();};
 return <>{pile.map((ecran,index)=>{const visible=index===pile.length-1;
  if(ecran.mode==='nouvelle-ressource')return visible?<NouvelleRessourceCorrection key={index+'|nouvelle-ressource'} initial={ecran.mesure} onClose={fermer} onRapport={rapport}/>:null;
  if(ecran.mode==='poste')return <FicheDepense simulation={ecran.simulation} key={index+'|poste'} visible={visible} cible={ecran.cible} periodeInitiale={ecran.periode} onClose={fermer} onModifier={index===0?onPlanification:undefined} onOptions={index===0?onOptionsPoste:undefined} onAjuster={(cible,periode)=>{const m=h.plan?.modifications.find(m=>m.ressource&&(m.cible.id===cible.id||m.cible.id+'-remboursement'===cible.id));push(m?{mode:'nouvelle-ressource',mesure:m}:{mode:'plan',cible,periode});}} onEcheance={source=>push({mode:'echeance',cle:r.plan.echeances.find(e=>e.source.type===source.type&&e.source.id===source.id&&e.source.dateISO===source.dateISO)?.cle||cleEcheance(source)})} onPaiement={id=>push({mode:'paiement',id})}/>;
  if(ecran.mode==='plan'&&!ecran.cible&&!ecran.rapport&&!ecran.planId)return <ProgrammeAjustement key={index+'|programme'} visible={visible} vueInitiale={ecran.vueInitiale} dateCible={index===0?dateInitiale:undefined} onAjuster={ajuster} onModifier={m=>push({mode:'plan',cible:m.cible,mesureId:m.id})} onClose={fermer} onPoste={(cible,simulation=true)=>{if(cible.type==='programme'){onClose();nav.ouvrir(cible.id);return;}const m=h.plan?.modifications.find(m=>m.ressource&&m.cible.id===cible.id);push(m?{mode:'nouvelle-ressource',mesure:m}:['charge','besoin','engagement'].includes(cible.type)?{mode:'poste',cible,simulation}:{mode:'plan',cible});}} onRapport={rapport} onExplorer={(initial,simulation=true)=>push({mode:'exploration',initial,simulation})}/>;
  if(ecran.mode==='plan'&&ecran.cible&&['entree','epargne','investissement'].includes(ecran.cible.type)&&!ecran.rapport&&!ecran.planId)return <AjustementRessources key={index+'|ressources'} visible={visible} cible={ecran.cible} onClose={fermer} onRapport={rapport} onRevenir={revenirProgramme}/>;
  if(ecran.mode==='plan'&&ecran.cible&&['charge','besoin','engagement'].includes(ecran.cible.type)&&!ecran.rapport&&!ecran.planId)return <AjustementSpecifique key={index+'|specifique'} visible={visible} outilInitial={index===0?outilInitial:undefined} cible={ecran.cible} mesureId={ecran.mesureId} periode={ecran.periode} onClose={fermer} onRapport={rapport} onResultat={voirResultat} onRetourProgramme={revenirProgramme} onComplet={revenirProgramme}/>;
  if(ecran.mode==='plan'&&ecran.rapport&&ecran.planId)return <RapportAjustementFenetre key={index+'|rapport|'+ecran.planId} visible={visible} planId={ecran.planId} onProgramme={revenirProgramme} onClose={fermer} onRapport={rapport} onExplorer={(initial,archive)=>push({mode:'exploration',initial,archive})} onTermine={terminer}/>;
  if(ecran.mode==='ecarts')return <ExplorationEcarts key={index+'|ecarts'} visible={visible} initial={ecran.initial} periode={ecran.periode} onClose={fermer} onPaiement={id=>push({mode:'paiement',id})} onAjuster={ajuster} onPoste={(cible,periode)=>push({mode:'poste',cible,periode})} onEcheance={cle=>push({mode:'echeance',cle})}/>;
  if(ecran.mode==='paiement')return <FichePaiement key={index+'|paiement'} visible={visible} id={ecran.id} onClose={fermer} onPoste={cible=>push({mode:'poste',cible})} onAjuster={ajuster}/>;
  if(ecran.mode==='echeance')return <BilanEcheances key={index+'|echeance'} visible={visible} echeances={r.plan.echeances} initialCle={ecran.cle} onClose={fermer} onPoste={cible=>push({mode:'poste',cible})}/>;
  if(ecran.mode==='exploration')return <ExplorationFinanciere key={index+'|exploration'} planISF={index===0&&planISF} cheminInitial={index===0?cheminInitial:undefined} visible={visible} initial={ecran.initial} dateInitiale={ecran.dateInitiale} fluxInitial={ecran.fluxInitial} archive={ecran.archive} simulation={ecran.simulation} onClose={fermer} onSimuler={ajuster} onEcheance={cle=>push({mode:'echeance',cle})} onProgramme={id=>{onClose();nav.ouvrir(id);}}/>;
  return <PlanAjustementFenetre key={index+'|'+ecran.mode} visible={visible} historique={ecran.mode==='historique'} cible={ecran.mode==='plan'?ecran.cible:undefined} planId={ecran.mode==='plan'?ecran.planId:undefined} rapport={ecran.mode==='plan'&&ecran.rapport} onClose={fermer} onRapport={rapport} onExplorer={(initial,archive)=>push({mode:'exploration',initial,archive,simulation:!archive})} onTermine={terminer}/>;
 })}</>;

}
export function HistoriqueAjustements(){
 const api=useRacineF4();
 const h=usePlanAjustement(),[ouvert,setOuvert]=useState(false);
 return <><Action secondaire label={'Plans d’ajustement · '+h.plans.filter(p=>p.phase!=='brouillon').length+' rapport(s)'+(h.plan?' · essais en cours':'')} onPress={()=>setOuvert(true)}/>{ouvert?<EspaceExplication mode="historique" onClose={()=>setOuvert(false)}/>:null}</>;
}
