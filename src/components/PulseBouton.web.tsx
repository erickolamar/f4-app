import React,{useLayoutEffect,useRef,type CSSProperties,type ReactNode} from 'react';
import {StyleSheet,type StyleProp,type ViewStyle} from 'react-native';

/** Bouton HTML dans le portail flottant. L'écouteur appartient au bouton :
 * clic, toucher, Entrée et Espace déclenchent la même action une seule fois,
 * indépendamment de la délégation des événements des dialogues React Native Web. */
export default function PulseBouton({children,style,onPress,accessibilityLabel,accessibilityRole='button',accessibilityState,'aria-checked':checked}:{children:ReactNode;style?:StyleProp<ViewStyle>;onPress:()=>void;accessibilityLabel?:string;accessibilityRole?:'button'|'radio';accessibilityState?:{expanded?:boolean};'aria-checked'?:boolean}){
 const element=useRef<HTMLButtonElement>(null),action=useRef(onPress);action.current=onPress;
 useLayoutEffect(()=>{const bouton=element.current;if(!bouton)return;let debut:{x:number;y:number}|undefined,ignorerClicAvant=0;
  const cliquer=(e:MouseEvent)=>{e.stopPropagation();if(e.detail!==0&&performance.now()<ignorerClicAvant){e.preventDefault();return;}action.current();};
  // Garde le clavier ouvert et la capsule immobile entre le toucher et son
  // relâchement : la perte de focus ferait déplacer la pastille sous le doigt.
  const garderClavier=(e:PointerEvent)=>{if(e.pointerType==='touch'){debut={x:e.clientX,y:e.clientY};e.preventDefault();}else if(document.activeElement?.matches('input,textarea'))e.preventDefault();};
  // Les navigateurs tactiles peuvent supprimer le clic de compatibilité quand
  // pointerdown conserve le clavier. On traite alors le tap une seule fois.
  const terminerToucher=(e:PointerEvent)=>{if(e.pointerType==='touch'&&debut){const d=debut;debut=undefined;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<12){e.preventDefault();ignorerClicAvant=performance.now()+700;action.current();}}};
  const annulerToucher=()=>{debut=undefined;};
  bouton.addEventListener('pointerdown',garderClavier);bouton.addEventListener('pointerup',terminerToucher);bouton.addEventListener('pointercancel',annulerToucher);bouton.addEventListener('click',cliquer);return()=>{bouton.removeEventListener('pointerdown',garderClavier);bouton.removeEventListener('pointerup',terminerToucher);bouton.removeEventListener('pointercancel',annulerToucher);bouton.removeEventListener('click',cliquer);};},[]);
 const {paddingHorizontal,paddingVertical,...plat}=StyleSheet.flatten(style)||{};
 const css={appearance:'none',font:'inherit',textAlign:'left',cursor:'pointer',display:'flex',alignItems:'stretch',minWidth:0,margin:0,padding:0,borderWidth:0,borderStyle:'solid',backgroundColor:'transparent',boxSizing:'border-box',pointerEvents:'auto',...(paddingHorizontal!==undefined?{paddingLeft:paddingHorizontal,paddingRight:paddingHorizontal}:{}),...(paddingVertical!==undefined?{paddingTop:paddingVertical,paddingBottom:paddingVertical}:{}),...plat} as CSSProperties;
 return <button ref={element} type="button" role={accessibilityRole} aria-label={accessibilityLabel} aria-checked={checked} aria-expanded={accessibilityState?.expanded} style={css} onMouseDown={e=>{if(document.activeElement?.matches('input,textarea'))e.preventDefault();}}>{children}</button>;
}
