import {useMemo} from 'react';
import type {AppStore} from '../store/useAppStore';
import {jourISO} from '../programmes/finance';
import {useAppStore} from '../store/useAppStore';
import {commencerAjustement,simulerAjustement,terminerAjustement,ajouterModificationPlan,vueAjustement,type ModificationPlan,type PlanAjustement} from '../domain/ajustements';
const cache=new WeakMap<AppStore,Map<string,{valeur?:ReturnType<typeof simulerAjustement>;erreur:string}>>();
function simulationCommune(root:AppStore,p:PlanAjustement,jour:string){let entrees=cache.get(root);if(!entrees){entrees=new Map();cache.set(root,entrees);}const cle=p.id+'|'+jour;let v=entrees.get(cle);if(!v){try{v={valeur:simulerAjustement(root,p),erreur:''};}catch(e){v={erreur:(e as Error).message};}entrees.set(cle,v);}return v;}
const uid=()=> 'plan-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
export default function usePlanAjustement(){
 const scope=useAppStore(),root=useAppStore.getState(),contexte=scope.contexteMini?.id||'personnel';
 const plans=(root.plansAjustement||[]).filter(p=>p.contexte===contexte),plan=plans.find(p=>p.phase==='brouillon');
 const jour=jourISO();
 const simulation=useMemo(()=>plan?simulationCommune(root,plan,jour):{valeur:undefined,erreur:''},[root,plan,jour]);
 const modifier=(fn:(p:PlanAjustement,r:typeof root)=>PlanAjustement)=>{useAppStore.setState(r=>{const p=(r.plansAjustement||[]).find(p=>p.contexte===contexte&&p.phase==='brouillon');if(!p)throw Error('Commencez un plan d’ajustement.');const n=fn(p,r);simulerAjustement(r,n);return{plansAjustement:(r.plansAjustement||[]).map(x=>x.id===p.id?n:x)};});};
 return{contexte,plans,plan,simulation:simulation.valeur,erreur:simulation.erreur,vueReelle:scope,
  commencer:(options?:Pick<PlanAjustement,'mode'|'cibleInitiale'>)=>{let id=plan?.id;useAppStore.setState(r=>{const courant=(r.plansAjustement||[]).find(p=>p.contexte===contexte&&p.phase==='brouillon');if(courant){id=courant.id;return{};}const p={...commencerAjustement(r,contexte,uid()),...options};id=p.id;return{plansAjustement:[...(r.plansAjustement||[]),p]};});return id;},
  elargir:()=>modifier(p=>({...p,mode:'complet'})),
  ajouter:(m:ModificationPlan)=>modifier(p=>ajouterModificationPlan(p,m)),
  retirer:(id:string)=>useAppStore.setState(r=>({plansAjustement:(r.plansAjustement||[]).map(p=>p.contexte===contexte&&p.phase==='brouillon'?{...p,modifications:p.modifications.filter(m=>m.id!==id)}:p)})),
  objectif:(objectif:PlanAjustement['objectif'])=>modifier(p=>({...p,objectif})),
  actualiser:()=>modifier((p,r)=>({...commencerAjustement(r,contexte,p.id,undefined,p.objectif),commenceLe:p.commenceLe,modifications:p.modifications})),
  terminer:(id:string,appliquer:boolean)=>useAppStore.setState(r=>terminerAjustement(r,id,appliquer)),
 };
}
