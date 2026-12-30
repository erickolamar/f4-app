/** Proposer, vérifier, appliquer et annuler des décisions : un seul comportement, partout. */
import {useMemo,useState} from 'react';
import {useAppStore,useRacineF4} from '../../store/useAppStore';
import {simulerAjustement,terminerAjustement} from '../../domain/ajustements';
import {diagnosticDuPlan} from '../../domain/revisionPlan';
import {construireRoute,indiceMaitrise,proposerDecisions,brouillonDecisions,surHorizon,type Proposition} from '../../domain/feuilleRoute';
import {formatMontant} from '../../utils/finance';
import type {ResultatsFinanciers} from '../../domain/resultats';

export default function useDecisions(r:ResultatsFinanciers,ouvert:boolean,onApplique:()=>void,onRefus:()=>void){
 const store=useAppStore(),racine=useRacineF4(),mini=store.contexteMini;
 const route=useMemo(()=>construireRoute(r),[r]);
 const imp=useMemo(()=>indiceMaitrise(store,r,mini?.id||'personnel'),[store,r,mini?.id]);
 const [erreur,setErreur]=useState('');
 const [annulable,setAnnulable]=useState<{avant:Record<string,unknown>;apres:Record<string,unknown>;nombre:number}>();
 const propositions=useMemo(()=>ouvert?proposerDecisions(store,r):[],[ouvert,store,r]);
 const verdict=(choix:Proposition[])=>{let res=route;if(choix.length){try{res=construireRoute(simulerAjustement(surHorizon(racine.getState(),r.finISO),brouillonDecisions(racine.getState(),r.finISO,choix),new Date().toISOString()).resultats);}catch(e){return {ok:false,texte:e instanceof Error?e.message:'Ces choix ne vont pas ensemble.'};}}return {ok:res.pire>=0,texte:res.pire>=0?'La route tient':'Il manquera jusqu’à '+formatMontant(-res.pire)};};
 const appliquer=(choix:Proposition[])=>{try{
   const base=racine.getState(),now=new Date().toISOString(),p=brouillonDecisions(base,r.finISO,choix,now);
   const depart=imp.reference?base.diagnosticsPlan:[...(base.diagnosticsPlan||[]),diagnosticDuPlan(base,'personnel','rapide',now,r.finISO)];
   const patch={...terminerAjustement({...surHorizon(base,r.finISO),plansAjustement:[...(base.plansAjustement||[]),p]},p.id,true,now)};
   if(patch.horizonResultats)patch.horizonResultats=base.horizonResultats;
   const tout={...patch,diagnosticsPlan:depart} as Record<string,unknown>;
   const ancien=Object.fromEntries(Object.keys(tout).map(k=>[k,(base as unknown as Record<string,unknown>)[k]]));
   racine.setState(tout as never);setAnnulable({avant:ancien,apres:tout,nombre:choix.length});onApplique();setErreur('');
  }catch(e){onRefus();setErreur(e instanceof Error?e.message:'Ces décisions ne peuvent pas être appliquées.');}};
 // On n'annule que si rien d'autre n'a changé depuis.
 const annuler=()=>{if(!annulable)return;const s=racine.getState() as unknown as Record<string,unknown>;
  if(Object.keys(annulable.apres).every(k=>s[k]===annulable.apres[k])){racine.setState(annulable.avant as never);setErreur('');}else setErreur('Vos finances ont changé depuis : annulez plutôt depuis l’ajustement de votre plan.');
  setAnnulable(undefined);};
 return {propositions,verdict,appliquer,annuler,annulable,erreur};
}
