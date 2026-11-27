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
