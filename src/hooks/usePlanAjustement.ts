import {diagnosticDuPlan} from '../domain/revisionPlan';
import {configurationChargePourDate} from '../domain/echeances';
import {configurationEntreePourDate} from '../domain/versionsFinancieres';
import {useMemo} from 'react';
import type {AppStore} from '../store/useAppStore';
import {jourISO} from '../programmes/finance';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {commencerAjustement,actualiserAjustement,simulerAjustement,terminerAjustement,ajouterModificationPlan,vueAjustement,cibleConfig,type ModificationPlan,type PlanAjustement} from '../domain/ajustements';
const cache=new WeakMap<AppStore,Map<string,{valeur?:ReturnType<typeof simulerAjustement>;erreur:string}>>();
function simulationCommune(root:AppStore,p:PlanAjustement,jour:string){let entrees=cache.get(root);if(!entrees){entrees=new Map();cache.set(root,entrees);}const cle=p.id+'|'+jour;let v=entrees.get(cle);if(!v){try{v={valeur:simulerAjustement(root,p),erreur:''};}catch(e){v={erreur:(e as Error).message};}entrees.set(cle,v);}return v;}
function referencePoste(root:AppStore,p:PlanAjustement,m:ModificationPlan){const vue=vueAjustement(root,p.contexte),cfg=cibleConfig(vue,m.cible),date=m.durable?.dateEffet||m.regle?.debutISO||m.cible.dateISO||p.debutISO;return m.cible.type==='charge'?configurationChargePourDate(vue,m.cible.id,date,cfg):m.cible.type==='entree'&&cfg?configurationEntreePourDate(vue,cfg,date):cfg;}
const uid=()=> 'plan-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
export default function usePlanAjustement(){
 const api=useRacineF4();
 const scope=useAppStore(),root=api.getState(),contexte=scope.contexteMini?.id||'personnel';
 const plans=(root.plansAjustement||[]).filter(p=>p.contexte===contexte),plan=plans.find(p=>p.phase==='brouillon');
 const jour=jourISO();
 const simulation=useMemo(()=>plan?simulationCommune(root,plan,jour):{valeur:undefined,erreur:''},[root,plan,jour]);
 const modifier=(fn:(p:PlanAjustement,r:typeof root)=>PlanAjustement)=>{api.setState(r=>{const p=(r.plansAjustement||[]).find(p=>p.contexte===contexte&&p.phase==='brouillon');if(!p)throw Error('Commencez un plan d’ajustement.');const n=fn(p,r);const rapport=simulerAjustement(r,n).rapport;return{plansAjustement:(r.plansAjustement||[]).map(x=>x.id===p.id?{...n,dernierRapport:rapport,actualiseLe:new Date().toISOString()}:x)};});};
 return{contexte,plans,plan,simulation:simulation.valeur,erreur:simulation.erreur,vueReelle:scope,
  commencer:(options?:Pick<PlanAjustement,'mode'|'cibleInitiale'>)=>{let id=plan?.id;api.setState(r=>{const courant=(r.plansAjustement||[]).find(p=>p.contexte===contexte&&p.phase==='brouillon');if(courant){id=courant.id;return{};}const p={...commencerAjustement(r,contexte,uid()),...options};id=p.id;return{plansAjustement:[...(r.plansAjustement||[]),p]};});return id;},
  elargir:()=>api.setState(r=>({plansAjustement:(r.plansAjustement||[]).map(p=>p.contexte===contexte&&p.phase==='brouillon'?{...p,mode:'complet'}:p)})),
  progresser:(etape:NonNullable<PlanAjustement['etape']>,accepter?:string,episodeISO?:string)=>modifier(p=>({...p,mode:'complet',etape,episodeISO,acceptations:accepter?[...new Set([...(p.acceptations||[]),accepter])]:p.acceptations})),
  ajouter:(mesures:ModificationPlan|ModificationPlan[])=>modifier((plan,racine)=>{
   const liste=Array.isArray(mesures)?mesures:[mesures];
   return liste.reduce((p,m)=>{
    const r=racine;
    return ajouterModificationPlan(p,{...m,parametresAvant:m.parametresAvant??JSON.parse(JSON.stringify(referencePoste(r,p,m)||null)),qualification:m.qualification||(m.durable&&m.cible.type==='entree'?'ressource':m.fractions?'fractionnement':m.nouvelleDateISO?'report':m.cible.type==='epargne'?'epargne':m.cible.type==='investissement'?'placement':m.regle?.type==='exclusion'?'suspension':'reduction')});
   },plan);
  }),
  retirer:(id:string)=>api.setState(r=>({plansAjustement:(r.plansAjustement||[]).map(p=>p.contexte===contexte&&p.phase==='brouillon'?{...p,modifications:p.modifications.filter(m=>m.id!==id),dernierRapport:undefined}:p)})),
  objectif:(objectif:PlanAjustement['objectif'])=>modifier(p=>({...p,objectif})),
  actualiser:()=>api.setState(r=>({plansAjustement:(r.plansAjustement||[]).map(p=>p.contexte===contexte&&p.phase==='brouillon'?actualiserAjustement(r,p):p)})),
  terminer:(id:string,appliquer:boolean)=>api.setState(r=>{
   const patch=terminerAjustement(r,id,appliquer);if(!appliquer||scope.contexteRevision)return patch;
   const p=patch.plansAjustement?.find(p=>p.id===id);if(!p)return patch;
   const format=p.mode==='complet'?'complet' as const:'rapide' as const,next={...r,...patch},apres=diagnosticDuPlan(next,contexte,format),avant=diagnosticDuPlan(r,contexte,format,undefined,apres.finISO);
   return{...patch,diagnosticsPlan:[...(r.diagnosticsPlan||[]),apres],revisionsPlan:[...(r.revisionsPlan||[]),{id:'revision-'+p.id,contexte,dateHeure:apres.dateHeure,format,libelle:p.titre+' · ajustement confirmé',avant,apres,changements:p.modifications.map(m=>m.libelle),risqueAccepte:!!p.acceptations?.length}]};
  }),
 };
}
