import ModaleCorrection,{ActionCorrection,OptionCorrection,mc} from './ModaleCorrection';
import IdentiteOperation,{type IdentiteSaisie} from './IdentiteOperation';
import type {CommandeProgramme} from '../programmes/types';
import {appliquerCommandeProgramme} from '../programmes/commands';
import {creerVueF4} from '../programmes/vueF4';
import StudioAjustement from './StudioAjustement';
import {resoudreHorizon} from '../domain/horizon';
import React,{useState} from 'react';
import {View,Text} from 'react-native';
import Modal from '../jyo/FinancialModal';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {appliquerCommandeFinanciere} from '../domain/operations';
import {alertesDepassementBudgets} from '../domain/budgetsFinanciers';
import {calculerResultats,impactSignificatif} from '../domain/resultats';
import type {CommandeFinanciere} from '../domain/resultatsTypes';
import {finHorizon} from '../hooks/useResultatsFinanciers';
import {formatMontant} from '../utils/finance';
import {Action,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';

/** La simulation reste en mémoire. La confirmation écrit toutes les échéances en un seul set. */
export default function useValidationFinanciere(afficherErreur=true,identite?:IdentiteSaisie,compteId?:string){
 const api=useRacineF4(),store=useAppStore();
 const [details,setDetails]=useState(false),[ajuster,setAjuster]=useState(false);
 const [attente,setAttente]=useState<{commandes:CommandeFinanciere[];programme?:CommandeProgramme;done?:()=>void;avant:number;apres:number;conclusion:string;dateRisque?:string|null;manqueAvant:number;manqueApres:number;compteAlerte?:{nom:string;solde:number};budgets?:ReturnType<typeof alertesDepassementBudgets>}>(),[erreur,setErreur]=useState('');
 const executer=(commandes:CommandeFinanciere[],done?:()=>void)=>{try{api.getState().executerFinanciers(commandes);setAttente(undefined);setErreur('');done?.();}catch(e){setErreur((e as Error).message);}};
 const proposer=(commandes:CommandeFinanciere[],done?:()=>void,dejaConfirme=false)=>{
  if(compteId)commandes=commandes.map(c=>({...c,compteId:c.compteId||compteId}));
  try{
   if(store.contexteRevision&&commandes.some(c=>!['planifier','prevoir_depense','requalifier_historique','observer'].includes(c.type)))throw Error('Cette fenêtre prépare des prévisions. Les opérations réelles s’enregistrent depuis + ou le Plan.');
   setDetails(false);const fin=resoudreHorizon(store.horizonResultats,undefined,store.contexteMini?.finISO);
   const avant=calculerResultats(store,fin),copie=commandes.reduce((s,c)=>({...s,...appliquerCommandeFinanciere(s,c)}),store),apres=calculerResultats(copie,fin);
   const significative=impactSignificatif(avant,apres);
   const negatif=copie.comptabilite?.comptes.find(c=>c.nature==='gestion'&&c.inclus&&c.solde<0&&c.solde<(store.comptabilite?.comptes.find(a=>a.id===c.id)?.solde||0)),compteAlerte=negatif?{nom:negatif.nom,solde:negatif.solde}:undefined;
   const budgets=alertesDepassementBudgets(store,copie);
   if((significative||compteAlerte||budgets.length)&&!dejaConfirme)setAttente({commandes,done,compteAlerte,budgets,avant:avant.analyse.soldeMinimum,apres:apres.analyse.soldeMinimum,conclusion:apres.analyse.conclusion,dateRisque:apres.analyse.dateRisqueISO,manqueAvant:avant.analyse.manque,manqueApres:apres.analyse.manque});else executer(commandes,done);
  }catch(e){setErreur((e as Error).message);}
 };
 const executerProgramme=(commande:CommandeProgramme,done?:()=>void)=>{try{api.getState().executerProgramme(commande);setAttente(undefined);setErreur('');done?.();}catch(e){setErreur((e as Error).message);}};
 const proposerProgramme=(commande:CommandeProgramme,done?:()=>void)=>{try{
  if(store.contexteRevision&&['operation','corriger_operation','annuler_operation','confirmer_mouvement'].includes(commande.type))throw Error('Cette fenêtre prépare des prévisions. Enregistrez les opérations réelles depuis le projet.');
  setDetails(false);const root=api.getState(),p=root.programmes.items.find(p=>p.id===commande.programmeId);if(!p)throw Error('Projet introuvable.');
  const vue=creerVueF4(root,p,()=>{},()=>{}),fin=resoudreHorizon(vue.horizonResultats,undefined,p.finISO),avant=calculerResultats(vue,fin),copie={...root,...appliquerCommandeProgramme(root,commande)},apres=calculerResultats(creerVueF4(copie,copie.programmes.items.find(x=>x.id===p.id)!,()=>{},()=>{}),fin);
  const negatif=copie.comptabilite?.comptes.find(c=>c.nature==='gestion'&&c.inclus&&c.solde<0&&c.solde<(root.comptabilite?.comptes.find(a=>a.id===c.id)?.solde||0)),compteAlerte=negatif?{nom:negatif.nom,solde:negatif.solde}:undefined;
  if(impactSignificatif(avant,apres)||compteAlerte)setAttente({commandes:[],programme:commande,done,compteAlerte,avant:avant.analyse.soldeMinimum,apres:apres.analyse.soldeMinimum,conclusion:apres.analyse.conclusion,dateRisque:apres.analyse.dateRisqueISO,manqueAvant:avant.analyse.manque,manqueApres:apres.analyse.manque});else executerProgramme(commande,done);
 }catch(e){setErreur((e as Error).message);}};
 const confirmation=<><ModaleCorrection compact visible={!!attente} titre="Vérifier l’impact" sousTitre="Avant d’enregistrer cette opération" icone="info" etape="confirmation-impact" onClose={()=>setAttente(undefined)} pied={<ActionCorrection label="Continuer" icone="valider" onPress={()=>attente&&(attente.programme?executerProgramme(attente.programme,attente.done):executer(attente.commandes,attente.done))}/>}>
  <View style={mc.carte}>
   {identite?<IdentiteOperation {...identite}/>:null}
   {attente?.budgets?.length?<><Text style={u.section}>{attente.budgets[0].libelle} · budget dépassé</Text><Text style={u.texte}>Dépassement après cette dépense : {formatMontant(attente.budgets[0].depassement)}</Text><Text style={u.meta}>L’enveloppe est de {formatMontant(attente.budgets[0].plafond)} pour toute la période.</Text></>:null}
   {attente?.compteAlerte?<><Text style={u.section}>{attente.compteAlerte.nom} à approvisionner</Text><Text style={u.texte}>Solde du compte après : {formatMontant(attente.compteAlerte.solde)}</Text><Text style={u.meta}>Un transfert entre vos comptes peut suffire. La situation globale est calculée séparément.</Text></>:null}
   {attente?.dateRisque?<><Text style={u.section}>Risque le {attente.dateRisque}</Text><Text style={u.texte}>Il manquerait {formatMontant(attente.manqueApres)}</Text></>:!attente?.budgets?.length&&!attente?.compteAlerte?<Text style={u.texte}>{attente?.conclusion||'La projection a été actualisée.'}</Text>:null}
   <LienFiche label="Comprendre l’impact de cette opération" onPress={()=>setDetails(!details)}/>
   {details?<><Text style={u.texte}>Manque avant : {formatMontant(attente?.manqueAvant||0)}</Text><Text style={u.meta}>Solde minimum après : {formatMontant(attente?.apres||0)}. Rien n’est enregistré avant votre confirmation.</Text>{attente?.budgets?.slice(1).map(b=><Text key={b.chargeId} style={u.meta}>{b.libelle} : dépassement de {formatMontant(b.depassement)}</Text>)}</>:null}
   {attente?.dateRisque||attente?.budgets?.length?<Action secondaire label="Ajuster" onPress={()=>{setAttente(undefined);setAjuster(true);}}/>:null}
  </View>
 </ModaleCorrection>{ajuster?<StudioAjustement visible onClose={()=>setAjuster(false)}/>:null}{afficherErreur&&erreur?<Message erreur texte={erreur}/>:null}</>;
 return {proposer,proposerProgramme,confirmation,erreur,enAttente:!!attente||ajuster};
}
