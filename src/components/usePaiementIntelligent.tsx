import {nonConsommationsPourPaiement} from '../domain/suiviEcheances';
import {periodesBudgets} from '../domain/budgetsFinanciers';
import {configurationChargePourDate} from '../domain/echeances';
import {enumererEcheances} from '../domain/echeances';
import IdentiteOperation,{type IdentiteSaisie} from './IdentiteOperation';
import React,{useState} from 'react';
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
import {Action,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';
import useValidationFinanciere from './useValidationFinanciere';
type Paiement=Extract<CommandeFinanciere,{type:'payer'}>;
/** Même décision et même commande atomique depuis +, Plan et les échéances. */
export default function usePaiementIntelligent(identite?:IdentiteSaisie,compteId?:string){
 const store=useAppStore(),r=useResultatsFinanciers(),nav=useProgrammesNavigation(),{proposer,confirmation}=useValidationFinanciere(true,identite,compteId);
 const [details,setDetails]=useState(false),[limite,setLimite]=useState(5);
 const [attente,setAttente]=useState<{c:Paiement;e?:EcheanceResultat;candidats?:EcheanceResultat[];done?:()=>void}>();
 const envoyer=(c:Paiement,done?:()=>void)=>{setAttente(undefined);proposer([c],()=>done?.());};
 const decider=(c:Paiement,e:EcheanceResultat,done?:()=>void)=>{const lie=programmePourSource(store.programmes,e.source.type,e.source.id,e.source.dateISO);if(lie){nav.ouvrir(lie.id,'operation');return;}c={...c,source:e.source};if(e.budget){envoyer({...c,avancerSurplus:false,soldeOccurrence:false},done);return;}if(c.montant!==e.reste&&c.soldeOccurrence===undefined&&c.avancerSurplus===undefined)setAttente({c,e,done});else envoyer(c,done);};
 const payer=(c:Paiement,done?:()=>void)=>{
  setDetails(false);setLimite(5);
  if(c.source?.type==='charge'&&configurationChargePourDate(store,c.source.id,c.source.dateISO)?.budget){envoyer({...c,avancerSurplus:false,soldeOccurrence:false},done);return;}
  const disponibles=c.source?(store.echeancesMini||enumererEcheances(store,c.source.dateISO,c.source.dateISO)):r.plan.echeances;
  const es=disponibles.filter(e=>e.reste>0&&(!!c.source||e.dateISO>=c.dateISO||e.paye>0||e.source.type!=='charge'||store.charges.some(x=>x.id===e.source.id&&(x.echelonne||['Mensuel','Ponctuel'].includes(x.periode))))&&(c.source?e.source.id===c.source.id&&e.source.type===c.source.type&&e.source.dateISO===c.source.dateISO:e.libelle.trim().toLocaleLowerCase()===c.libelle.trim().toLocaleLowerCase())).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
  for(const e of nonConsommationsPourPaiement(store,c.source?.dateISO||c.dateISO,c.source?undefined:c.libelle)){if(c.source&&(c.source.type!==e.source.type||c.source.id!==e.source.id))continue;if(!es.some(x=>x.cle===e.cle))es.push(e);}
  if(!c.source){const lib=c.libelle.trim().toLocaleLowerCase();for(const {configuration:b,etat:e} of periodesBudgets(store,c.dateISO,c.dateISO,c.dateISO)){const nom=b.libelle.trim().toLocaleLowerCase();if(lib!==nom&&!lib.startsWith(nom+' '))continue;if(es.some(x=>x.source.type==='charge'&&x.source.id===b.id))continue;es.push({cle:'budget|'+b.id+'|'+e.debutISO,source:{type:'charge',id:b.id,dateISO:c.dateISO},dateISO:c.dateISO,dateInitialeISO:c.dateISO,libelle:b.libelle,prevu:e.plafond,paye:e.depense,reste:e.reste,economie:0,statut:e.reste>0?'a_venir':'reglee',imprevuOrigine:false,budget:{chargeId:b.id,debutISO:e.debutISO,finISO:e.finISO,reserve:false}});}}
  const postes=[...new Map(es.map(e=>[e.source.type+'|'+e.source.id,e])).keys()];
  if(!c.source&&postes.length>1){setAttente({c,candidats:postes.map(id=>es.find(e=>e.source.type+'|'+e.source.id===id)!),done});return;}
  if(es[0])decider(c,es[0],done);else envoyer(c,done);
 };
 const e=attente?.e,c=attente?.c,partiel=!!e&&!!c&&c.montant<e.reste;
 let repartition:{label:string;valeur:string}[]=[],avancePossible=false;
 if(e&&c&&!partiel&&e.source.type==='charge'){try{const apres={...store,...appliquerCommandeFinanciere(store,{...c,avancerSurplus:true})},v=apres.validations.find(v=>v.id===c.id);repartition=(v?.affectations||[]).map(a=>({label:formaterDate(a.source.dateISO),valeur:formatMontant(a.montant)}));avancePossible=repartition.length>1;}catch{}}
 return {payer,confirmation:<>{confirmation}<FicheInfo visible={!!attente} onClose={()=>setAttente(undefined)} onRetour={details?()=>setDetails(false):undefined} contenuAvant={!details&&identite?<IdentiteOperation {...identite}/>:undefined} titre={details?(partiel?'Comprendre le reste dû':'Répartition de l’avance'):attente?.candidats?'Quel poste avez-vous payé ?':partiel?'Paiement partiel ou exception ?':'Dépassement ou avance ?'} valeur={c?formatMontant(c.montant):''} unite="" explication={details?'':attente?.candidats?'Ces postes portent le même nom. Une fois le poste choisi, les dates sont affectées automatiquement.':partiel?'Il reste '+formatMontant((e?.reste||0)-(c?.montant||0))+' dus, sauf si cette dépense est définitivement réduite.':'Choisissez la nature du paiement. F4 répartit l’avance dans l’ordre des échéances, sans affectation manuelle.'} contenuApres={<View style={{gap:12}}>
 {details?partiel?<Text style={u.texte}>Le reste apparaît dans vos engagements et dans la projection depuis son échéance d’origine, une seule fois.</Text>:<>{repartition.slice(limite-5,limite).map((a,i)=><Text key={i} style={u.texte}>{a.label} · {a.valeur}</Text>)}<>{limite>5?<LienFiche label="Échéances précédentes" onPress={()=>setLimite(n=>n-5)}/>:null}</>{repartition.length>limite?<LienFiche label="Voir les échéances suivantes" onPress={()=>setLimite(n=>n+5)}/>:null}</>:attente?.candidats?attente.candidats.map((x,i)=><Action key={x.cle} secondaire label={x.libelle+' · '+x.source.type+' · '+formaterDate(x.dateISO)+' · '+formatMontant(x.reste)} onPress={()=>decider(attente.c,x,attente.done)}/>):c&&e?partiel?<><Action label="Enregistrer le paiement partiel" onPress={()=>envoyer({...c,soldeOccurrence:false},attente?.done)}/><LienFiche label="Comprendre le reste dû" onPress={()=>setDetails(!details)}/><Action secondaire label="Le reste n’est plus dû : confirmer l’économie" onPress={()=>envoyer({...c,soldeOccurrence:true},attente?.done)}/></>:<><Action label="Dépassement réel" onPress={()=>envoyer({...c,avancerSurplus:false},attente?.done)}/>{avancePossible?<><Action secondaire label="Avance sur les prochaines échéances" onPress={()=>envoyer({...c,avancerSurplus:true},attente?.done)}/><LienFiche label="Voir la répartition de l’avance" onPress={()=>setDetails(!details)}/></>:<Text style={u.meta}>Aucune suite d’échéances ne permet une avance de ce montant.</Text>}</>:null}
 </View>}/></>};
}
