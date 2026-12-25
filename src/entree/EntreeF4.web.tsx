/** Entrée de F4 (maquette validée) : chargement, bienvenue et trois pages à toucher. */
import React,{useEffect,useRef} from 'react';
import html from './entreeHtml';

export type Compte='apple'|'google';
/** Apple et Google restent masqués tant que leurs accès et la vérification serveur ne sont pas configurés. */
const COMPTES_CONFIGURES:Compte[]=[];

export default function EntreeF4({onTerminer,onRestaurer}:{onTerminer:(prenom:string)=>void;onRestaurer:()=>void}){
 const cadre=useRef<HTMLIFrameElement>(null),actions=useRef({onTerminer,onRestaurer});actions.current={onTerminer,onRestaurer};
 useEffect(()=>{const recevoir=(e:MessageEvent)=>{
   if(e.source!==cadre.current?.contentWindow||e.data?.f4!=='entree')return;
   if(e.data.action==='fin')actions.current.onTerminer(String(e.data.prenom||'').slice(0,40));
   if(e.data.action==='restaurer')actions.current.onRestaurer();
  };window.addEventListener('message',recevoir);return()=>window.removeEventListener('message',recevoir);},[]);
 return <iframe ref={cadre} title="Bienvenue dans F4" sandbox="allow-scripts" srcDoc={html.replace('__COMPTES__',JSON.stringify(COMPTES_CONFIGURES))} style={{border:0,width:'100%',height:'100%',flex:1,background:'#020a24'}}/>;
}
