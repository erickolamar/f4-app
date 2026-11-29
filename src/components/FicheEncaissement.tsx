import ObservationOperation from './ObservationOperation';
import CompteSelecteur from './CompteSelecteur';
import {effetCorrectionGestion} from '../domain/affectationComptes';
import React,{useState} from 'react';
import {View,Text} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {jourISO,dateValide} from '../programmes/finance';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import {LienFiche} from './NavigationFiche';
import useValidationFinanciere from './useValidationFinanciere';
import FeuilleGuidee from './FeuilleGuidee';
const uid=()=> 'reception-correction-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const nombre=(s:string)=>Number(s.replace(/\s/g,'').replace(',','.'));

/** Données courantes d'abord ; rattachement et provenance à la demande. */
export default function FicheEncaissement({id,onClose,editionInitiale=false}:{id:string;onClose:()=>void;editionInitiale?:boolean}){
 const store=useAppStore(),e=store.suiviFinancier.encaissements.find(e=>e.id===id&&!e.annulePar&&!e.annulationDe);
 const [edition,setEdition]=useState(editionInitiale),[phase,setPhase]=useState<'montant'|'confirmation'|'options'|'libelle'|'rattachement'|'choixEntree'|'epargne'>('montant');
 const [montant,setMontant]=useState(String(e?.montant||0)),[date,setDate]=useState(e?.dateISO||''),[libelle,setLibelle]=useState(e?.libelle||''),[motif,setMotif]=useState(''),[options,setOptions]=useState(false),[annuler,setAnnuler]=useState(false),[page,setPage]=useState(0),[erreurLocale,setErreurLocale]=useState('');
 const [entreeId,setEntreeId]=useState(e?.entreeId||''),[occurrence,setOccurrence]=useState(e?.occurrenceISO||''),[soldee,setSoldee]=useState(!!e?.soldeOccurrence);
 const [compteCorrection,setCompteCorrection]=useState<string>(),[compteEpargneCorrection,setCompteEpargneCorrection]=useState<string>();
 const {proposer,confirmation,erreur,enAttente}=useValidationFinanciere(false);
 const modifier=()=>e&&proposer([{id:uid(),type:'corriger_encaissement',encaissementId:e.id,compteId:compteCorrection,compteEpargneId:compteEpargneCorrection,montant:nombre(montant),libelle,dateISO:date,motif,entreeId:entreeId||undefined,occurrenceISO:entreeId?occurrence:undefined,horsPlan:!entreeId,soldeOccurrence:soldee}],onClose);
 const avancer=()=>{if(!Number.isFinite(nombre(montant))||nombre(montant)<=0||!dateValide(date)||date>jourISO()){setErreurLocale('Précisez un montant positif et une date réelle valide.');return;}setErreurLocale('');setPhase('confirmation');};
 const retour=edition?()=>{setErreurLocale('');if(phase==='montant')setEdition(false);else setPhase(phase==='confirmation'?'montant':'confirmation');}:undefined;
 const candidates=store.entrees.filter(e=>e.periode!=='N/A'&&!e.dejaRecue),effet=e?effetCorrectionGestion(store,e.montant,nombre(montant),'entree',e.compteGestionId,compteCorrection??e.compteGestionId):undefined;
 return <><FeuilleGuidee icone="revenu" visible={!enAttente} onClose={onClose} onRetour={retour} cleContenu={id+'|'+edition+'|'+phase} titre={edition?'Modifier cette entrée':e?.libelle||'Entrée corrigée'} valeur={edition?(phase==='confirmation'?formatMontant(nombre(montant)):''):e?formatMontant(e.montant):''} unite="" explication={edition?'L’ancienne saisie reste conservée. Rien ne change avant la confirmation.':e?'Reçue le '+formaterDate(e.dateISO):'Revenez à l’historique pour consulter la nouvelle version.'} contenuApres={<View style={{gap:12}}>
 {erreur||erreurLocale?<Message erreur texte={erreurLocale||erreur}/>:null}
 {e?edition?<>
  {phase==='montant'?<><Champ label="Montant reçu corrigé (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/><DateProgramme label="Date corrigée de réception" value={date} onChange={setDate} raccourcis="reel"/><Action label="Vérifier cette correction" onPress={avancer}/></>:null}
  {phase==='confirmation'?<><Text style={u.texte}>Effet sur le solde suivi : {effet===undefined?'À vérifier':formatMontant(effet)}</Text><Champ label="Raison de la correction de réception" value={motif} onChange={setMotif}/><CompteSelecteur value={compteCorrection} onChange={setCompteCorrection} defaut={e.compteGestionId} historiqueId={e.compteGestionId}/><LienFiche label="Autres précisions de la réception" detail="Libellé, rapprochement et provenance" onPress={()=>setPhase('options')}/><Action label="Enregistrer la correction de réception" onPress={modifier}/></>:null}
  {phase==='options'?<><LienFiche label="Modifier le libellé de réception" onPress={()=>setPhase('libelle')}/><LienFiche label="Modifier le rapprochement de la réception" onPress={()=>setPhase('rattachement')}/>{e.mobilisationEpargne&&store.comptabilite?<LienFiche label="Corriger le compte d’épargne utilisé" onPress={()=>setPhase('epargne')}/>:null}<Action label="Revenir à la vérification" onPress={()=>setPhase('confirmation')}/></>:null}
  {phase==='libelle'?<><Champ label="Libellé corrigé de réception" value={libelle} onChange={setLibelle}/><Action label="Garder ce libellé" onPress={()=>setPhase('confirmation')}/></>:null}
  {phase==='epargne'?<><Text style={u.meta}>Source utilisée : {store.comptabilite?.comptes.find(c=>c.id===(compteEpargneCorrection||e.compteEpargneId||'epargne-principale'))?.nom||'Épargne existante à répartir'}</Text><CompteSelecteur nature="epargne" value={compteEpargneCorrection} onChange={setCompteEpargneCorrection} defaut={e.compteEpargneId||'epargne-principale'}/><Action label="Garder cette source d’épargne" onPress={()=>setPhase('confirmation')}/></>:null}
  {phase==='rattachement'?<><LienFiche label={entreeId?store.entrees.find(x=>x.id===entreeId)?.libelle||'Prévision associée':'Sans prévision associée'} detail="Changer la prévision rapprochée" onPress={()=>{setPage(0);setPhase('choixEntree');}}/>{entreeId?<><DateProgramme label="Échéance attendue rattachée" value={occurrence} onChange={setOccurrence}/><Choix label="Ce versement est définitivement terminé" actif={soldee} onPress={()=>setSoldee(!soldee)}/></>:null}<Action label="Garder ce rapprochement" onPress={()=>setPhase('confirmation')}/></>:null}
  {phase==='choixEntree'?<><LienFiche label="Sans prévision associée" onPress={()=>{setEntreeId('');setPhase('rattachement');}}/>{candidates.slice(page*3,page*3+3).map(x=><LienFiche key={x.id} label={x.libelle} onPress={()=>{setEntreeId(x.id);setOccurrence(x.dateSpecifique||e.dateISO);setPhase('rattachement');}}/>)}{page>0?<LienFiche label="Prévisions précédentes" onPress={()=>setPage(p=>p-1)}/>:null}{candidates.length>(page+1)*3?<LienFiche label="Autres prévisions" onPress={()=>setPage(p=>p+1)}/>:null}</>:null}
 </>:<>
  <Action label="Modifier cette entrée" onPress={()=>{setPhase('montant');setEdition(true);}}/>
  <LienFiche label="Provenance et autres actions" onPress={()=>setOptions(!options)}/>{options?<><ObservationOperation id={id} libelle={e.libelle}/><Text style={u.meta}>{e.entreeId?'Réception rattachée à une prévision.':'Entrée reçue sans prévision associée.'}{e.correctionDe?' Version corrigée ; écriture précédente conservée.':''} Les bilans courants sont actualisés ; les rapports clôturés restent archivés.</Text><LienFiche label="Annuler cette réception erronée" onPress={()=>setAnnuler(!annuler)}/>{annuler?<><Champ label="Motif d’annulation de réception" value={motif} onChange={setMotif}/><Action secondaire label="Confirmer l’annulation de réception" onPress={()=>proposer([{id:uid(),type:'annuler_encaissement',encaissementId:e.id,motif}],onClose)}/></>:null}</>:null}
 </>:null}
 </View>}/>{confirmation}</>;
}
