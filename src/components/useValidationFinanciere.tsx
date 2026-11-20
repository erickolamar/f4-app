import {resoudreHorizon} from '../domain/horizon';
import React,{useState} from 'react';
import {View,Text} from 'react-native';
import Modal from '../jyo/FinancialModal';
import {useAppStore} from '../store/useAppStore';
import {appliquerCommandeFinanciere} from '../domain/operations';
import {calculerResultats,impactSignificatif} from '../domain/resultats';
import type {CommandeFinanciere} from '../domain/resultatsTypes';
import {finHorizon} from '../hooks/useResultatsFinanciers';
import {formatMontant} from '../utils/finance';
import {Action,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';

/** La simulation reste en mémoire. La confirmation écrit toutes les échéances en un seul set. */
export default function useValidationFinanciere(){
 const store=useAppStore();
 const [details,setDetails]=useState(false);
 const [attente,setAttente]=useState<{commandes:CommandeFinanciere[];done?:()=>void;avant:number;apres:number;conclusion:string;dateRisque?:string|null;manqueAvant:number;manqueApres:number}>(),[erreur,setErreur]=useState('');
 const executer=(commandes:CommandeFinanciere[],done?:()=>void)=>{try{useAppStore.getState().executerFinanciers(commandes);setAttente(undefined);setErreur('');done?.();}catch(e){setErreur((e as Error).message);}};
 const proposer=(commandes:CommandeFinanciere[],done?:()=>void,dejaConfirme=false)=>{
  try{
   setDetails(false);const fin=resoudreHorizon(store.horizonResultats,undefined,store.contexteMini?.finISO);
   const avant=calculerResultats(store,fin),copie=commandes.reduce((s,c)=>({...s,...appliquerCommandeFinanciere(s,c)}),store),apres=calculerResultats(copie,fin);
   const significative=impactSignificatif(avant,apres);
   if(significative&&!dejaConfirme)setAttente({commandes,done,avant:avant.analyse.soldeMinimum,apres:apres.analyse.soldeMinimum,conclusion:apres.analyse.conclusion,dateRisque:apres.analyse.dateRisqueISO,manqueAvant:avant.analyse.manque,manqueApres:apres.analyse.manque});else executer(commandes,done);
  }catch(e){setErreur((e as Error).message);}
 };
 const confirmation=<><Modal visible={!!attente} transparent animationType="slide" onRequestClose={()=>setAttente(undefined)}><View style={u.contenu}><Text style={u.section}>Risque le {attente?.dateRisque}</Text><Text style={u.texte}>{attente?.conclusion}</Text><Text style={u.texte}>Il manquerait {formatMontant(attente?.manqueApres||0)}</Text><LienFiche label="Comprendre l’impact de cette opération" onPress={()=>setDetails(!details)}/>{details?<><Text style={u.texte}>Manque avant : {formatMontant(attente?.manqueAvant||0)}</Text><Text style={u.meta}>Projection du plan, sans nouvelle hypothèse d’imprévu. Rien n’est enregistré avant votre confirmation.</Text></>:null}<Action label="Valider l’opération" onPress={()=>attente&&executer(attente.commandes,attente.done)}/><Action secondaire label="Revenir pour ajuster" onPress={()=>setAttente(undefined)}/></View></Modal>{erreur?<Message erreur texte={erreur}/>:null}</>;
 return {proposer,confirmation};
}
