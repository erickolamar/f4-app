import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {fluxExplication} from '../domain/exploration';
import {CONSEILS,situationOuverture,type SituationOuverture} from '../domain/conseilOuverture';
import {LOGO_F,LOGO_4} from './coffre/logoTraces';

const CLE='f4-conseil-v1',RETOUR=30*60*1000;
let vuDansCettePage=false;
const Logo=({largeur,className}:{largeur:number;className?:string})=><svg className={className} width={largeur} height={largeur*500/778} viewBox="172 223 778 500" fillRule="evenodd" aria-label="F4"><path d={LOGO_F} fill="#F6F5F1"/><path d={LOGO_4} fill="#F1C777"/></svg>;
/** La formulation change d’une ouverture à l’autre. */
function phraseSuivante(s:SituationOuverture){
 const liste=CONSEILS[s].phrases;let vues:Record<string,number>={};
 try{vues=JSON.parse(localStorage.getItem(CLE)||'{}')||{};}catch{}
 const n=((vues[s]??-1)+1)%liste.length;
 try{localStorage.setItem(CLE,JSON.stringify({...vues,[s]:n}));}catch{}
 return liste[n];
}
function Ecran({onEntrer}:{onEntrer:()=>void}){
 const store=useAppStore(),r=useResultatsFinanciers();
 const [conseil]=useState(()=>{
  const mouvements=store.mouvementsSolde||[];
  const situation=situationOuverture({aujourdhui:r.referenceISO,
   vide:!store.soldeActuel&&![store.charges,store.entrees,store.engagements,store.besoins,mouvements].some(x=>x?.length),
   risque:!!r.analyse.dateRisqueISO||r.analyse.etat==='risque',echeances:r.plan.echeances,
   rentrees:fluxExplication(store,r).filter(f=>f.compartiment==='entrees').map(f=>f.dateISO),
   dernierMouvement:mouvements.map(m=>m.dateISO).sort().pop()});
  return {repere:CONSEILS[situation].repere,phrase:phraseSuivante(situation)};
 });
 const [pret,setPret]=useState(false);
 useEffect(()=>{const t=setTimeout(()=>setPret(true),1600);return()=>clearTimeout(t);},[]);
 return <button type="button" autoFocus data-testid="f4-conseil-ouverture" className={'f4-ouv'+(pret?' pret':'')} onClick={()=>{if(pret)onEntrer();}} onKeyDown={e=>{if(e.key==='Escape')onEntrer();}}>
  <style>{CSS}</style>
  <svg className="fond" viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true"><path d="M0 130C140 122 280 100 390 62" fill="none" stroke="#F1C777" opacity=".22"/><path d="M0 844C125 812 225 790 292 722C350 660 378 610 390 560V844Z" fill="#F1C777" opacity=".09"/><path d="M0 826C120 790 222 768 284 700C340 640 370 590 390 540" fill="none" stroke="#F6F5F1" opacity=".16"/></svg>
  <span className="vue charge"><span className="centre"><Logo largeur={150} className="pulse"/><span className="trait"><i/></span></span><span className="slogan">Dessinons le futur de vos finances</span></span>
  <span className="vue ouvre" aria-live="polite"><Logo largeur={64}/><span className="centre"><span className="rep">{conseil.repere}</span><span className="phrase">{conseil.phrase}</span></span><span className="slogan">Toucher pour entrer</span></span>
 </button>;
}
/** Une fois par ouverture de F4, et au retour après une longue absence. */
export default function OuvertureConseil(){
 const [visible,setVisible]=useState(!vuDansCettePage);
 useEffect(()=>{let parti=0;const suivre=()=>{if(document.hidden)parti=Date.now();else if(parti&&Date.now()-parti>RETOUR)setVisible(true);};
  document.addEventListener('visibilitychange',suivre);return()=>document.removeEventListener('visibilitychange',suivre);},[]);
 return visible?createPortal(<Ecran onEntrer={()=>{vuDansCettePage=true;setVisible(false);}}/>,document.body):null;
}
const CSS=`.f4-ouv{position:fixed;inset:0;z-index:5000;border:0;padding:0;margin:0;background:#03121F;color:#F6F5F1;font-family:inherit;cursor:pointer;overflow:hidden;display:block;width:100%;height:100%}
.f4-ouv span{display:block}.f4-ouv .fond{position:absolute;inset:0;width:100%;height:100%}
.f4-ouv .vue{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:calc(36px + env(safe-area-inset-top)) 28px calc(36px + env(safe-area-inset-bottom));transition:opacity .45s}
.f4-ouv .centre{margin:auto;display:flex;flex-direction:column;align-items:center;max-width:390px}
.f4-ouv .ouvre,.f4-ouv.pret .charge{opacity:0}.f4-ouv.pret .ouvre{opacity:1}
.f4-ouv .trait{width:150px;height:3px;background:#14283a;border-radius:2px;margin-top:22px;overflow:hidden}.f4-ouv .trait i{display:block;height:100%;background:#F1C777;width:0;animation:f4-av 1.5s ease-out forwards}
.f4-ouv .pulse{animation:f4-ap .9s ease-out}@keyframes f4-av{to{width:100%}}@keyframes f4-ap{from{opacity:0;transform:translateY(10px)}}
.f4-ouv .slogan{font-size:14px;color:#B9C4CF}.f4-ouv .rep{font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#F1C777}
.f4-ouv .phrase{font-size:31px;line-height:1.3;font-weight:600;margin-top:16px}
@media(prefers-reduced-motion:reduce){.f4-ouv *{animation:none!important;transition:none!important}.f4-ouv .trait i{width:100%}}`;
