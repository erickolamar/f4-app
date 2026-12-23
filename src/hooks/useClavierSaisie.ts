import {useEffect,useState} from 'react';
import {Keyboard,Platform} from 'react-native';

/** Le clavier natif et le viewport web pilotent la place disponible pour saisir. */
export default function useClavierSaisie(){
 const [ouvert,setOuvert]=useState(false);
 useEffect(()=>{
  const montrer=Keyboard.addListener('keyboardDidShow',()=>setOuvert(true));
  const cacher=Keyboard.addListener('keyboardDidHide',()=>setOuvert(false));
  if(Platform.OS!=='web')return()=>{montrer.remove();cacher.remove();};
  const viewport=window.visualViewport;
  const actualiser=()=>{
   const actif=document.activeElement;
   const champ=actif instanceof HTMLInputElement||actif instanceof HTMLTextAreaElement;
   setOuvert(champ&&window.innerWidth<=480);
  };
  const redimensionner=()=>{
   const actif=document.activeElement;
   const champ=actif instanceof HTMLInputElement||actif instanceof HTMLTextAreaElement;
   setOuvert(champ&&window.innerWidth<=480&&!!viewport&&window.innerHeight-viewport.height>100);
  };
  document.addEventListener('focusin',actualiser);
  document.addEventListener('focusout',actualiser);
  viewport?.addEventListener('resize',redimensionner);
  actualiser();
  return()=>{montrer.remove();cacher.remove();document.removeEventListener('focusin',actualiser);document.removeEventListener('focusout',actualiser);viewport?.removeEventListener('resize',redimensionner);};
 },[]);
 return ouvert;
}
/** Sur le web, seule la place réellement perdue prouve que le clavier est levé : un champ peut avoir le curseur sans clavier. */
export function useClavierLeve(){
 const [leve,setLeve]=useState(false);
 useEffect(()=>{
  if(Platform.OS!=='web'){const a=Keyboard.addListener('keyboardDidShow',()=>setLeve(true)),b=Keyboard.addListener('keyboardDidHide',()=>setLeve(false));return()=>{a.remove();b.remove();};}
  const v=window.visualViewport;let largeur=window.innerWidth,pleine=Math.max(window.innerHeight,v?.height||0);
  const mesurer=()=>{if(window.innerWidth!==largeur){largeur=window.innerWidth;pleine=window.innerHeight;}pleine=Math.max(pleine,window.innerHeight,v?.height||0);const actif=document.activeElement;setLeve(window.innerWidth<=700&&!!actif?.matches('input,textarea')&&pleine-(v?.height||window.innerHeight)>100);};
  v?.addEventListener('resize',mesurer);window.addEventListener('resize',mesurer);document.addEventListener('focusout',mesurer);document.addEventListener('focusin',mesurer);
  return()=>{v?.removeEventListener('resize',mesurer);window.removeEventListener('resize',mesurer);document.removeEventListener('focusout',mesurer);document.removeEventListener('focusin',mesurer);};
 },[]);
 return leve;
}
