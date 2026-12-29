import {useEffect} from 'react';
import {AppState} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {resoudreReperes} from '../domain/reperesCalcul';

/** Tient à jour les dates des repères quand la situation change. */
export default function useReperes(){
 useEffect(()=>{let t:ReturnType<typeof setTimeout>|undefined;
  const traiter=()=>{clearTimeout(t);t=setTimeout(()=>{if(!useAppStore.persist.hasHydrated())return;const s=useAppStore.getState();if(s.contexteMini||s.contexteRevision)return;try{const patch=resoudreReperes(s);if(patch)useAppStore.setState(patch);}catch{/* Sans calcul possible, les dates restent. */}},120);};
  const a=useAppStore.subscribe(traiter),h=useAppStore.persist.onFinishHydration(traiter),app=AppState.addEventListener('change',e=>{if(e==='active')traiter();});traiter();
  return()=>{clearTimeout(t);a();h();app.remove();};},[]);
}
