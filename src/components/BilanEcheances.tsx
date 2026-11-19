import React,{useState,useEffect} from 'react';
import {Text,View,ScrollView,TouchableOpacity} from 'react-native';
import Modal from '../jyo/FinancialModal';
import {useAppStore} from '../store/useAppStore';
import type {EcheanceResultat} from '../domain/echeances';
import {jourISO} from '../programmes/finance';
import {Action,Champ,Choix,u} from '../programmes/ui';
import {formatMontant} from '../utils/finance';
import useValidationFinanciere from './useValidationFinanciere';
import FichePaiement from './FichePaiement';
const uid=()=> 'echeance-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);

/** Prolonge le détail d'une valeur vers ses échéances et les actions réelles. */
export default function BilanEcheances({visible,onClose,echeances,initialCle,periodeLabel}:{visible:boolean;onClose:()=>void;echeances:EcheanceResultat[];initialCle?:string;periodeLabel?:string}){
 const [paiement,setPaiement]=useState<string>();
 const store=useAppStore();const [selection,setSelection]=useState<string>(),[montant,setMontant]=useState(''),[motif,setMotif]=useState(''),[date,setDate]=useState(''),[soldee,setSoldee]=useState(false);
 useEffect(()=>{if(visible){setSelection(initialCle);setMontant('');setMotif('');setDate('');setSoldee(false);}},[visible,initialCle]);
 const {proposer,confirmation}=useValidationFinanciere();
 const e=echeances.find(e=>e.cle===selection);
 const fermer=()=>{setSelection(undefined);onClose();};
 const paiements=e?store.validations.filter(v=>v.affectations?v.affectations.some(a=>a.source.type===e.source.type&&a.source.id===e.source.id&&a.source.dateISO===e.source.dateISO):(v.chargeId===e.source.id||v.chargeId===e.source.type+':'+e.source.id)&&(v.occurrenceISO||v.date)===e.source.dateISO):[];
 return <><Modal visible={visible&&!paiement} transparent animationType="slide" onRequestClose={fermer}><ScrollView contentContainerStyle={u.contenu} keyboardShouldPersistTaps="handled"><Text style={u.section}>{e?e.libelle:'Composition du plan'}</Text>{periodeLabel?<Text style={u.meta}>{periodeLabel} · les impayés connus restent inclus</Text>:null}
  {e?<><Text style={u.texte}>{e.dateISO} · {e.statut}</Text><Text style={u.texte}>Prévu : {formatMontant(e.prevu)} · Payé : {formatMontant(e.paye)}</Text><Text style={u.section}>Reste dû : {formatMontant(e.reste)}</Text>{e.economie>0&&<Text style={u.texte}>Économie confirmée : {formatMontant(e.economie)}</Text>}
   {e.reste>0&&!store.contexteMini&&<><Champ label="Montant payé maintenant (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/><Choix label="Reste définitivement non dû : confirmer l’économie" actif={soldee} onPress={()=>setSoldee(!soldee)}/><Action label="Enregistrer le paiement" onPress={()=>proposer([{id:uid(),type:'payer',source:e.source,libelle:e.libelle,montant:Number(montant.replace(/\s/g,'').replace(',','.')),dateISO:jourISO(),soldeOccurrence:soldee}],()=>setSelection(undefined))}/><Champ label="Motif du report ou de l’annulation" value={motif} onChange={setMotif}/><Champ label="Nouvelle date (AAAA-MM-JJ)" value={date} onChange={setDate}/><Action secondaire label="Reporter cette échéance" onPress={()=>proposer([{id:uid(),type:'reporter_echeance',source:e.source,nouvelleDateISO:date,motif}],()=>setSelection(undefined))}/><Action secondaire label="Annuler : cette dépense n’est plus due" onPress={()=>proposer([{id:uid(),type:'annuler_echeance',source:e.source,motif}],()=>setSelection(undefined))}/></>}
   {store.contexteMini&&e.reste>0&&<Action label="Ouvrir l’opération du projet" onPress={()=>{fermer();store.ouvrirOperationMini?.(e.source.id,e.source.dateISO);}}/>}
   {paiements.length>0&&<><Text style={u.section}>Paiements enregistrés</Text><Champ label="Motif de correction du paiement" value={motif} onChange={setMotif}/>{paiements.map(v=><View key={v.id} style={u.carte}><Text style={u.texte}>{v.date} · {formatMontant(v.montantReel)}{v.annulePar?' · corrigé':v.annulationDe?' · contre-écriture':''}</Text>{!v.annulePar&&!v.annulationDe&&<Action secondaire label="Consulter ce paiement" onPress={()=>setPaiement(v.id)}/>}</View>)}</>}
   <Action secondaire label="Revenir à la composition" onPress={()=>setSelection(undefined)}/>
  </>:<>{!echeances.length&&<Text style={u.texte}>Aucune échéance datée sur cette période.</Text>}{echeances.map(e=><TouchableOpacity key={e.cle} accessibilityRole="button" onPress={()=>{setSelection(e.cle);setMontant(String(e.reste));setMotif('');setDate('');setSoldee(false);}} style={[u.carte,{minHeight:48}]}><Text style={u.texte}>{e.libelle} · {formatMontant(e.prevu)}</Text><Text style={u.meta}>{e.dateISO} · {e.statut} · Reste {formatMontant(e.reste)} ›</Text></TouchableOpacity>)}</>}
  <Action secondaire label="Fermer la composition du plan" onPress={fermer}/>
 </ScrollView></Modal>{paiement?<FichePaiement id={paiement} visible={visible} onClose={()=>setPaiement(undefined)}/>:null}{confirmation}</>;
}
