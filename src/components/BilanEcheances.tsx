import {AccesListe} from './ListeDepenses';
import {usePulseActif} from './BnkPulse';
import FicheBudget from './FicheBudget';
import {compteSourcePourDate} from '../domain/affectationComptes';
import CompteSelecteur from './CompteSelecteur';
import EspaceExplication from './EspaceExplication';
import type {CibleAjustement} from '../domain/exploration';
import usePaiementIntelligent from './usePaiementIntelligent';
import {MontantListe} from './MontantAnime';
import React,{useState,useEffect} from 'react';
import {Text,View,ScrollView,TouchableOpacity} from 'react-native';
import Modal from '../jyo/FinancialModal';
import {useAppStore} from '../store/useAppStore';
import {montantPlanRegle,type EcheanceResultat} from '../domain/echeances';
import {jourISO} from '../programmes/finance';
import {Action,Champ,Choix,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import useValidationFinanciere from './useValidationFinanciere';
import FichePaiement from './FichePaiement';
import FicheInfo from './FicheInfo';
const uid=()=> 'echeance-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
type Intention='lecture'|'payer'|'reporter'|'annuler'|'historique';
/** Une échéance répond d'abord quoi / quand / reste ; les champs suivent l'intention. */
export default function BilanEcheances({visible,onClose,echeances,initialCle,periodeLabel,onPoste,mesure='reste'}:{visible:boolean;onClose:()=>void;echeances:EcheanceResultat[];initialCle?:string;periodeLabel?:string;mesure?:'reste'|'paye';onPoste?:(c:CibleAjustement)=>void}){
 const pulseActif=usePulseActif();
 const [ajusterOuvert,setAjusterOuvert]=useState<CibleAjustement>();
 const [posteOuvert,setPosteOuvert]=useState<CibleAjustement>();
 const [compteGestion,setCompteGestion]=useState<string>();
 const [paiement,setPaiement]=useState<string>(),[intention,setIntention]=useState<Intention>('lecture');
 const store=useAppStore(),[selection,setSelection]=useState<string>(),[montant,setMontant]=useState(''),[motif,setMotif]=useState(''),[date,setDate]=useState(''),[soldee,setSoldee]=useState(false);
 useEffect(()=>{if(visible){setSelection(initialCle);setIntention('lecture');setMontant('');setMotif('');setDate('');setSoldee(false);}},[visible,initialCle]);
 const {proposer,confirmation}=useValidationFinanciere(true,undefined,undefined,{pulse:true}),paiementIntelligent=usePaiementIntelligent(undefined,compteGestion,{pulse:true}),{payer,confirmation:confirmationPaiement}=paiementIntelligent,e=echeances.find(e=>e.cle===selection);
 useEffect(()=>{paiementIntelligent.annuler();},[montant,compteGestion,selection,visible,intention]);
 const fermer=()=>{setSelection(undefined);onClose();};
 const paiements=e?store.validations.filter(v=>v.affectations?v.affectations.some(a=>a.source.type===e.source.type&&a.source.id===e.source.id&&a.source.dateISO===e.source.dateISO):(v.chargeId===e.source.id||v.chargeId===e.source.type+':'+e.source.id)&&(v.occurrenceISO||v.date)===e.source.dateISO):[];
 const choisir=(v:Intention)=>{setIntention(v);setMontant(String(e?.reste||0));setMotif('');setDate('');setSoldee(false);};
 const apres=()=>{setIntention('lecture');};
 if(e?.budget&&visible&&!store.contexteMini)return <FicheBudget chargeId={e.budget.chargeId} periode={e.budget} visible={visible} simulation={!!store.contexteRevision} onClose={fermer}/>;
 return <><FicheInfo visible={visible&&!paiement&&!posteOuvert&&!ajusterOuvert} onClose={fermer} onRetour={e?()=>{if(intention!=='lecture')setIntention('lecture');else setSelection(undefined);}:undefined} cleContenu={(selection||'composition')+'|'+intention} titre={e?e.libelle:'Composition du plan'} valeur={e?formatMontant(mesure==='paye'&&intention==='historique'?Math.min(e.prevu,e.paye):e.reste):''} unite="" explication={e?mesure==='paye'&&intention==='historique'?'Part réglée du budget de cette échéance':'Reste à payer':''} contenuAvant={<Text style={u.meta}>{e?formaterDate(e.dateISO)+' · '+(e.verification==='a_verifier'?'À vérifier · exécution non confirmée':e.verification==='non_consomme'?'Non consommée':e.statut):periodeLabel||'Échéances de la période'}</Text>} contenuApres={<View style={{gap:12}}>
 {e?<>
  {intention==='lecture'?<>

   {e.reste>0&&!store.contexteMini?<Action label="Payer maintenant" onPress={()=>choisir('payer')}/>:null}
   {store.contexteMini&&e.reste>0?<Action label="Ouvrir l’opération du projet" onPress={()=>{fermer();store.ouvrirOperationMini?.(e.source.id,e.source.dateISO);}}/>:null}
   <AccesListe lien cible={{source:e.source}}/>
   {!store.contexteMini&&e.reste>0?<LienFiche label="Reporter cette échéance" detail="Autre date" onPress={()=>choisir('reporter')}/>:null}
   <LienFiche label="Ajuster cette dépense" detail="Changer ce qui est prévu" onPress={()=>setAjusterOuvert({type:e.source.type,id:e.source.id,dateISO:e.reste>0&&e.paye===0?e.source.dateISO:undefined})}/>
   <LienFiche label="Comprendre cette dépense" detail="D’où elle vient, son effet" onPress={()=>onPoste?onPoste({type:e.source.type,id:e.source.id}):setPosteOuvert({type:e.source.type,id:e.source.id})}/>
   {paiements.length?<LienFiche label="Voir les paiements enregistrés" detail={paiements.length+' écriture(s)'} onPress={()=>choisir('historique')}/>:null}
   {e.reste>0&&!store.contexteMini?<LienFiche label="Annuler : cette dépense n’est plus due" onPress={()=>choisir('annuler')}/>:null}
  </>:intention==='payer'?<>
   <CompteSelecteur value={compteGestion} onChange={setCompteGestion} defaut={compteSourcePourDate(store,e.source)}/><Champ label="Montant payé maintenant (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/>
   {!(pulseActif&&paiementIntelligent.enAttente)?<Action label="Enregistrer le paiement" onPress={()=>payer({id:uid(),type:'payer',source:e.source,libelle:e.libelle,montant:Number(montant.replace(/\s/g,'').replace(',','.')),dateISO:jourISO()},apres)}/>:null}
  </>:intention==='reporter'?<>
   <Champ label="Nouvelle date (AAAA-MM-JJ)" value={date} onChange={setDate} date/><Champ label="Motif du report ou de l’annulation" value={motif} onChange={setMotif}/>
   <Action label="Reporter cette échéance" onPress={()=>proposer([{id:uid(),type:'reporter_echeance',source:e.source,nouvelleDateISO:date,motif}],apres)}/>
  </>:intention==='annuler'?<>
   <Text style={u.texte}>Confirmez que cette somme n’est réellement plus due. Un report ne constitue pas une économie.</Text><Champ label="Motif du report ou de l’annulation" value={motif} onChange={setMotif}/>
   <Action label="Confirmer que cette dépense n’est plus due" onPress={()=>proposer([{id:uid(),type:'annuler_echeance',source:e.source,motif}],apres)}/>
  </>:<>{paiements.map(v=><View key={v.id} style={u.carte}><Text style={u.texte}>{formaterDate(v.date)} · {formatMontant(v.montantReel)}{v.annulePar?' · corrigé':v.annulationDe?' · contre-écriture':''}</Text>{!v.annulePar&&!v.annulationDe?<LienFiche label="Consulter ce paiement" onPress={()=>setPaiement(v.id)}/>:null}</View>)}</>}
  {intention!=='lecture'?<LienFiche label="Revenir à la fiche de cette échéance" onPress={()=>setIntention('lecture')}/>:null}
  <LienFiche label="Prévu, payé et économie confirmée" detail={'Prévu '+formatMontant(e.prevu)+' · Payé '+formatMontant(e.paye)+(e.economie>0?' · Économie '+formatMontant(e.economie):'')} onPress={()=>setIntention('historique')}/>
 </>:<><MontantListe valeur={mesure==='paye'?montantPlanRegle(echeances):echeances.reduce((n,e)=>n+e.reste,0)} label={mesure==='paye'?'Payé · échéances sélectionnées':'Reste à payer · échéances affichées'} identite={store.contexteMini?.id||'personnel'}/>{!echeances.length?<Text style={u.texte}>Aucune échéance datée sur cette période.</Text>:null}{echeances.map(item=><TouchableOpacity key={item.cle} accessibilityRole="button" accessibilityLabel={item.libelle+' · '+formaterDate(item.dateISO)} onPress={()=>{setSelection(item.cle);setIntention(mesure==='paye'?'historique':'lecture');}} style={[u.carte,{minHeight:48}]}><Text style={u.texte}>{item.libelle} · {formatMontant(mesure==='paye'?Math.min(item.prevu,item.paye):item.prevu)}</Text><Text style={u.meta}>{formaterDate(item.dateISO)} · {item.verification==='a_verifier'?'À vérifier':item.verification==='non_consomme'?'Non consommée':item.statut} · Reste {formatMontant(item.reste)} ›</Text></TouchableOpacity>)}</>}
 <LienFiche label="Fermer la composition du plan" onPress={fermer}/>
 </View>}/>{ajusterOuvert?<EspaceExplication mode="ajuster" cible={ajusterOuvert} onClose={()=>setAjusterOuvert(undefined)}/>:null}{paiement?<FichePaiement id={paiement} visible={visible} onClose={()=>setPaiement(undefined)}/>:null}{posteOuvert?<EspaceExplication mode="poste" cible={posteOuvert} onClose={()=>setPosteOuvert(undefined)}/>:null}{confirmation}{confirmationPaiement}</>;
}
