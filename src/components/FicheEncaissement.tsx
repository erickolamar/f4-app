import ObservationOperation from './ObservationOperation';
import CompteSelecteur from './CompteSelecteur';
import {effetCorrectionGestion} from '../domain/affectationComptes';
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
const uid=()=> 'reception-correction-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);

/** Corriger une réception ne crée pas un second revenu. */
export default function FicheEncaissement({id,onClose,editionInitiale=false}:{id:string;onClose:()=>void;editionInitiale?:boolean}){
 const store=useAppStore(),e=store.suiviFinancier.encaissements.find(e=>e.id===id&&!e.annulePar&&!e.annulationDe);
 const [edition,setEdition]=useState(editionInitiale),[montant,setMontant]=useState(String(e?.montant||0)),[date,setDate]=useState(e?.dateISO||''),[libelle,setLibelle]=useState(e?.libelle||''),[motif,setMotif]=useState(''),[options,setOptions]=useState(false),[annuler,setAnnuler]=useState(false),[rattacher,setRattacher]=useState(false);
 const [entreeId,setEntreeId]=useState(e?.entreeId||''),[occurrence,setOccurrence]=useState(e?.occurrenceISO||''),[soldee,setSoldee]=useState(!!e?.soldeOccurrence);
 const [compteCorrection,setCompteCorrection]=useState<string>();
 const {proposer,confirmation,erreur,enAttente}=useValidationFinanciere(false);
 const modifier=()=>e&&proposer([{id:uid(),type:'corriger_encaissement',encaissementId:e.id,compteId:compteCorrection,montant:Number(montant.replace(/\s/g,'').replace(',','.')),libelle,dateISO:date,motif,entreeId:entreeId||undefined,occurrenceISO:entreeId?occurrence:undefined,horsPlan:!entreeId,soldeOccurrence:soldee}],onClose);
 return <><FicheInfo visible={!enAttente} onClose={onClose} onRetour={edition?()=>setEdition(false):undefined} cleContenu={id+'|'+edition} titre={edition?'Modifier cette entrée':e?.libelle||'Entrée corrigée'} valeur={e?formatMontant(e.montant):''} unite="" explication={edition?'Vérifiez le montant, la date et le compte. L’ancienne saisie reste consultable.':e?'Reçue le '+formaterDate(e.dateISO):'Revenez à l’historique pour consulter la nouvelle version.'} contenuApres={<View style={{gap:12}}>
 {erreur?<Message erreur texte={erreur}/>:null}
 {e?edition?<>
  <Champ label="Montant reçu corrigé (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/>
  <DateProgramme label="Date corrigée de réception" value={date} onChange={setDate} raccourcis="reel"/>
  <Champ label="Libellé corrigé de réception" value={libelle} onChange={setLibelle}/>
  <Champ label="Raison de la correction de réception" value={motif} onChange={setMotif}/>
  <CompteSelecteur value={compteCorrection} onChange={setCompteCorrection} defaut={e.compteGestionId} historiqueId={e.compteGestionId}/>
  <Text style={u.meta}>Effet sur le solde suivi : {effetCorrectionGestion(store,e.montant,Number(montant.replace(/\s/g,'').replace(',','.')),'entree',e.compteGestionId,compteCorrection??e.compteGestionId)===undefined?'À vérifier':formatMontant(effetCorrectionGestion(store,e.montant,Number(montant.replace(/\s/g,'').replace(',','.')),'entree',e.compteGestionId,compteCorrection??e.compteGestionId)!)}</Text>
  <LienFiche label="Modifier le rapprochement de la réception" onPress={()=>setRattacher(!rattacher)}/>{rattacher?<>
   <Choix label="Sans prévision associée" actif={!entreeId} onPress={()=>setEntreeId('')}/>
   {store.entrees.filter(e=>e.periode!=='N/A'&&!e.dejaRecue).map(x=><Choix key={x.id} label={x.libelle} actif={x.id===entreeId} onPress={()=>{setEntreeId(x.id);setOccurrence(x.dateSpecifique||e.dateISO);}}/>)}
   {entreeId?<><DateProgramme label="Échéance attendue rattachée" value={occurrence} onChange={setOccurrence}/><Choix label="Ce versement est définitivement terminé" actif={soldee} onPress={()=>setSoldee(!soldee)}/></>:null}
  </>:null}
  <Action label="Enregistrer la correction de réception" onPress={modifier}/>
 </>:<>
  <Action label="Modifier cette entrée" onPress={()=>setEdition(true)}/>
  <LienFiche label="Provenance et autres actions" onPress={()=>setOptions(!options)}/>{options?<>
   <ObservationOperation id={id} libelle={e.libelle}/><Text style={u.meta}>{e.entreeId?'Réception rattachée à une prévision.':'Entrée reçue sans prévision associée.'}{e.correctionDe?' Version corrigée ; écriture précédente conservée.':''} Les bilans courants sont actualisés ; les rapports clôturés restent archivés.</Text>
   <LienFiche label="Annuler cette réception erronée" onPress={()=>setAnnuler(!annuler)}/>{annuler?<><Champ label="Motif d’annulation de réception" value={motif} onChange={setMotif}/><Action secondaire label="Confirmer l’annulation de réception" onPress={()=>proposer([{id:uid(),type:'annuler_encaissement',encaissementId:e.id,motif}],onClose)}/></>:null}
  </>:null}
 </>:null}
 </View>}/>{confirmation}</>;
}
