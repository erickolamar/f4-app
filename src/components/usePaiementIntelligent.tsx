import BnkPulse,{usePulseActif,type MessagePulse} from './BnkPulse';
import {candidatsPaiement,empreintePaiement,appliquerChoixPulse,type ChoixPaiementPulse,type NaturePaiementPulse} from '../domain/pulsePaiement';
import {nonConsommationsPourPaiement} from '../domain/suiviEcheances';
import {periodesBudgets} from '../domain/budgetsFinanciers';
import {configurationChargePourDate} from '../domain/echeances';
import {enumererEcheances} from '../domain/echeances';
import IdentiteOperation,{type IdentiteSaisie} from './IdentiteOperation';
import React,{useEffect,useState} from 'react';
import {View,Text} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import type {CommandeFinanciere} from '../domain/resultatsTypes';
import type {EcheanceResultat} from '../domain/echeances';
import {appliquerCommandeFinanciere} from '../domain/operations';
import {programmePourSource} from '../programmes/finance';
import {useProgrammesNavigation} from '../programmes/navigation';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Action,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';
import useValidationFinanciere from './useValidationFinanciere';
type Paiement=Extract<CommandeFinanciere,{type:'payer'}>;
/** Même décision et même commande atomique depuis +, Plan et les échéances. */
export default function usePaiementIntelligent(identite?:IdentiteSaisie,compteId?:string,options:{pulse?:boolean}={}){
 const pulseActif=usePulseActif(!!options.pulse),[choixPulse,setChoixPulse]=useState<ChoixPaiementPulse>();
 const store=useAppStore(),r=useResultatsFinanciers(),nav=useProgrammesNavigation(),validation=useValidationFinanciere(true,identite,compteId,{pulse:!!options.pulse}),{proposer,confirmation}=validation;
 const [details,setDetails]=useState(false),[limite,setLimite]=useState(5),[tentative,setTentative]=useState(0);
 const [erreurPulse,setErreurPulse]=useState('');
 const [attente,setAttente]=useState<{c:Paiement;e?:EcheanceResultat;candidats?:EcheanceResultat[];done?:()=>void}>();
 useEffect(()=>{
  if(!pulseActif||!attente?.e)return;
  const es=candidatsPaiement(store,{...attente.c,source:attente.e.source},r.plan.echeances),actuelle=es[0];
  if(!actuelle){setAttente(undefined);setErreurPulse('Cette échéance a changé. Reprenez le paiement depuis les informations actualisées.');}
  else if(actuelle.reste!==attente.e.reste||actuelle.paye!==attente.e.paye){setAttente({...attente,e:actuelle,c:{...attente.c,soldeOccurrence:undefined,avancerSurplus:undefined}});}
 },[store,attente,pulseActif]);
 const envoyer=(c:Paiement,done?:()=>void)=>{setAttente(undefined);proposer([c],()=>done?.());};
 const decider=(c:Paiement,e:EcheanceResultat,done?:()=>void)=>{const lie=programmePourSource(store.programmes,e.source.type,e.source.id,e.source.dateISO);if(lie){nav.ouvrir(lie.id,'operation');return;}c={...c,source:e.source};if(e.budget){envoyer({...c,avancerSurplus:false,soldeOccurrence:false},done);return;}if(c.montant!==e.reste&&c.soldeOccurrence===undefined&&c.avancerSurplus===undefined)setAttente({c,e,done});else envoyer(c,done);};
 const preparer=(c:Paiement)=>{
  const es=candidatsPaiement(store,c,r.plan.echeances),empreinte=empreintePaiement(c,es,store.contexteMini?.id,compteId);
  const choisi=appliquerChoixPulse(c,es,choixPulse,store.contexteMini?.id,compteId);
  if(!pulseActif)return choisi;
  const postes=[...new Set(es.map(e=>e.source.type+'|'+e.source.id))];
  return !choisi.source&&postes.length===1&&!(choixPulse?.empreinte===empreinte&&choixPulse.distinct)?{...choisi,source:es[0].source}:choisi;
 };
 const payer=(c:Paiement,done?:()=>void)=>{
  setErreurPulse('');setTentative(n=>n+1);c=preparer(c);
  setDetails(false);setLimite(5);
  if(c.source?.type==='charge'&&configurationChargePourDate(store,c.source.id,c.source.dateISO)?.budget){envoyer({...c,avancerSurplus:false,soldeOccurrence:false},done);return;}
  const es=candidatsPaiement(store,c,r.plan.echeances);
  const postes=[...new Map(es.map(e=>[e.source.type+'|'+e.source.id,e])).keys()];
  if(!c.source&&postes.length>1){setAttente({c,candidats:postes.map(id=>es.find(e=>e.source.type+'|'+e.source.id===id)!),done});return;}
  if(es[0])decider(c,es[0],done);else envoyer(c,done);
 };
 const e=attente?.e,c=attente?.c,partiel=!!e&&!!c&&c.montant<e.reste;
 let repartition:{label:string;valeur:string}[]=[],avancePossible=false;
 if(e&&c&&!partiel&&e.source.type==='charge'){try{const apres={...store,...appliquerCommandeFinanciere(store,{...c,avancerSurplus:true})},v=apres.validations.find(v=>v.id===c.id);repartition=(v?.affectations||[]).map(a=>({label:formaterDate(a.source.dateISO),valeur:formatMontant(a.montant)}));avancePossible=repartition.length>1;}catch{}}
 const classique=<FicheInfo visible={!!attente} onClose={()=>setAttente(undefined)} onRetour={details?()=>setDetails(false):undefined} contenuAvant={!details&&identite?<IdentiteOperation {...identite}/>:undefined} titre={details?(partiel?'Comprendre le reste dû':'Répartition de l’avance'):attente?.candidats?'Quel poste avez-vous payé ?':partiel?'Paiement partiel ou exception ?':'Dépassement ou avance ?'} valeur={c?formatMontant(c.montant):''} unite="" explication={details?'':attente?.candidats?'Ces postes portent le même nom. Une fois le poste choisi, les dates sont affectées automatiquement.':partiel?'Il reste '+formatMontant((e?.reste||0)-(c?.montant||0))+' dus, sauf si cette dépense est définitivement réduite.':'Choisissez la nature du paiement. F4 répartit l’avance dans l’ordre des échéances, sans affectation manuelle.'} contenuApres={<View style={{gap:12}}>
 {details?partiel?<Text style={u.texte}>Le reste apparaît dans vos engagements et dans la projection depuis son échéance d’origine, une seule fois.</Text>:<>{repartition.slice(limite-5,limite).map((a,i)=><Text key={i} style={u.texte}>{a.label} · {a.valeur}</Text>)}<>{limite>5?<LienFiche label="Échéances précédentes" onPress={()=>setLimite(n=>n-5)}/>:null}</>{repartition.length>limite?<LienFiche label="Voir les échéances suivantes" onPress={()=>setLimite(n=>n+5)}/>:null}</>:attente?.candidats?attente.candidats.map((x,i)=><Action key={x.cle} secondaire label={x.libelle+' · '+x.source.type+' · '+formaterDate(x.dateISO)+' · '+formatMontant(x.reste)} onPress={()=>decider(attente.c,x,attente.done)}/>):c&&e?partiel?<><Action label="Enregistrer le paiement partiel" onPress={()=>envoyer({...c,soldeOccurrence:false},attente?.done)}/><LienFiche label="Comprendre le reste dû" onPress={()=>setDetails(!details)}/><Action secondaire label="Le reste n’est plus dû : confirmer l’économie" onPress={()=>envoyer({...c,soldeOccurrence:true},attente?.done)}/></>:<><Action label="Dépassement réel" onPress={()=>envoyer({...c,avancerSurplus:false},attente?.done)}/>{avancePossible?<><Action secondaire label="Avance sur les prochaines échéances" onPress={()=>envoyer({...c,avancerSurplus:true},attente?.done)}/><LienFiche label="Voir la répartition de l’avance" onPress={()=>setDetails(!details)}/></>:<Text style={u.meta}>Aucune suite d’échéances ne permet une avance de ce montant.</Text>}</>:null}
 </View>}/>;
 const choisirNature=(c:Paiement,es:EcheanceResultat[],nature:NaturePaiementPulse,source?:EcheanceResultat['source'])=>setChoixPulse({empreinte:empreintePaiement(c,es,store.contexteMini?.id,compteId),source,nature});
 /** Les choix d'aperçu modifient seulement le brouillon. Entrée/Terminer reste
  * l'intention d'enregistrer ; aucune écriture n'a lieu pendant la frappe. */
 const apercu=(original:Paiement):MessagePulse=>{
  const es=candidatsPaiement(store,original,r.plan.echeances),c=preparer(original),e=es.find(e=>!c.source||e.source.id===c.source.id&&e.source.type===c.source.type&&e.source.dateISO===c.source.dateISO);
  const postes=[...new Map(es.map(e=>[e.source.type+'|'+e.source.id,e])).values()];
  const id=empreintePaiement(original,es,store.contexteMini?.id,compteId);
  if(!c.source&&postes.length>1)return {id,titre:'Poste à préciser',resume:formatMontant(c.montant)+' · '+c.libelle,details:['Un seul rattachement sera utilisé. Aucun paiement n’est encore enregistré.'],choix:postes.map(e=>({id:e.cle,label:e.libelle,detail:e.source.type+' · '+formaterDate(e.dateISO),onPress:()=>setChoixPulse({empreinte:id,source:e.source})}))};
  if(!e)return {id,titre:'Saisie comprise',horsPlan:true,resume:c.libelle+' · '+formatMontant(c.montant),details:['Dépense distincte sans échéance correspondante. Le solde et les indicateurs seront vérifiés avant l’enregistrement.']};
  const base={id,titre:'Paiement prévu',echeanceISO:e.dateISO,resume:e.libelle+' · '+formatMontant(c.montant),details:['Échéance du '+formaterDate(e.dateISO)+'. Aucun enregistrement avant votre validation.']};
  if(e.budget){const budget=periodesBudgets(store,c.dateISO,c.dateISO,c.dateISO).find(b=>b.configuration.id===e.source.id);return {...base,echeanceISO:undefined,resume:e.libelle+' · enveloppe restante '+formatMontant(budget?.etat.reste??e.reste),details:[...base.details,'Imputation au budget ; aucune économie anticipée n’est confirmée.']};}
  if(c.montant===e.reste)return base;
  const partiel=c.montant<e.reste;
  let allocation:string[]=[],avance=false;
  if(!partiel&&e.source.type==='charge')try{const apres={...store,...appliquerCommandeFinanciere(store,{...c,source:e.source,avancerSurplus:true})},v=apres.validations.find(v=>v.id===c.id);allocation=(v?.affectations||[]).map(a=>formaterDate(a.source.dateISO)+' · '+formatMontant(a.montant));avance=allocation.length>1;}catch{}
  const choix=partiel?[
   {id:'partiel',label:'Paiement partiel',detail:formatMontant(e.reste-c.montant)+' restent dus',selectionne:c.soldeOccurrence===false,onPress:()=>choisirNature(original,es,'partiel',e.source)},
   {id:'exception',label:'Exception définitive',detail:formatMontant(e.reste-c.montant)+' d’économie confirmée',selectionne:c.soldeOccurrence===true,onPress:()=>choisirNature(original,es,'exception',e.source)}
  ]:[{id:'depassement',label:'Dépassement réel',detail:formatMontant(c.montant-e.reste)+' de plus que prévu',selectionne:c.avancerSurplus===false,onPress:()=>choisirNature(original,es,'depassement',e.source)},...(avance?[{id:'avance',label:'Avance sur les prochaines échéances',detail:'Réglé jusqu’au '+allocation[allocation.length-1].split(' · ')[0].replace(new RegExp(' '+c.dateISO.slice(0,4)+'$'),''),selectionne:c.avancerSurplus===true,onPress:()=>choisirNature(original,es,'avance',e.source)}]:[])];
  return {...base,titre:partiel?'Partiel ou exception ?':'Dépassement ou avance ?',choix,details:partiel?[...base.details,'Partiel : le reste demeure dû. Exception définitive : vous confirmez qu’il ne sera plus dû.']:['Avance : affectation chronologique aux prochaines échéances.',...allocation]};
 };
 const questionPulse:MessagePulse|undefined=attente&&c?{
  id:c.id+'|'+(attente.candidats?'poste':partiel?'partiel':'surplus'),titre:attente.candidats?'Quel poste ?':partiel?'Partiel ou exception ?':'Dépassement ou avance ?',resume:(e?.libelle||c.libelle)+' · '+formatMontant(c.montant),
  details:partiel?['Paiement partiel : '+formatMontant((e?.reste||0)-c.montant)+' restent dus.','Exception définitive : vous confirmez que le reste n’est plus dû ; il devient une économie.']:repartition.map(a=>a.label+' · '+a.valeur),onAnnuler:()=>setAttente(undefined),
  choix:attente.candidats?attente.candidats.map(x=>({id:x.cle,label:x.libelle,detail:x.source.type+' · '+formaterDate(x.dateISO),onPress:()=>decider(c,x,attente.done)})):partiel?[
   {id:'partiel',label:'Enregistrer le paiement partiel',detail:formatMontant((e?.reste||0)-c.montant)+' restent dus',onPress:()=>envoyer({...c,soldeOccurrence:false},attente.done)},
   {id:'exception',label:'Confirmer l’exception et enregistrer',detail:formatMontant((e?.reste||0)-c.montant)+' ne seront plus dus',onPress:()=>envoyer({...c,soldeOccurrence:true},attente.done)}
  ]:[{id:'depassement',label:'Enregistrer le dépassement réel',onPress:()=>envoyer({...c,avancerSurplus:false},attente.done)},...(avancePossible?[{id:'avance',label:'Enregistrer l’avance répartie',detail:repartition.length+' échéances concernées',onPress:()=>envoyer({...c,avancerSurplus:true},attente.done)}]:[])],
 }:undefined;
 return {payer,preparer,apercu,bilanVisible:validation.bilanVisible,enAttente:!!attente||validation.enAttente,annuler:()=>{setAttente(undefined);setErreurPulse('');validation.annuler();},confirmation:<>{erreurPulse?<Message erreur texte={erreurPulse}/>:null}{confirmation}{pulseActif&&questionPulse?<BnkPulse prioritaire session={c!.id+'|decision|'+tentative} message={questionPulse}/>:classique}</>};
}
