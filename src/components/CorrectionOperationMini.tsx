import {AccesListe} from './ListeDepenses';
import React,{useState} from 'react';
import {View,Text} from 'react-native';
import FichePaiement from './FichePaiement';
import {F4StoreContext,useAppStore,useRacineF4} from '../store/useAppStore';
import {vueAjustement,empreinteAjustement} from '../domain/ajustements';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Champ,Message,u} from '../programmes/ui';
import {appliquerCommandeProgramme} from '../programmes/commands';
import type {CommandeProgramme} from '../programmes/types';
import {compteHistoriqueProgramme} from '../programmes/comptesProgramme';
import {jourISO} from '../programmes/finance';
import DateProgramme from '../programmes/DateProgramme';
import {LienFiche} from './NavigationFiche';
import useValidationFinanciere from './useValidationFinanciere';
import FeuilleGuidee from './FeuilleGuidee';
import CompteSelecteur from './CompteSelecteur';
import {ActionCorrection,OptionCorrection,mc} from './ModaleCorrection';
import {ExpenseSurface} from '../shared/ExpenseList';
import MontantAnime from './MontantAnime';
import {Colors} from '../constants/theme';

/** Corriger le réalisé reste distinct d'une modification du planning futur. */
export default function CorrectionOperationMini({id,programmeId,onClose}:{id:string;programmeId:string;onClose:()=>void}){
 useAppStore();const api=useRacineF4(),root=api.getState(),o=root.programmes.operations.find(o=>o.id===id&&o.programmeId===programmeId);
 const [vue,setVue]=useState<'fiche'|'montant'|'options'|'libelle'|'liaison'|'echeance'|'motif'|'confirmation'>('fiche'),[val,setVal]=useState(String(o?.montant||0)),[date,setDate]=useState(o?.dateISO||''),[libelle,setLibelle]=useState(o?.libelle||''),[motif,setMotif]=useState(''),[erreur,setErreur]=useState(''),[ligne,setLigne]=useState(o?.ligneId||''),[occurrence,setOccurrence]=useState(o?.occurrenceISO||o?.dateISO||''),[compte,setCompte]=useState<string>(),[page,setPage]=useState(0),[detail,setDetail]=useState(false);
 const [apercu,setApercu]=useState<{commande:CommandeProgramme;empreinte:string;jour:string;solde:number;compteNom?:string;soldeCompte?:number}>();
 const v=useValidationFinanciere(false),active=o&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id),ancien=compteHistoriqueProgramme(root,id);
 const sourceReprise=root.programmes.items.find(p=>p.id===programmeId)?.operationSourceCouranteId;
 const postes=root.programmes.lignes.filter(l=>l.programmeId===programmeId&&l.nature===o?.nature&&!l.annulee);
 const verifier=()=>{if(!o)return;try{const s=api.getState(),commande:CommandeProgramme={id:'corr-mini-'+Date.now().toString(36),programmeId,type:'corriger_operation',operationId:id,montant:Number(val.replace(/\s/g,'').replace(',','.')),dateISO:date,libelle,motif:motif.trim()||'Correction de saisie',compteGestionId:o.compte==='principal'?compte:undefined,...(ligne!==(o.ligneId||'')||occurrence!==(o.occurrenceISO||o.dateISO)?{ligneId:ligne||undefined,occurrenceISO:ligne?occurrence:undefined,horsPlan:!ligne}:{})},apres={...s,...appliquerCommandeProgramme(s,commande)},c=apres.comptabilite?.comptes.find(c=>c.id===(compte||ancien));setApercu({commande,empreinte:empreinteAjustement(s,'personnel'),jour:jourISO(),solde:apres.soldeActuel,compteNom:c?.nom,soldeCompte:c?.solde});setErreur('');setVue('confirmation');}catch(e){setErreur((e as Error).message);}};
 const confirmer=()=>{if(!apercu)return;if(apercu.empreinte!==empreinteAjustement(api.getState(),'personnel')||apercu.jour!==jourISO()){setVue('montant');setErreur('Votre situation a changé. Vérifiez à nouveau la correction.');return;}v.proposerProgramme(apercu.commande,onClose);};
 if(o?.origineReprise&&sourceReprise)return <F4StoreContext.Provider value={vueAjustement(root,'personnel')}><FichePaiement id={sourceReprise} onClose={onClose}/></F4StoreContext.Provider>;
 const titre=vue==='fiche'?'Opération du projet':vue==='confirmation'?'Vérifier la correction':vue==='echeance'?'Préciser l’échéance':vue==='liaison'?'Rattacher à un poste':vue==='libelle'?'Préciser le libellé':vue==='motif'?'Motif de la correction':vue==='options'?'Précisions facultatives':'Corriger le paiement';
 return <><FeuilleGuidee visible={!v.enAttente} onClose={onClose} onRetour={vue==='fiche'?undefined:()=>{setErreur('');setVue(vue==='echeance'?'liaison':['libelle','liaison','motif'].includes(vue)?'options':vue==='options'||vue==='confirmation'?'montant':'fiche');}} titre={titre} icone="programme" valeur="" explication="" cleContenu={'correction-mini|'+id+'|'+vue} pied={active&&vue==='montant'?<ActionCorrection label="Vérifier la correction" icone="simulation" onPress={verifier}/>:active&&vue==='confirmation'?<ActionCorrection label="Enregistrer la correction du projet" icone="valider" onPress={confirmer}/>:null} contenuApres={<View style={{gap:14}}>
 {erreur||v.erreur?<Message erreur texte={erreur||v.erreur}/>:null}
 {vue==='fiche'?<><View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={mc.section}>{o?.libelle||'Opération introuvable'}</Text><MontantAnime format={n=>formatMontant(n).replace(/[\u00a0\u202f]/g,' ')} valeur={o?.montant||0} style={mc.montant}/><Text style={u.meta}>{o?formaterDate(o.dateISO)+' · '+(o.compte==='principal'?(root.comptabilite?.comptes.find(c=>c.id===ancien)?.nom||'Mon F4'):'Fonds du projet'):''}</Text></View>{active?<ActionCorrection label="Modifier cette opération" icone="ajustement" onPress={()=>setVue('montant')}/>:<Text style={u.texte}>Cette écriture est conservée. Consultez sa version active pour la corriger.</Text>}<AccesListe lien contexte={programmeId} cible={{operationId:id}}/><LienFiche label="Voir la provenance du projet" onPress={()=>setDetail(!detail)}/>{detail?<Text style={u.meta}>Les fonds du projet restent distincts du solde personnel. Les corrections conservent les contre-écritures et les rapports clôturés.</Text>:null}</>:null}
 {active&&vue==='montant'?<><View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Champ label="Montant corrigé du projet (FCFA)" value={val} onChange={setVal} clavier="decimal-pad"/>{/* ergo mobile : le sélecteur HTML reste au-dessus du dégradé de la carte. */}<View><DateProgramme label="Date corrigée du projet" value={date} onChange={setDate} raccourcis="reel"/></View>{o.compte==='principal'?<F4StoreContext.Provider value={root}><CompteSelecteur value={compte||ancien} historiqueId={ancien} onChange={setCompte}/></F4StoreContext.Provider>:null}</View><LienFiche label="Autres précisions du projet" onPress={()=>setVue('options')}/></>:null}
 {active&&vue==='options'?<><OptionCorrection label="Libellé de l’opération" detail={libelle} icone="fiche" onPress={()=>setVue('libelle')}/><OptionCorrection label="Rattachement au planning" detail={postes.find(l=>l.id===ligne)?.libelle||'Sans poste prévu du projet'} icone="plan" onPress={()=>{setPage(0);setVue('liaison');}}/><OptionCorrection label="Motif de la correction" detail={motif||'Correction de saisie'} icone="journal" onPress={()=>setVue('motif')}/><LienFiche label="Revenir au paiement" onPress={()=>setVue('montant')}/></>:null}
 {active&&(vue==='libelle'||vue==='motif')?<><Champ label={vue==='libelle'?'Libellé corrigé du projet':'Raison de correction du projet'} value={vue==='libelle'?libelle:motif} onChange={vue==='libelle'?setLibelle:setMotif}/><ActionCorrection label="Conserver cette précision" icone="valider" onPress={()=>setVue('options')}/></>:null}
 {active&&vue==='liaison'?<><OptionCorrection label="Sans poste prévu du projet" icone="imprevu" onPress={()=>{setLigne('');setVue('options');}}/>{postes.slice(page*2,page*2+2).map(l=><OptionCorrection key={l.id} label={l.libelle} icone="plan" onPress={()=>{setLigne(l.id);setOccurrence(l.dateISO||date);setVue('echeance');}}/>)}{page>0?<LienFiche label="Postes précédents" onPress={()=>setPage(n=>n-1)}/>:null}{(page+1)*2<postes.length?<LienFiche label="Autres postes" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
 {active&&vue==='echeance'?<><DateProgramme label="Échéance rattachée du projet" value={occurrence} onChange={setOccurrence}/><ActionCorrection label="Conserver ce rattachement" icone="valider" onPress={()=>setVue('options')}/></>:null}
 {active&&vue==='confirmation'&&apercu?<><View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={mc.section}>{libelle} · {formatMontant(apercu.commande.type==='corriger_operation'?apercu.commande.montant:0)}</Text><Text style={u.meta}>{formaterDate(date)} · {motif||'Correction de saisie'}</Text></View><View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={u.texte}>Solde personnel après : {formatMontant(apercu.solde)}</Text>{apercu.compteNom?<Text style={[u.meta,(apercu.soldeCompte||0)<0&&{color:Colors.negative}]}>{apercu.compteNom} : {formatMontant(apercu.soldeCompte||0)}</Text>:null}</View><Text style={u.meta}>La contre-écriture conserve l’ancienne saisie. Le planning n’est pas modifié.</Text></>:null}
 </View>}/>{v.confirmation}</>;
}
