/** Entrée de F4 (maquette validée) : chargement, bienvenue et trois pages à toucher. */
import React,{useEffect,useRef,useState} from 'react';
import html from './entreeHtml';
import {connecterGoogle,useCompte} from '../compte/session';

/** Google passe par Firebase ; Apple reste affiché « Bientôt ». « retour » : F4 déjà configuré, seule la connexion est demandée. */
export default function EntreeF4({onTerminer,onRestaurer,retour=false}:{onTerminer:(prenom:string)=>void;onRestaurer:()=>void;retour?:boolean}){
 // Fixé à l’ouverture : la page ne doit pas repartir de zéro quand la connexion aboutit.
 const compte=useCompte(),[page]=useState(()=>html.replace('__DEPART__',retour?'retour':compte?'connecte':'nouveau'));
 const cadre=useRef<HTMLIFrameElement>(null),actions=useRef({onTerminer,onRestaurer});actions.current={onTerminer,onRestaurer};
 useEffect(()=>{const recevoir=(e:MessageEvent)=>{
   if(e.source!==cadre.current?.contentWindow||e.data?.f4!=='entree')return;
   if(e.data.action==='fin')actions.current.onTerminer(String(e.data.prenom||'').slice(0,40));
   if(e.data.action==='restaurer')actions.current.onRestaurer();
   if(e.data.action==='google')connecterGoogle().then(r=>cadre.current?.contentWindow?.postMessage({f4:'compte',...r},'*'));
  };window.addEventListener('message',recevoir);return()=>window.removeEventListener('message',recevoir);},[]);
 return <iframe ref={cadre} title="Bienvenue dans F4" sandbox="allow-scripts" srcDoc={page} style={{border:0,width:'100%',height:'100%',flex:1,background:'#020a24'}}/>;
}
