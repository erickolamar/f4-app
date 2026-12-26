import {useEffect,useRef,useState} from 'react';
import {Platform,View} from 'react-native';
// Sur le web, l’événement tactile porte la position dans `touches`, pas directement.
const ordonnee=(e:unknown)=>{const t=e as {pageY?:number;touches?:ArrayLike<{pageY:number}>};return t.touches?.[0]?.pageY??t.pageY??0;};
// Un défilement ne suffit pas : il faut tirer loin et en insistant.
const COURSE=160,DUREE=350,CRANS=600;
/** Zone repliée par défaut : un tirage insistant vers le bas, liste déjà en haut, l’ouvre ; remonter la liste la referme. */
export default function useTirage(){
 const [ouvert,setOuvert]=useState(false),y=useRef(0),depart=useRef<{y:number;t:number;haut:boolean}|null>(null),zone=useRef<View>(null),roue=useRef({total:0,fin:0});
 const debut=(pageY:number)=>{depart.current={y:pageY,t:Date.now(),haut:y.current<=2};};
 const bouge=(pageY:number)=>{const d=depart.current;if(!d)return;const dy=pageY-d.y;if(dy<-18){setOuvert(false);depart.current=null;}else if(d.haut&&dy>COURSE&&Date.now()-d.t>=DUREE){setOuvert(true);depart.current=null;}};
 useEffect(()=>{if(Platform.OS!=='web')return;const n=zone.current as unknown as HTMLElement|null;if(!n?.addEventListener)return;
  const molette=(e:WheelEvent)=>{const r=roue.current,now=Date.now();if(e.deltaY>10){r.total=0;setOuvert(false);return;}if(e.deltaY>=0||y.current>2){r.total=0;return;}if(now-r.fin>300)r.total=0;r.fin=now;r.total-=e.deltaY;if(r.total>CRANS){r.total=0;setOuvert(true);}};
  n.addEventListener('wheel',molette,{passive:true});return()=>n.removeEventListener('wheel',molette);},[]);
 return{ouvert,setOuvert,zone:{ref:zone,onTouchStart:(e:{nativeEvent:unknown})=>debut(ordonnee(e.nativeEvent)),onTouchMove:(e:{nativeEvent:unknown})=>bouge(ordonnee(e.nativeEvent)),onTouchEnd:()=>{depart.current=null;}},onScroll:(e:{nativeEvent:{contentOffset:{y:number}}})=>{y.current=e.nativeEvent.contentOffset.y;}};
}
