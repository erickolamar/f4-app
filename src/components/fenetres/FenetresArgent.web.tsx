import React,{useContext,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {NiveauModal} from '../../jyo/FinancialModal.web';
import {useAppStore} from '../../store/useAppStore';
import {jourISO} from '../../programmes/finance';
import {vuePour,type Cible} from '../../domain/fenetresVue';
import {monterFenetre,type CommandeSansId} from './dom';
import ComptesFenetre from '../ComptesFenetre';
import PulseAlerte from '../PulseAlerte';
import {monArgent} from '../../domain/monArgent';
import {montantLisible as lisible} from '../../domain/montants';
import FeuilleSuivi from '../FeuilleSuivi';
import CreationTontine from './CreationTontine';

const uid=()=>'fen-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const message=(x:unknown)=>x instanceof Error?x.message:'Action impossible.';

export default function FenetresArgent({cible:depart,onClose}:{cible:Cible;onClose:()=>void}){
 const niveau=useContext(NiveauModal),store=useAppStore(),[cible,setCible]=useState<Cible>(depart),[ajout,setAjout]=useState<'epargne'|'tontine'>();
 const hote=useRef<HTMLDivElement>(null),fen=useRef<ReturnType<typeof monterFenetre>|null>(null),actions=useRef({onClose,groupe:depart.type==='groupe'});
 actions.current={onClose,groupe:depart.type==='groupe'};
 const vue=vuePour(store,cible);
 useEffect(()=>{
  const f=monterFenetre(hote.current!,{
   aujourdhui:jourISO(),
   executer:(c:CommandeSansId)=>{try{useAppStore.getState().executerFenetre({...c,id:uid()} as never);}catch(x){return message(x);}},
   renommerEpargne:(id,nom)=>{try{const s=useAppStore.getState();if(!s.comptabilite)return 'Ajoutez d’abord un compte pour pouvoir le renommer.';s.executerCompte({type:'renommer',id:uid(),compteId:id,nom});}catch(x){return message(x);}},
   ouvrir:c=>setCible(c),get retourGroupe(){return actions.current.groupe?()=>setCible({type:'groupe'}):undefined;},
   fermer:()=>actions.current.onClose(),ajouter:setAjout,
  });
  fen.current=f;return()=>{f.demonter();fen.current=null;};
 },[]);
 useEffect(()=>{if(vue)fen.current?.maj(vue);});
 useEffect(()=>{if(!vue)actions.current.onClose();},[!vue]);
 // Le versement arrivé à sa date dépasse-t-il le disponible ?
 const du=vue?.type==='tontine'?vue.etat.aConfirmer.length*vue.montant:0,disponible=du?monArgent(store).disponible:0;
 return createPortal(<NiveauModal.Provider value={niveau+2}>
  <div ref={hote} data-f4-fenetre="" style={{position:'fixed',inset:0,zIndex:2010+niveau*20,display:ajout?'none':'block'}}/>
  {vue?.type==='tontine'&&!ajout?<div data-bnk-pulse-hote="" style={{position:'fixed',left:0,right:0,bottom:0,zIndex:2015+niveau*20}}>
   <PulseAlerte session={'tontine|'+vue.id} titre="Avec le courant, il vous manquera" manque={Math.max(0,du-disponible)} precision={'Disponible '+lisible(disponible)+' · à verser '+lisible(du)} calme={{titre:'Tontine',precision:'Aucune difficulté avec le versement.'}}/>
  </div>:null}
  {ajout==='epargne'?<ComptesFenetre ajout onClose={()=>setAjout(undefined)}/>:null}
  {/* Une seule façon de créer une cotisation : la phrase, la même que dans Mon argent. */}
  {ajout==='tontine'?<FeuilleSuivi titre="Une cotisation" testID="f4-ajout-cotisation" onClose={()=>setAjout(undefined)}><CreationTontine onAConfirmer={()=>actions.current.onClose()} onCreee={id=>{setAjout(undefined);setCible({type:'tontine',id});}}/></FeuilleSuivi>:null}
 </NiveauModal.Provider>,document.body);
}
