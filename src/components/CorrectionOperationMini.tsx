import FichePaiement from './FichePaiement';
import {F4StoreContext} from '../store/useAppStore';
import {vueAjustement} from '../domain/ajustements';
import React,{useState} from 'react';
import {View,Text} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import {LienFiche} from './NavigationFiche';
import useValidationFinanciere from './useValidationFinanciere';
import FicheInfo from './FicheInfo';
export default function CorrectionOperationMini({id,programmeId,onClose}:{id:string;programmeId:string;onClose:()=>void}){
 const store=useAppStore(),root=useAppStore.getState(),o=root.programmes.operations.find(o=>o.id===id&&o.programmeId===programmeId);
 const [edition,setEdition]=useState(false),[val,setVal]=useState(String(o?.montant||0)),[date,setDate]=useState(o?.dateISO||''),[libelle,setLibelle]=useState(o?.libelle||''),[motif,setMotif]=useState(''),[plus,setPlus]=useState(false),[ligne,setLigne]=useState(o?.ligneId||''),[occurrence,setOccurrence]=useState(o?.occurrenceISO||o?.dateISO||'');
 const v=useValidationFinanciere(false),active=o&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id);
 const sourceReprise=root.programmes.items.find(p=>p.id===programmeId)?.operationSourceCouranteId;
 if(o?.origineReprise&&sourceReprise)return <F4StoreContext.Provider value={vueAjustement(root,'personnel')}><FichePaiement id={sourceReprise} onClose={onClose}/></F4StoreContext.Provider>;
 return <><FicheInfo visible={!v.enAttente} onClose={onClose} onRetour={edition?()=>setEdition(false):undefined} titre={edition?'Modifier l’opération du projet':o?.libelle||'Opération du projet'} valeur={formatMontant(o?.montant||0)} unite="" explication={o?'Réalisée le '+formaterDate(o.dateISO):''} contenuApres={<View style={{gap:12}}>
 {v.erreur?<Message erreur texte={v.erreur}/>:null}
 {active?edition?<>
  <Champ label="Montant corrigé du projet (FCFA)" value={val} onChange={setVal} clavier="decimal-pad"/>
  <DateProgramme label="Date corrigée du projet" value={date} onChange={setDate} raccourcis="reel"/>
  <Champ label="Libellé corrigé du projet" value={libelle} onChange={setLibelle}/><Champ label="Raison de correction du projet" value={motif} onChange={setMotif}/>
  <LienFiche label="Modifier le rapprochement du projet" onPress={()=>setPlus(!plus)}/>{plus?<><Choix label="Sans poste prévu du projet" actif={!ligne} onPress={()=>setLigne('')}/>{root.programmes.lignes.filter(l=>l.programmeId===programmeId&&l.nature===o.nature&&!l.annulee).map(l=><Choix key={l.id} label={l.libelle} actif={ligne===l.id} onPress={()=>{setLigne(l.id);setOccurrence(l.dateISO||date);}}/>)}{ligne?<DateProgramme label="Échéance rattachée du projet" value={occurrence} onChange={setOccurrence}/>:null}</>:null}
  <Action label="Enregistrer la correction du projet" onPress={()=>v.proposerProgramme({id:'corr-mini-'+Date.now().toString(36),programmeId,type:'corriger_operation',operationId:id,montant:Number(val.replace(/\s/g,'').replace(',','.')),dateISO:date,libelle,motif,...(ligne!==(o.ligneId||'')||occurrence!==(o.occurrenceISO||o.dateISO)?{ligneId:ligne||undefined,occurrenceISO:ligne?occurrence:undefined,horsPlan:!ligne}:{})},onClose)}/>
 </>:<><Action label="Modifier cette opération" onPress={()=>setEdition(true)}/><LienFiche label="Voir la provenance du projet" onPress={()=>setPlus(!plus)}/>{plus?<Text style={u.meta}>Les fonds du projet et leur origine restent distincts du solde personnel. Une correction conserve les contre-écritures et les rapports clôturés.</Text>:null}</>:<Text style={u.meta}>Cette écriture est conservée dans l’historique. Consultez sa version active pour la corriger.</Text>}
 </View>}/>{v.confirmation}</>;
}
