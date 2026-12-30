import React,{useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';

/** Les fenêtres, et les emplacements que F4 réserve à la pastille par-dessus une fenêtre qui n’est pas un dialogue. */
const HOTES='[aria-modal="true"],[data-bnk-pulse-hote]';
const premierPlan=()=>Array.from(document.querySelectorAll<HTMLElement>(HOTES)).filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').pop()||null;
/** Portail dans le dialogue actif : conserve son piège de focus et n'ajoute
 * aucun fond modal. Le reste de l'écran demeure utilisable. */
export function PulsePortail({children,prioritaire,identite,onBalayage}:{children:ReactNode;prioritaire:boolean;identite:string;onBalayage?:()=>void}){
 const balayer=useRef(onBalayage);balayer.current=onBalayage;
 const ancre=useRef<HTMLSpanElement>(null),[hote,setHote]=useState<HTMLElement|null>(null),[position,setPosition]=useState({bottom:90,maxHeight:400});
 useLayoutEffect(()=>{
  const proprietaire=ancre.current?.closest<HTMLElement>(HOTES)||null;
  const dialogueInitial=premierPlan();
  // Un conteneur propre évite de partager la délégation des clics avec le
  // conteneur déjà géré par React Native Web (notamment les dialogues).
  const conteneur=document.createElement('div');conteneur.dataset.bnkPulsePortail='';
  let depart:{x:number;y:number}|undefined;
  const commencer=(e:PointerEvent)=>{if((e.target as Element)?.closest('[data-testid="bnk-pulse-entete"]'))depart={x:e.clientX,y:e.clientY};};
  const finir=(e:PointerEvent)=>{if(depart){const dx=e.clientX-depart.x,dy=e.clientY-depart.y;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)balayer.current?.();}depart=undefined;};
  conteneur.addEventListener('pointerdown',commencer);conteneur.addEventListener('pointerup',finir);conteneur.addEventListener('pointercancel',()=>{depart=undefined;});
  const placer=()=>{
   const devant=premierPlan();
   const autorise=devant===proprietaire||prioritaire&&(devant===dialogueInitial||!devant&&!proprietaire);
   if(autorise){const parent=devant||document.body;if(conteneur.parentElement!==parent)parent.appendChild(conteneur);setHote(conteneur);}
   else {conteneur.remove();setHote(null);}
   const v=window.visualViewport,basVisible=(v?.offsetTop||0)+(v?.height||window.innerHeight),decalage=Math.max(0,window.innerHeight-basVisible);
   const clavier=decalage>100||window.innerWidth<=480&&document.activeElement?.matches('input,textarea');
   const nav=document.getElementById('f4-bottom-nav'),pied=document.querySelector<HTMLElement>('[data-testid="f4-saisie-validation"]');
   // Dans Saisir, il reste au-dessus de la ligne « Fermer » et de la zone placée en bas.
   const reperes=Array.from(document.querySelectorAll<HTMLElement>('[data-testid="f4-saisie-fermer"],[data-testid="f4-saisie-bas"]')).map(e=>e.getBoundingClientRect().top).filter(Boolean);
   const limite=devant?window.innerHeight-8:Math.min(nav?.getBoundingClientRect().top||window.innerHeight,pied?.getBoundingClientRect().top||window.innerHeight,...reperes);
   // Le champ peut être actif sans que le clavier soit monté : la ligne « Fermer » reste libre.
   const plancher=!devant&&reperes.length?window.innerHeight-Math.min(...reperes)+8:0;
   setPosition({bottom:Math.max(plancher,clavier?decalage+8:Math.max(8,window.innerHeight-limite+8)),maxHeight:Math.max(120,(v?.height||window.innerHeight)-24)});
  };
  placer();
  // La fenêtre arrive en glissant : on se replace une fois posée.
  const reprises=[250,700].map(t=>setTimeout(placer,t));
  const observer=new MutationObserver(placer);observer.observe(document.body,{childList:true,subtree:true});
  const v=window.visualViewport;v?.addEventListener('resize',placer);v?.addEventListener('scroll',placer);window.addEventListener('resize',placer);document.addEventListener('focusin',placer);document.addEventListener('focusout',placer);
  return()=>{reprises.forEach(clearTimeout);observer.disconnect();conteneur.remove();v?.removeEventListener('resize',placer);v?.removeEventListener('scroll',placer);window.removeEventListener('resize',placer);document.removeEventListener('focusin',placer);document.removeEventListener('focusout',placer);};
 },[identite,prioritaire]);
 return <><span ref={ancre} aria-hidden="true" style={{display:'none'}}/>{hote?createPortal(<div data-bnk-pulse-layer style={{position:'fixed',bottom:position.bottom,right:0,left:0,zIndex:10000,pointerEvents:'none',display:'flex',justifyContent:'center'}}><div style={{width:'100%',maxWidth:700,pointerEvents:'none',maxHeight:position.maxHeight,overflowY:'auto'}}>{children}</div></div>,hote):null}</>;
}
