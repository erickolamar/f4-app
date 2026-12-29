import React,{useContext,useEffect,useRef,useState} from 'react';
import {Modal,View} from 'react-native';
import {createPortal} from 'react-dom';
import {NiveauModal} from '../../jyo/FinancialModal.web';
import {useAppStore} from '../../store/useAppStore';
import {jourISO} from '../../programmes/finance';
import {vuePour,type Cible} from '../../domain/fenetresVue';
import {monterFenetre,type CommandeSansId} from './dom';
import ComptesFenetre from '../ComptesFenetre';
import RubriqueRythmes from '../depenses/RubriqueRythmes';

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
 return createPortal(<NiveauModal.Provider value={niveau+2}>
  <div ref={hote} data-f4-fenetre="" style={{position:'fixed',inset:0,zIndex:2010+niveau*20,display:ajout?'none':'block'}}/>
  {ajout==='epargne'?<ComptesFenetre ajout onClose={()=>setAjout(undefined)}/>:null}
  {ajout==='tontine'?<Modal visible animationType="slide" onRequestClose={()=>setAjout(undefined)}><View style={{flex:1,backgroundColor:'#06192b'}}><RubriqueRythmes type="investissement" onRetour={()=>setAjout(undefined)} onAncienne={()=>{}}/></View></Modal>:null}
 </NiveauModal.Provider>,document.body);
}
