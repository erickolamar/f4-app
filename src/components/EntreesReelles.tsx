import ModaleCorrection,{ActionCorrection} from './ModaleCorrection';
import {configurationEntreePourDate,datesEntreeProches} from '../domain/versionsFinancieres';
import FicheEncaissement from './FicheEncaissement';
import React,{useState} from 'react';
import {View,Text,ScrollView} from 'react-native';
import Modal from '../jyo/FinancialModal';
import {useAppStore} from '../store/useAppStore';
import {jourISO} from '../programmes/finance';
import {prochaineEntreeCertaine} from '../domain/resultats';
import {LienFiche} from './NavigationFiche';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import {formatMontant} from '../utils/finance';
import useValidationFinanciere from './useValidationFinanciere';
const uid=()=> 'recette-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);

export default function EntreesReelles({initialOuvert=false,onClose,initialEntreeId,initialOccurrenceISO,historiqueSeul=false,initialEncaissementId,editionInitiale=false}:{initialOuvert?:boolean;onClose?:()=>void;initialEntreeId?:string;initialOccurrenceISO?:string;historiqueSeul?:boolean;initialEncaissementId?:string;editionInitiale?:boolean}={}){
 const [receptionOuverte,setReceptionOuverte]=useState<string>();
 const store=useAppStore();const [ouvert,setOuvert]=useState(initialOuvert),[entreeId,setEntreeId]=useState(initialEntreeId||''),[libelle,setLibelle]=useState(store.entrees.find(e=>e.id===initialEntreeId)?.libelle||''),[montant,setMontant]=useState(''),[date,setDate]=useState(jourISO()),[occurrence,setOccurrence]=useState(initialOccurrenceISO||jourISO()),[soldee,setSoldee]=useState(false),[motif,setMotif]=useState('');
 const [historique,setHistorique]=useState(historiqueSeul),[affectation,setAffectation]=useState(false),[details,setDetails]=useState(false);
 const fermer=()=>{setOuvert(false);onClose?.();};
 const {proposer,confirmation,enAttente,erreur}=useValidationFinanciere(false);
 if(store.contexteMini)return null;
 const dernier=(id:string)=>{let courant=id;const vus=new Set<string>();while(!vus.has(courant)){vus.add(courant);const suite=store.suiviFinancier.encaissements.find(e=>e.correctionDe===courant&&!e.annulationDe);if(!suite)break;courant=suite.id;}return courant;};
 if(historiqueSeul&&initialEncaissementId)return <FicheEncaissement id={dernier(initialEncaissementId)} editionInitiale={editionInitiale} onClose={fermer}/>;
 const entree=store.entrees.find(e=>e.id===entreeId);
 const receptions=entree?.receptions?.filter(r=>r.occurrenceISO===occurrence)||[],recu=receptions.reduce((n,r)=>n+r.montant,0),terminee=receptions.some(r=>r.soldee);
 const resteAttendu=entree?Math.max(0,configurationEntreePourDate(store,entree,occurrence).montant-recu):0;
 const choisir=(id:string)=>{const e=store.entrees.find(e=>e.id===id);setEntreeId(id);setLibelle(e?.libelle||'');setMontant('');setSoldee(false);if(e){const today=jourISO();const ref=datesEntreeProches(store,e,today).find(d=>{const rs=(e.receptions||[]).filter(r=>r.occurrenceISO===d);return !rs.some(r=>r.soldee)&&rs.reduce((n,r)=>n+r.montant,0)<configurationEntreePourDate(store,e,d).montant;});setOccurrence(ref||today);}};
 return <>{!initialOuvert?<Action secondaire label="Enregistrer une entrée reçue" onPress={()=>setOuvert(true)}/>:null}
  <ModaleCorrection visible={ouvert&&!receptionOuverte&&!enAttente} titre={historiqueSeul?'Provenance de la réception':'Entrée réellement reçue'} sousTitre="Le montant reçu actualise votre solde" icone="revenu" etape="reception-entree" onClose={fermer} pied={null}><View style={{gap:12}}>{erreur?<Message erreur texte={erreur}/>:null}
   {!historiqueSeul?<>
   <Champ label="Montant reçu (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/>
   <Champ label="Libellé de l’entrée" value={libelle} onChange={setLibelle}/>
   <LienFiche label={entree?'Entrée prévue : '+entree.libelle:'Rattacher à une entrée prévue'} onPress={()=>setAffectation(!affectation)}/>
   {affectation?<><Choix label="Entrée inattendue" actif={!entreeId} onPress={()=>{choisir('');setAffectation(false);}}/>{store.entrees.filter(e=>!e.dejaRecue&&e.periode!=='N/A').map(e=><Choix key={e.id} label={e.libelle+' · '+formatMontant(e.montant)} actif={entreeId===e.id} onPress={()=>{choisir(e.id);setAffectation(false);}}/>)}</>:null}
   {entree?<><Text style={u.meta}>{terminee?'Versement terminé':'Avant cette réception : '+formatMontant(resteAttendu)+' encore attendus.'}</Text><Choix label="Le versement est terminé : aucun complément attendu" actif={soldee} onPress={()=>setSoldee(!soldee)}/></>:null}
   <LienFiche label="Date et détails de réception" detail={date===jourISO()?"Aujourd’hui":date} onPress={()=>setDetails(!details)}/>
   {details?<><Champ label="Date réelle de réception (AAAA-MM-JJ)" value={date} onChange={setDate} date modeDate="reel"/>{entree?<Champ label="Date de l’entrée attendue (AAAA-MM-JJ)" value={occurrence} onChange={setOccurrence} date/>:null}<Text style={u.meta}>Seul le montant reçu augmente votre solde. Le reste attendu conserve sa date.</Text></>:null}
   <Action label="Confirmer la réception" onPress={()=>proposer([{id:uid(),type:'encaisser',libelle,montant:Number(montant.replace(/\s/g,'').replace(',','.')),dateISO:date,entreeId:entreeId||undefined,occurrenceISO:entree?occurrence:undefined,soldeOccurrence:soldee}],()=>{setMontant('');fermer();})}/>
   </>:null}
   {!historiqueSeul?<Action secondaire label={historique?'Masquer les réceptions et corrections':'Voir les réceptions et corrections'} onPress={()=>setHistorique(!historique)}/>:null}{historique?<><Text style={u.section}>Réceptions et corrections</Text>
   {(store.suiviFinancier?.encaissements||[]).filter(e=>!initialEncaissementId||e.id===initialEncaissementId||e.annulationDe===initialEncaissementId).slice().reverse().map(e=><View key={e.id} style={u.carte}><Text style={u.texte}>{e.libelle} · {formatMontant(e.montant)} · {e.dateISO}</Text><Text style={u.meta}>{e.annulationDe?'Contre-écriture':e.annulePar?'Corrigée':e.imprevuOrigine?'Entrée inattendue':e.soldeOccurrence?'Versement terminé':'Versement reçu'}</Text>{!e.annulePar&&!e.annulationDe&&<Action secondaire label="Consulter cette entrée" onPress={()=>setReceptionOuverte(e.id)}/>}</View>)}
   </>:null}<Action secondaire label="Fermer les entrées reçues" onPress={fermer}/>
  </View></ModaleCorrection>{receptionOuverte?<FicheEncaissement id={receptionOuverte} onClose={()=>setReceptionOuverte(undefined)}/>:null}{confirmation}</>;
}
