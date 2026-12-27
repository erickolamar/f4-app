import {AccesListe} from './ListeDepenses';
import ObservationOperation from './ObservationOperation';
import MotifOperation from './MotifOperation';
import CompteSelecteur from './CompteSelecteur';
import {effetCorrectionGestion} from '../domain/affectationComptes';
import EspaceExplication from './EspaceExplication';
import BilanEcheances from './BilanEcheances';
import React,{useEffect,useMemo,useState} from 'react';
import {Text,View} from 'react-native';
import {useAppStore,useRacineF4,type ValidationSuivi} from '../store/useAppStore';
import {calculerEcartsPeriode} from '../domain/ecarts';
import {enumererEcheances} from '../domain/echeances';
import type {ReferenceEcheance} from '../domain/resultatsTypes';
import type {CibleAjustement} from '../domain/exploration';
import {ligneDepuisF4} from '../programmes/vueF4';
import {jourISO,dateLocale,dateValide} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import FeuilleGuidee from './FeuilleGuidee';
import {LienFiche} from './NavigationFiche';
import useValidationFinanciere from './useValidationFinanciere';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
const uid=()=> 'paiement-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
const nombre=(s:string)=>Number(s.replace(/\s/g,'').replace(',','.'));
/** La fiche source corrige l'écriture réelle ; elle ne lance pas un programme global. */
export default function FichePaiement({id,visible=true,onClose,onAjuster,onPoste,lancerAjustement=false}:{id:string;visible?:boolean;lancerAjustement?:boolean;onClose:()=>void;onAjuster?:(c:CibleAjustement)=>void;onPoste?:(c:CibleAjustement)=>void}){
 const [ajustementOuvert,setAjustementOuvert]=useState<CibleAjustement>();
 const [posteOuvert,setPosteOuvert]=useState<CibleAjustement>();
 const store=useAppStore(),root=useRacineF4().getState(),mini=store.contexteMini;
 const validation=store.validations.find(v=>v.id===id&&!v.annulePar&&!v.annulationDe),historique=store.imprevus.find(i=>i.id===id);
 const v:ValidationSuivi|undefined=validation||(historique?{id:historique.id,date:historique.date,chargeId:'',libelle:historique.libelle,montantPrevu:0,montantReel:historique.montant,imprévu:true}:undefined);
 const operation=mini?root.programmes.operations.find(o=>o.id===id&&o.programmeId===mini.id):undefined;
 const origine=useMemo(()=>v?calculerEcartsPeriode(store,v.date,v.date).observations.find(o=>o.id===v.id):undefined,[store,v]);
 const [mode,setMode]=useState<'ajuster'|'lecture'|'edition'|'prevoir'|'requalifier'|'repartition'>('lecture'),[montant,setMontant]=useState(String(v?.montantReel||0)),[date,setDate]=useState(v?.date||jourISO()),[libelle,setLibelle]=useState(v?.libelle||''),[motif,setMotif]=useState(''),[erreur,setErreur]=useState('');
 const [echeance,setEcheance]=useState<ReferenceEcheance>();
 const [compteCorrection,setCompteCorrection]=useState<string>();
 const [editionEtape,setEditionEtape]=useState<'montant'|'confirmation'|'options'|'libelle'|'affectation'>('montant'),[pageSources,setPageSources]=useState(0);
 const [limiteRepartition,setLimiteRepartition]=useState(5);
 const [preuves,setPreuves]=useState(false),[plus,setPlus]=useState(false);
 const [annuler,setAnnuler]=useState(false);
 const [choisirSource,setChoisirSource]=useState(false),[source,setSource]=useState<ReferenceEcheance>(),[horsPlan,setHorsPlan]=useState(false),[avance,setAvance]=useState((v?.affectations||[]).filter(a=>!a.lien).length>1);
 const demain=()=>{const d=dateLocale(jourISO());d.setDate(d.getDate()+1);return jourISO(d);};
 const [debut,setDebut]=useState(demain),[frequence,setFrequence]=useState('Ponctuel'),[nouvelleCharge,setNouvelleCharge]=useState<string>(),[selection,setSelection]=useState<string[]>([]);
 const {proposer,confirmation,proposerProgramme,enAttente}=useValidationFinanciere();
 const tenter=(fn:()=>void)=>{try{fn();setErreur('');}catch(e){setErreur((e as Error).message);}};
 const precedent=v?.correctionDe?(mini?root.programmes.operations.find(o=>o.id===v.correctionDe)?.montant:root.validations.find(x=>x.id===v.correctionDe)?.montantReel):undefined;
 const corrigeable=!store.contexteRevision&&!!v&&(!!operation||!!store.suiviFinancier.commandes.includes(v.id));
 const enregistrer=()=>tenter(()=>{
  if(!v)return;
  if(mini){proposerProgramme({id:uid(),programmeId:mini.id,type:'corriger_operation',operationId:id,montant:nombre(montant),dateISO:date,libelle,motif},onClose);}
  else proposer([{id:uid(),type:'corriger_paiement',validationId:id,compteId:compteCorrection,montant:nombre(montant),dateISO:date,libelle,motif,source,horsPlan,avancerSurplus:avance}],onClose);
 });
 const prevoir=()=>tenter(()=>{
  if(!v)return;const chargeId=uid(),charge={id:chargeId,libelle,montant:nombre(montant),type:'Variable' as const,periode:frequence,dateEffet:debut,dateDebut:debut,dateSpecifique:frequence==='Ponctuel'?debut:undefined,jourDuMois:frequence==='Mensuel'?Number(debut.slice(-2)):undefined};
  if(mini){const p=root.programmes.items.find(p=>p.id===mini.id)!;root.executerProgramme({id:uid(),programmeId:mini.id,type:'ligne',ligne:ligneDepuisF4(p,'charge',{...charge,origineImprevuId:id})});}else root.executerFinancier({id:uid(),type:'prevoir_depense',validationId:validation?.id,imprevuId:validation?undefined:historique?.id,charge});onClose();
 });
 const candidats=store.validations.filter(x=>!x.annulePar&&!x.annulationDe&&!x.programmeId&&x.libelle===v?.libelle&&x.date<debut&&(x.qualificationCourante||x.qualificationInitiale)?.origine!=='prevu'&&x.imprévu);
 const requalifier=()=>tenter(()=>{
  if(!nouvelleCharge||!selection.length)return;
  if(mini){root.executerProgramme({id:uid(),programmeId:mini.id,type:'requalifier_historique',operationIds:selection,ligneId:nouvelleCharge,plafond:nombre(montant),motif:'Requalification historique explicitement confirmée'});onClose();return;}
  root.executerFinanciers(selection.map(validationId=>({id:uid(),type:'requalifier_historique' as const,validationId,source:{type:'charge' as const,id:nouvelleCharge,dateISO:store.validations.find(x=>x.id===validationId)!.date},plafond:nombre(montant),motif:'Requalification des paiements sélectionnés, confirmée après création de la prévision'})));onClose();
 });
 const sources=choisirSource?enumererEcheances(store,date,date).filter(e=>e.reste>0):[];
 const affectations=v?.affectations||origine?.reference?.affectations||[];
 const esSource=echeance?(store.echeancesMini||enumererEcheances(store,echeance.dateISO,echeance.dateISO)).filter(e=>e.source.type===echeance.type&&e.source.id===echeance.id&&e.source.dateISO===echeance.dateISO):[];
 const ajuster=()=>{const c=origine?.source||store.charges.find(c=>c.origineImprevuId===id)&&{type:'charge' as const,id:store.charges.find(c=>c.origineImprevuId===id)!.id};if(c){const cible={type:c.type,id:c.id};onAjuster?onAjuster(cible):setAjustementOuvert(cible);}else setMode('ajuster');};
 useEffect(()=>{if(lancerAjustement)ajuster();},[]);
 const info=mode==='ajuster'?'Ce paiement est déjà enregistré. Vous pouvez corriger son écriture ou préparer une dépense future.':mode==='repartition'?'':mode==='edition'?'Vérifiez le montant, la date et le compte. L’ancienne saisie reste consultable.':mode==='prevoir'?'Cette prévision commence dans le futur. Les dépenses passées restent imprévues par défaut.':mode==='requalifier'?'Prévision créée. Le passé est conservé ; vous pouvez requalifier seulement les paiements choisis, sans changer le solde.':validation?'Paiement enregistré. Consultez son origine ou choisissez une action.':'Dépense historique déclarée. Son enregistrement ne modifie pas le solde.';
 return <><FeuilleGuidee icone="depense" cleContenu={id+'|'+mode+'|'+editionEtape} visible={visible&&!echeance&&!posteOuvert&&!ajustementOuvert&&!enAttente} onClose={onClose} onRetour={mode==='edition'&&editionEtape!=='montant'?()=>setEditionEtape(editionEtape==='confirmation'?'montant':'confirmation'):mode!=='lecture'&&mode!=='requalifier'?()=>setMode('lecture'):undefined} fixerEntete titre={mode==='ajuster'?'Ajuster la suite':mode==='repartition'?'Échéances réglées':mode==='edition'?'Modifier le paiement':mode==='prevoir'?'Prévoir cette dépense':mode==='requalifier'?'Prévision enregistrée':v?.libelle||'Paiement source'} valeur={mode==='edition'?(editionEtape==='confirmation'?formatMontant(nombre(montant)):''):v?formatMontant(v.montantReel):'Source à consulter'} unite="" explication={info}
  details={mode==='lecture'&&v?[{label:validation?'Payé le':'Date déclarée',valeur:formaterDate(v.date)},{label:'Qualification',valeur:origine?.statut==='depassement'?'Dépassement '+formatMontant(origine.depassement):origine?.statut==='hors_plan'?'Hors plan':origine?.statut==='a_qualifier'?'Référence historique à qualifier':'Prévu'}]:undefined}
  contenuApres={<View style={{gap:12}}>{erreur?<Message erreur texte={erreur}/>:null}{!v?<Text style={u.texte}>Ce paiement a été corrigé. Revenez à la composition pour consulter sa nouvelle version.</Text>:<>
   {mode==='repartition'?<>{affectations.slice(limiteRepartition-5,limiteRepartition).map(a=><Action secondaire key={a.source.id+'|'+a.source.dateISO} label={formaterDate(a.source.dateISO)+' · '+formatMontant(a.montant)+' réglés'} onPress={()=>setEcheance(a.source)}/>)}<>{limiteRepartition>5?<Action secondaire label="Échéances précédentes" onPress={()=>setLimiteRepartition(n=>n-5)}/>:null}</>{affectations.length>limiteRepartition?<Action secondaire label="Voir les échéances suivantes" onPress={()=>setLimiteRepartition(n=>n+5)}/>:null}</>:mode==='lecture'?<>
    {corrigeable?<Action label="Modifier le paiement" onPress={()=>{setEditionEtape('montant');setMode('edition');}}/>:<Text style={u.meta}>{store.contexteRevision?'Préparation du plan · les paiements réels se modifient depuis leur historique.':'Cette ancienne écriture n’a pas de preuve de débit suffisante pour une correction automatique du solde.'}</Text>}
    <MotifOperation id={id}/>
    <Action secondaire label="Ajuster cette dépense" onPress={ajuster}/>
    <Action secondaire label={plus?"Réduire les actions":"Plus d’actions sur ce paiement"} onPress={()=>setPlus(!plus)}/>{plus?<>
    <AccesListe lien cible={{operationId:id}}/><ObservationOperation id={id} libelle={v.libelle}/>{origine?.source?<Action secondaire label="Comprendre cette dépense" onPress={()=>{const c={type:origine.source!.type,id:origine.source!.id};onPoste?onPoste(c):setPosteOuvert(c);}}/>:null}
    {affectations.length?<Action secondaire label="Voir les échéances réglées" onPress={()=>{setLimiteRepartition(5);setMode('repartition');}}/>:null}

    <Action secondaire label="Voir la provenance et les corrections" onPress={()=>setPreuves(!preuves)}/>{preuves?<View style={{gap:8}}><Text style={u.texte}>Qualification initiale : {v.qualificationInitiale?.origine==='hors_plan'?'Hors plan':v.qualificationInitiale?.origine==='prevu'?'Prévu':'Référence initiale à qualifier'}</Text>{v.qualificationCourante?<Text style={u.texte}>Qualification actuelle décidée le {new Date(v.qualificationCourante.dateDecision).toLocaleString('fr-FR')}</Text>:null}{v.correctionDe?<Text style={u.texte}>Paiement précédent : {precedent===undefined?'Montant non disponible':formatMontant(precedent)} · la version précédente est conservée.</Text>:null}<Text style={u.meta}>Les références et décisions enregistrées constituent la trace disponible. Cette fiche n’ajoute aucun justificatif absent du projet.</Text></View>:null}

    {origine?.statut==='hors_plan'?<Action secondaire label="Prévoir à l’avenir" onPress={()=>setMode('prevoir')}/>:null}
    {store.charges.some(c=>c.origineImprevuId===id)?<Action secondaire label="Requalifier des paiements passés explicitement" onPress={()=>{setNouvelleCharge(store.charges.find(c=>c.origineImprevuId===id)!.id);setSelection([]);setMode('requalifier');}}/>:null}
    {!mini&&corrigeable?<Action secondaire label="Rattacher à une prévision" onPress={()=>{setEditionEtape('affectation');setMode('edition');setChoisirSource(true);}}/>:null}
    {corrigeable?<><Action secondaire label="Annuler ce paiement erroné" onPress={()=>setAnnuler(!annuler)}/>{annuler?<><Champ label="Motif de l’annulation du paiement" value={motif} onChange={setMotif}/><Action secondaire label="Confirmer l’annulation du paiement" onPress={()=>tenter(()=>{if(mini){root.executerProgramme({id:uid(),programmeId:mini.id,type:'annuler_operation',operationId:id,motif});onClose();}else proposer([{id:uid(),type:'annuler_paiement',validationId:id,motif}],onClose);})}/></>:null}</>:null}

    </>:null}
   </>:mode==='ajuster'?<>{corrigeable?<Action label="Modifier le paiement" onPress={()=>{setEditionEtape('montant');setMode('edition');}}/>:null}<Action secondaire label="Prévoir à l’avenir" onPress={()=>setMode('prevoir')}/></>:mode==='edition'?<>
    {editionEtape==='montant'?<><Champ label="Montant corrigé (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/><Champ label="Date du paiement (AAAA-MM-JJ)" value={date} onChange={setDate} date modeDate="reel"/><Action label="Vérifier cette correction" onPress={()=>{if(!Number.isFinite(nombre(montant))||nombre(montant)<=0||!dateValide(date)||date>jourISO()){setErreur('Précisez un montant positif et une date réelle valide.');return;}setErreur('');setEditionEtape('confirmation');}}/></>:null}
    {editionEtape==='confirmation'?<><Text style={u.texte}>Effet sur le solde suivi : {montant.trim()&&effetCorrectionGestion(store,v.montantReel,nombre(montant),'sortie',v.compteGestionId,compteCorrection??v.compteGestionId)!==undefined?formatMontant(effetCorrectionGestion(store,v.montantReel,nombre(montant),'sortie',v.compteGestionId,compteCorrection??v.compteGestionId)!):'Montant à compléter'}</Text><Champ label="Raison de la correction" value={motif} onChange={setMotif}/>{!mini?<CompteSelecteur value={compteCorrection} onChange={setCompteCorrection} defaut={v.compteGestionId} historiqueId={v.compteGestionId}/>:null}<LienFiche label="Autres précisions de la correction" detail="Libellé et rapprochement" onPress={()=>setEditionEtape('options')}/><Action label="Enregistrer la correction" onPress={enregistrer}/></>:null}
    {editionEtape==='options'?<><LienFiche label="Modifier le libellé de ce paiement" onPress={()=>setEditionEtape('libelle')}/>{!mini?<LienFiche label="Choisir l’affectation" onPress={()=>{setPageSources(0);setChoisirSource(true);setEditionEtape('affectation');}}/>:null}<Action label="Revenir à la vérification" onPress={()=>setEditionEtape('confirmation')}/></>:null}
    {editionEtape==='libelle'?<><Champ label="Motif de la dépense" value={libelle} onChange={setLibelle}/><Action label="Garder ce libellé" onPress={()=>setEditionEtape('confirmation')}/></>:null}
    {editionEtape==='affectation'&&!mini?<><Choix label="Hors plan : aucune prévision" actif={horsPlan} onPress={()=>{setHorsPlan(true);setSource(undefined);setAvance(false);}}/>{sources.slice(pageSources*3,pageSources*3+3).map(e=><Choix key={e.cle} label={e.libelle+' · '+e.source.type+' · '+formaterDate(e.dateInitialeISO)+' · reste '+formatMontant(e.reste)} actif={source?.id===e.source.id&&source.type===e.source.type} onPress={()=>{setSource(e.source);setHorsPlan(false);setAvance(false);}}/>)}{pageSources>0?<LienFiche label="Prévisions précédentes" onPress={()=>setPageSources(p=>p-1)}/>:null}{sources.length>(pageSources+1)*3?<LienFiche label="Autres prévisions" onPress={()=>setPageSources(p=>p+1)}/>:null}{!horsPlan&&(source?.type||v.typeSource)==='charge'&&!v.affectationBudget&&!store.charges.find(c=>c.id===(source?.id||v.chargeId))?.budget?<Choix label="Affecter le surplus aux prochaines échéances de cette charge" actif={avance} onPress={()=>setAvance(!avance)}/>:null}<Action label="Garder ce rapprochement" onPress={()=>setEditionEtape('confirmation')}/></>:null}
   </>:mode==='prevoir'?<>
    <Champ label="Libellé de la prévision" value={libelle} onChange={setLibelle}/><Champ label="Montant prévu (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/><Champ label="Première date (AAAA-MM-JJ)" value={debut} onChange={setDebut} date/>
    <View style={u.wrap}>{['Ponctuel','Tous les jours','Mensuel'].map(f=><Choix key={f} label={f} actif={frequence===f} onPress={()=>setFrequence(f)}/>)}</View><Action label="Créer la prévision future" onPress={prevoir}/>
   </>:<>
    <Action label="Conserver le passé comme imprévu et terminer" onPress={onClose}/>
    <Text style={u.section}>Requalification facultative</Text><Text style={u.meta}>Le plafond confirmé est {formatMontant(nombre(montant))} par occurrence datée. Plusieurs paiements du même jour partagent ce plafond.</Text>
    {candidats.map(x=><Choix key={x.id} label={formaterDate(x.date)+' · '+x.libelle+' · '+formatMontant(x.montantReel)} actif={selection.includes(x.id)} onPress={()=>setSelection(xs=>xs.includes(x.id)?xs.filter(id=>id!==x.id):[...xs,x.id])}/>)}
    {selection.length?<Text style={u.texte}>{selection.length} paiement(s) à requalifier. Leur montant sera rapproché du plafond ; un surplus éventuel restera un dépassement.</Text>:null}
    <Action secondaire label="Confirmer la requalification sélectionnée" disabled={!selection.length} onPress={requalifier}/>
   </>}
  </>}</View>}/>{ajustementOuvert?<EspaceExplication mode="ajuster" cible={ajustementOuvert} onClose={()=>setAjustementOuvert(undefined)}/>:null}{echeance?<BilanEcheances visible echeances={esSource} initialCle={esSource[0]?.cle} onClose={()=>setEcheance(undefined)}/>:null}{posteOuvert?<EspaceExplication mode="poste" cible={posteOuvert} onClose={()=>setPosteOuvert(undefined)}/>:null}{confirmation}</>;
}
