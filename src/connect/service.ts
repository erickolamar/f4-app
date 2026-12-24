import {useEffect,useSyncExternalStore} from 'react';
import {Platform} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {reconcile,type Snapshot} from './model';
import {fusionnerValidations} from '../domain/validationListe';
import {reserveTotale} from '../programmes/finance';
import {nativeSnapshot} from './native';
import type {Programme} from '../programmes/types';

export async function packProgram(p:Programme){
 const snapshot=nativeSnapshot(useAppStore.getState(),p);
 const bytes=new TextEncoder().encode(JSON.stringify(snapshot));
 const stamp=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 return {snapshot,stamp};
}
export async function shareProgram(p:Programme,role:string,message:string,version?:number){
 return send({type:'linkNative',...await packProgram(p),role,message,version});
}
// Les modifications du propriétaire repartent après rapprochement des règlements reçus.
async function publishChanges(data:Snapshot){
 for(const space of data.spaces){
  const native=space.native;
  if(!native||space.owner!==data.uid||space.closed)continue;
  const p=useAppStore.getState().programmes.items.find(item=>item.id===native.key);
  if(!p)continue;
  const pack=await packProgram(p);
  if((pack.stamp!==native.stamp||!native.fresh)&&!session.busy&&session.data?.uid===data.uid)
   await send({type:'refreshNative',...pack,space:space.id,version:space.version});
 }
}

type Request={type:string;[key:string]:unknown};
type Session={data?:Snapshot;error?:string;busy?:boolean;expired?:boolean};
let session:Session={};
const watchers=new Set<()=>void>();
function set(next:Session){session=next;watchers.forEach(fn=>fn())}
function subscribe(fn:()=>void){watchers.add(fn);return ()=>{watchers.delete(fn)}}
export function useConnect(){return useSyncExternalStore(subscribe,()=>session,()=>session)}
export function available(){
 const {soldeActuel,programmes}=useAppStore.getState();
 return soldeActuel-reserveTotale(programmes)-(programmes.connect?.attentes||[]).reduce((a,e)=>a+e.montant,0);
}
let running:Promise<boolean>|undefined;
let retry:{body:string;key:string}|undefined;
async function perform(request:Request){
 const {type}=request,auth=type==='activate'||type==='login'||type==='register'||type==='registerLink',sync=type==='sync';
 const bound=useAppStore.getState().programmes.connect?.uid;
 if(!bound&&!auth&&type!=='logout')return false;
 if(!sync)set({...session,busy:true,error:undefined});
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),12000);
 try{
  if(Platform.OS!=='web')throw Error('Ouvrez F4 Connect dans la version web.');
  if(['gift','fund'].includes(type)&&Number(request.n)>available())throw Error('Le disponible personnel ne couvre pas cet envoi.');
  const body=JSON.stringify({...request,bound});
  const write=!auth&&!sync&&type!=='logout';
  const key=write?(retry?.body===body?retry.key:globalThis.crypto.randomUUID()):undefined;
  if(key)retry={key,body};
  const res=await fetch('/api/connect',{method:'POST',headers:{'Content-Type':'application/json','X-F4':'connect',...(request.snapshot?{'X-F4-Programme':'1'}:{})},credentials:'same-origin',signal:abort.signal,body:JSON.stringify({...request,bound,key})});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Le service Connect est indisponible sur ce site.');
  const data=await res.json();
  if(!res.ok){
   if(res.status===401){set({expired:true,error:data.error});return false}
   throw Error(data.error||'Impossible de traiter cette demande.');
  }
  if(type==='logout'){retry=undefined;set({expired:true});return true}
  const root=useAppStore.getState();
  if(root.programmes.connect?.uid!==bound)throw Error('Le contexte personnel a changé. Rouvrez Connect.');
  const patch=reconcile(root,data,auth),validations=fusionnerValidations(root.validationsListes,data.validations);
  if(validations)patch.validationsListes=validations;
  if(Object.keys(patch).length)useAppStore.setState(patch);
  if(write)retry=undefined;
  set({data});
  if(sync||auth||['pay','line','defer','decide'].includes(type))setTimeout(()=>{void publishChanges(data).catch(()=>set({...session,error:'Actualisez le partage du programme.'}))},0);
  return true;
 }catch(e){
  const message=e instanceof TypeError||abort.signal.aborted?'Connexion interrompue. Vérifiez l’activité avant de réessayer.':(e as Error).message;
  set({...session,busy:false,error:message});return false;
 }finally{clearTimeout(timeout)}
}
export async function send(request:Request):Promise<boolean>{
 if(running){if(request.type==='sync'||session.busy)return false;await running;return send(request)}
 const task=perform(request);running=task;
 try{return await task}finally{if(running===task)running=undefined}
}
// Aucun accès réseau tant que l’utilisateur n’a pas associé son F4.
export function useConnectSync(enabled:boolean){
 useEffect(()=>{
  if(!enabled||Platform.OS!=='web')return;
  const refresh=()=>{if(!session.expired&&!document.hidden)void send({type:'sync'})};
  refresh();const timer=setInterval(refresh,15000);
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)};
 },[enabled]);
}
