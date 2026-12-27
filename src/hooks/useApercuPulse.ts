import {soldeLibre} from '../domain/coffre';
import {useEffect,useState} from 'react';
import {useAppStore} from '../store/useAppStore';
import {calculerResultats,impactSignificatif} from '../domain/resultats';
import {appliquerCommandeFinanciere} from '../domain/operations';
import {alertesDepassementBudgets} from '../domain/budgetsFinanciers';
import {resoudreHorizon} from '../domain/horizon';
import type {CommandeFinanciere} from '../domain/resultatsTypes';
import {formatMontant} from '../utils/finance';

/** Aperçu différé, en mémoire seulement. La validation finale refait ses contrôles.
 * Une alerte existante et inchangée n'est pas répétée pour un paiement conforme. */
export default function useApercuPulse(commande?:CommandeFinanciere){
 const store=useAppStore(),cle=JSON.stringify(commande),[apercu,setApercu]=useState<{cle:string;resume:string;details:string[];alerte:boolean}>();
 useEffect(()=>{
  if(!commande){setApercu(undefined);return;}
  const timer=setTimeout(()=>{try{
   const fin=resoudreHorizon(store.horizonResultats,undefined,store.contexteMini?.finISO),avant=calculerResultats(store,fin),copie={...store,...appliquerCommandeFinanciere(store,commande)},apres=calculerResultats(copie,fin),budgets=alertesDepassementBudgets(store,copie);
   const negatif=copie.comptabilite?.comptes.find(c=>c.nature==='gestion'&&c.inclus&&soldeLibre(copie.comptabilite,c)<0&&c.solde<(store.comptabilite?.comptes.find(a=>a.id===c.id)?.solde||0));
   const alerte=impactSignificatif(avant,apres)||!!negatif||!!budgets.length;
   setApercu({cle,alerte,resume:budgets.length?'Budget dépassé de '+formatMontant(budgets[0].depassement):negatif?negatif.nom+' : '+formatMontant(soldeLibre(copie.comptabilite,negatif)):alerte?'Manque prévu : '+formatMontant(avant.analyse.manque)+' → '+formatMontant(apres.analyse.manque):'Solde après : '+formatMontant(copie.soldeActuel),details:['Solde après : '+formatMontant(copie.soldeActuel),...(alerte?['Manque avant : '+formatMontant(avant.analyse.manque)+' ; après : '+formatMontant(apres.analyse.manque)+'.']:[]),'Simulation de saisie : rien n’est encore enregistré.']});
  }catch{setApercu(undefined);}},240);
  return()=>clearTimeout(timer);
 },[cle,store]);
 return apercu?.cle===cle?apercu:undefined;
}
