import {useEffect} from 'react';
import {AppState,Platform} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {cloturesBudgetsAutomatiques} from '../domain/budgetsFinanciers';

/** Le réglage automatique écrit un bilan traçable ; les lectures/simulations restent pures. */
export default function useCloturesBudgets(){
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>,arrete=false;
  const traiter=()=>{if(arrete||!useAppStore.persist.hasHydrated())return;
   const s=useAppStore.getState();
   if(!s.contexteMini&&!s.contexteRevision){try{const commandes=cloturesBudgetsAutomatiques(s);if(commandes.length)s.executerFinanciers(commandes);}catch{/* Une clôture incompatible reste à vérifier dans sa fiche, sans bloquer l'ouverture. */}}
   clearTimeout(timer);const prochain=new Date();prochain.setHours(24,0,1,0);timer=setTimeout(traiter,Math.max(1000,prochain.getTime()-Date.now()));
  };
  const hydration=useAppStore.persist.onFinishHydration(traiter),abonnement=AppState.addEventListener('change',etat=>{if(etat==='active')traiter();});
  if(Platform.OS==='web'){window.addEventListener('focus',traiter);document.addEventListener('visibilitychange',traiter);}
  traiter();return()=>{arrete=true;clearTimeout(timer);hydration();abonnement.remove();if(Platform.OS==='web'){window.removeEventListener('focus',traiter);document.removeEventListener('visibilitychange',traiter);}};
 },[]);
}
