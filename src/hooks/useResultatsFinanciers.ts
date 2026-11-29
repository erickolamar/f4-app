import {useEffect,useMemo,useState} from 'react';
import {AppState,Platform} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {calculerResultats} from '../domain/resultats';
import {resoudreHorizon} from '../domain/horizon';
import {jourISO} from '../programmes/finance';
export {finHorizon} from '../domain/horizon';
/** Réévalue les périodes mobiles au changement de jour et au retour dans l'application. */
export function useJourCourant(){
 const [referenceISO,setReference]=useState(jourISO);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  const actualiser=()=>{setReference(jourISO());clearTimeout(timer);const prochaine=new Date();prochaine.setHours(24,0,1,0);timer=setTimeout(actualiser,Math.max(1000,prochaine.getTime()-Date.now()));};
  actualiser();const abonnement=AppState.addEventListener('change',etat=>{if(etat==='active')actualiser();});
  if(Platform.OS==='web'){window.addEventListener('focus',actualiser);document.addEventListener('visibilitychange',actualiser);}
  return()=>{clearTimeout(timer);abonnement.remove();if(Platform.OS==='web'){window.removeEventListener('focus',actualiser);document.removeEventListener('visibilitychange',actualiser);}};
 },[]);
 return referenceISO;
}
export default function useResultatsFinanciers(finISO?:string){
 const store=useAppStore(),referenceISO=useJourCourant();
 const fin=finISO||resoudreHorizon(store.horizonResultats,referenceISO,store.contexteMini?.finISO);
 return useMemo(()=>calculerResultats(store,fin,referenceISO),[store,fin,referenceISO]);
}
