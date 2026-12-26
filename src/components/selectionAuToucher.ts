import {Platform} from 'react-native';
/** Toucher un champ déjà rempli sélectionne tout ; un second toucher place le curseur. */
if(Platform.OS==='web'&&typeof document!=='undefined'){
 let vise:EventTarget|null=null;
 const champ=(c:EventTarget|null):c is HTMLInputElement|HTMLTextAreaElement=>c instanceof HTMLTextAreaElement||c instanceof HTMLInputElement&&/^(text|search|tel|email|url|number|password)?$/i.test(c.type);
 document.addEventListener('pointerdown',e=>{vise=champ(e.target)&&document.activeElement!==e.target?e.target:null;},true);
 document.addEventListener('focusin',e=>{const c=e.target;if(c!==vise||!champ(c))return;vise=null;if(!c.value)return;
  const tout=()=>{if(document.activeElement===c)c.select();};setTimeout(tout,0);
  // Le relâchement du doigt ne doit pas défaire la sélection.
  c.addEventListener('mouseup',ev=>{ev.preventDefault();tout();},{once:true});},true);
}
export {};
