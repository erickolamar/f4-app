import {configurationChargePourDate} from '../domain/echeances';
import {configurationEntreePourDate} from '../domain/versionsFinancieres';
import {useMemo} from 'react';
import type {AppStore} from '../store/useAppStore';
import {jourISO} from '../programmes/finance';
import {useAppStore} from '../store/useAppStore';
import {commencerAjustement,simulerAjustement,terminerAjustement,ajouterModificationPlan,vueAjustement,cibleConfig,type ModificationPlan,type PlanAjustement} from '../domain/ajustements';
const cache=new WeakMap<AppStore,Map<string,{valeur?:ReturnType<typeof simulerAjustement>;erreur:string}>>();
function simulationCommune(root:AppStore,p:PlanAjustement,jour:string){let entrees=cache.get(root);if(!entrees){entrees=new Map();cache.set(root,entrees);}const cle=p.id+'|'+jour;let v=entrees.get(cle);if(!v){try{v={valeur:simulerAjustement(root,p),erreur:''};}catch(e){v={erreur:(e as Error).message};}entrees.set(cle,v);}return v;}
function referencePoste(root:AppStore,p:PlanAjustement,m:ModificationPlan){const vue=vueAjustement(root,p.contexte),cfg=cibleConfig(vue,m.cible),date=m.durable?.dateEffet||m.regle?.debutISO||m.cible.dateISO||p.debutISO;return m.cible.type==='charge'?configurationChargePourDate(vue,m.cible.id,date,cfg):m.cible.type==='entree'&&cfg?configurationEntreePourDate(vue,cfg,date):cfg;}
const uid=()=> 'plan-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
export default function usePlanAjustement(){
 const scope=useAppStore(),root=useAppStore.getState(),contexte=scope.contexteMini?.id||'personnel';
 const plans=(root.plansAjustement||[]).filter(p=>p.contexte===contexte),plan=plans.find(p=>p.phase==='brouillon');
 const jour=jourISO();
 const simulation=useMemo(()=>plan?simulationCommune(root,plan,jour):{valeur:undefined,erreur:''},[root,plan,jour]);
 const modifier=(fn:(p:PlanAjustement,r:typeof root)=>PlanAjustement)=>{useAppStore.setState(r=>{const p=(r.plansAjustement||[]).find(p=>p.contexte===contexte&&p.phase==='brouillon');if(!p)throw Error('Commencez un plan d’ajustement.');const n=fn(p,r);const rapport=simulerAjustement(r,n).rapport;return{plansAjustement:(r.plansAjustement||[]).map(x=>x.id===p.id?{...n,dernierRapport:rapport,actualiseLe:new Date().toISOString()}:x)};});};
 return{contexte,plans,plan,simulation:simulation.valeur,erreur:simulation.erreur,vueReelle:scope,
  commencer:(options?:Pick<PlanAjustement,'mode'|'cibleInitiale'>)=>{let id=plan?.id;useAppStore.setState(r=>{const courant=(r.plansAjustement||[]).find(p=>p.contexte===contexte&&p.phase==='brouillon');if(courant){id=courant.id;return{};}const p={...commencerAjustement(r,contexte,uid()),...options};id=p.id;return{plansAjustement:[...(r.plansAjustement||[]),p]};});return id;},
  elargir:()=>modifier(p=>({...p,mode:'complet'})),
  progresser:(etape:NonNullable<PlanAjustement['etape']>,accepter?:string,episodeISO?:string)=>modifier(p=>({...p,mode:'complet',etape,episodeISO,acceptations:accepter?[...new Set([...(p.acceptations||[]),accepter])]:p.acceptations})),
  ajouter:(m:ModificationPlan)=>modifier((p,r)=>ajouterModificationPlan(p,{...m,parametresAvant:m.parametresAvant??JSON.parse(JSON.stringify(referencePoste(r,p,m)||null)),qualification:m.qualification||(m.durable&&m.cible.type==='entree'?'ressource':m.fractions?'fractionnement':m.nouvelleDateISO?'report':m.cible.type==='epargne'?'epargne':m.cible.type==='investissement'?'placement':m.regle?.type==='exclusion'?'suspension':'reduction')})),
  retirer:(id:string)=>useAppStore.setState(r=>({plansAjustement:(r.plansAjustement||[]).map(p=>p.contexte===contexte&&p.phase==='brouillon'?{...p,modifications:p.modifications.filter(m=>m.id!==id),dernierRapport:undefined}:p)})),
  objectif:(objectif:PlanAjustement['objectif'])=>modifier(p=>({...p,objectif})),
  actualiser:()=>modifier((p,r)=>({...p,...commencerAjustement(r,contexte,p.id,undefined,p.objectif),mode:p.mode,cibleInitiale:p.cibleInitiale,etape:p.etape,episodeISO:p.episodeISO,acceptations:[],dernierRapport:undefined,referencesPrecedentes:[...(p.referencesPrecedentes||[]),{date:p.actualiseLe,avant:p.avant,composition:p.composition,empreinte:p.empreinte,acceptations:p.acceptations}],commenceLe:p.commenceLe,modifications:p.modifications})),
  terminer:(id:string,appliquer:boolean)=>useAppStore.setState(r=>terminerAjustement(r,id,appliquer)),
 };
}
