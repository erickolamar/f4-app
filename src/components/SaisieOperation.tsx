import {configurationEntreePourDate,datesEntreeProches} from '../domain/versionsFinancieres';
import CorrectionOperationMini from './CorrectionOperationMini';
import React,{useMemo,useRef,useState} from 'react';
import {View,Text,TextInput,ScrollView,TouchableOpacity,Keyboard} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {creerVueF4,ligneDepuisF4} from '../programmes/vueF4';
import {appliquerCommandeProgramme} from '../programmes/commands';
import {budgetProgramme,dateValide,jourISO,dateLocale,fondsProgramme} from '../programmes/finance';
import type {OperationProgramme,OccurrenceProgramme} from '../programmes/types';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import {Colors} from '../constants/theme';
import {analyserOperation,montantRaccourci,type NatureSaisie} from '../domain/saisieRapide';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import usePaiementIntelligent from './usePaiementIntelligent';
import useValidationFinanciere from './useValidationFinanciere';
import {getRaccourcis} from './suiviEngine';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';
import FichePaiement from './FichePaiement';
import FicheEncaissement from './FicheEncaissement';

const uid=()=> 'saisie-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
type ChoixPoste={id:string;libelle:string;montant:number;entreeId?:string;chargeId?:string};
type OperationMini=Omit<OperationProgramme,'id'|'programmeId'|'createdAt'>;

/** Une présentation commune, les commandes F4 et Mini existantes restent distinctes. */
export default function SaisieOperation({onClose,miniId,initialOccurrence}:{onClose?:()=>void;miniId?:string;initialOccurrence?:OccurrenceProgramme}){
 const contexte=useAppStore(),root=useAppStore.getState(),p=root.programmes.items.find(p=>p.id===(miniId||contexte.contexteMini?.id));
 const [erreur,setErreur]=useState(''),[info,setInfo]=useState(''),[nature,setNature]=useState<NatureSaisie>(initialOccurrence?.ligne.nature==='entree'?'entree':'sortie'),[prevue,setPrevue]=useState(false),[date,setDate]=useState(jourISO());
 const store=p?creerVueF4(root,p,setErreur,()=>{}):contexte;
 const [saisie,setSaisie]=useState(initialOccurrence?String(initialOccurrence.reste):''),[texte,setTexte]=useState(initialOccurrence?.ligne.libelle||''),[source,setSource]=useState<ChoixPoste>(),[certain,setCertain]=useState<boolean|null>(null),[soldee,setSoldee]=useState(false),[plus,setPlus]=useState(false),[historique,setHistorique]=useState(false),[page,setPage]=useState(0);
 const [dernierePrevision,setDernierePrevision]=useState<string>();
 const [pageHistorique,setPageHistorique]=useState(0);
 const [selection,setSelection]=useState<{id:string;facteur:number|null}>(),[selectionTexte,setSelectionTexte]=useState<{start:number;end:number}>(),[detail,setDetail]=useState<{type:'paiement'|'reception'|'mini';id:string}>();
 const numero=useRef(uid()),verrou=useRef(false),selectionPrete=useRef(true);
 const [decisionMini,setDecisionMini]=useState<{op:OperationMini;reste:number}>(),[choixAmbigus,setChoixAmbigus]=useState<OccurrenceProgramme[]>([]),[voirParts,setVoirParts]=useState(false),[pageParts,setPageParts]=useState(0),[versement,setVersement]=useState<{libelle:string;montant:number;dateISO:string;choix:{entreeId:string;occurrenceISO:string;reste:number}[]}>(),[doublon,setDoublon]=useState<(()=>void)>();
 const resultats=useResultatsFinanciers(),validation=useValidationFinanciere(false),paiement=usePaiementIntelligent();
 const aujourdHui=jourISO(),analyse=analyserOperation(texte,aujourdHui),montant=analyse.montant??Number(saisie.replace(/\s/g,'').replace(',','.'));
 const optionsMini=p?budgetProgramme(root.programmes,p).occurrences.filter(o=>o.ligne.nature===(nature==='entree'?'entree':'depense')&&o.reste>0):[];
 const raccourcis:ChoixPoste[]=useMemo(()=>nature==='sortie'?getRaccourcis({charges:store.charges,validations:store.validations.filter(v=>!!p||!v.programmeId),maxItems:30}).map(r=>({id:r.chargeId||r.libelle,libelle:r.libelle,montant:Math.abs(r.montantHabituel),chargeId:r.chargeId})):store.entrees.filter(e=>!e.dejaRecue&&e.periode!=='N/A').map(e=>configurationEntreePourDate(store,e,date)).map(e=>({id:e.id,entreeId:e.id,libelle:e.libelle,montant:e.montant})),[nature,contexte,p?.id,root,date]);
 const preparerSaisie=()=>{verrou.current=false;setErreur('');setInfo('');};
 const changerNature=(n:NatureSaisie)=>{preparerSaisie();setNature(n);setSource(undefined);setSelection(undefined);setCertain(null);setPage(0);};
 const terminer=(message='Opération enregistrée')=>{verrou.current=true;setInfo(message);setErreur('');setSaisie('');setTexte('');setSource(undefined);setSelection(undefined);setCertain(null);setSoldee(false);numero.current=uid();selectionPrete.current=true;Keyboard.dismiss();};
 const rapprocherTexte=()=>{
  const a=analyserOperation(texte,aujourdHui);if(a.erreur){setErreur(a.erreur);return;}
  if(a.montant!==undefined){setSaisie(String(a.montant));selectionPrete.current=true;setTexte(a.libelle);setSelection(undefined);}
  if(a.dateISO)setDate(a.dateISO);if(a.prevue)setPrevue(true);if(a.nature&&a.nature!==nature){setNature(a.nature);setSource(undefined);setSelection(undefined);setPage(0);}
 };
 const raccourci=(r:ChoixPoste)=>{preparerSaisie();const n=montantRaccourci(r.montant,Number(saisie.replace(/\s/g,'').replace(',','.'))||0,selection,r.id);setSaisie(String(n.montant));setSelection({id:r.id,facteur:n.facteur});setSource(r);setTexte(r.libelle);selectionPrete.current=true;if(r.entreeId)setCertain(store.entrees.find(e=>e.id===r.entreeId)?.certain!==false);};
 const envoyerMini=(op:OperationMini)=>{try{if(!p)return;setDecisionMini(undefined);setChoixAmbigus([]);validation.proposerProgramme({id:numero.current,programmeId:p.id,type:'operation',operation:op},()=>terminer());}catch(e){setErreur((e as Error).message);}};
 const miniOperation=(libelle:string,n:number,d:string,forcee?:OccurrenceProgramme)=>{
  const initiale=initialOccurrence&&initialOccurrence.ligne.nature===(nature==='entree'?'entree':'depense')&&initialOccurrence.ligne.libelle.trim().toLocaleLowerCase()===libelle.trim().toLocaleLowerCase()?initialOccurrence:undefined;
  const memes=optionsMini.filter(o=>o.ligne.libelle.trim().toLocaleLowerCase()===libelle.trim().toLocaleLowerCase()),ids=[...new Set(memes.map(o=>o.ligne.id))];
  if(!forcee&&!initiale&&ids.length>1){setChoixAmbigus(ids.map(id=>memes.find(o=>o.ligne.id===id)!));return;}
  const e=forcee||initiale||memes.find(o=>o.dateISO===d)||memes[0];
  const op:OperationMini={nature:nature==='entree'?'entree':'depense',libelle,montant:n,dateISO:d,compte:e?.ligne.payeur||'programme',ligneId:e?.ligne.id,occurrenceISO:e?.dateISO,soldeOccurrence:nature==='entree'&&soldee,imprevuOrigine:nature==='sortie'&&!e};
  if(nature==='sortie'&&e&&n!==e.reste){setDecisionMini({op,reste:e.reste});setVoirParts(false);setPageParts(0);}else envoyerMini(op);
 };
 const receptionsPossibles=(libelle:string,d:string)=>store.entrees.filter(e=>!e.dejaRecue&&e.periode!=='N/A'&&(source?.entreeId?e.id===source.entreeId:e.libelle.trim().toLocaleLowerCase()===libelle.trim().toLocaleLowerCase())).flatMap(e=>{
  return datesEntreeProches(store,e,d).map(occurrenceISO=>{const cfg=configurationEntreePourDate(store,e,occurrenceISO),reçus=(e.receptions||[]).filter(r=>r.occurrenceISO===occurrenceISO);return {entreeId:e.id,occurrenceISO,reste:reçus.some(r=>r.soldee)?0:Math.max(0,cfg.montant-reçus.reduce((n,r)=>n+r.montant,0))};}).filter(r=>r.reste>0).slice(0,1);
 });
 const recevoir=(libelle:string,n:number,d:string,r?:{entreeId:string;occurrenceISO:string})=>{setVersement(undefined);validation.proposer([{id:numero.current,type:'encaisser',libelle,montant:n,dateISO:d,entreeId:r?.entreeId,occurrenceISO:r?.occurrenceISO,soldeOccurrence:soldee}],()=>terminer('Entrée reçue enregistrée'));};
 const valider=()=>{try{
  if(verrou.current)return;setErreur('');Keyboard.dismiss();const a=analyserOperation(texte,aujourdHui),libelle=a.libelle.trim(),n=a.montant??Number(saisie.replace(/\s/g,'').replace(',','.')),d=a.dateISO||date;
  if(a.erreur)throw Error(a.erreur);if(!libelle||!Number.isFinite(n)||n<=0||n>1e12)throw Error('Précisez un montant positif et un libellé.');if(!dateValide(d))throw Error('Choisissez une date valide.');
  if((a.montant!==undefined&&a.montant!==Number(saisie.replace(/\s/g,'').replace(',','.')))||(a.nature&&a.nature!==nature)||a.prevue&&!prevue||d>aujourdHui&&!prevue||a.dateISO&&a.dateISO!==date){rapprocherTexte();if(d>aujourdHui)setPrevue(true);setDate(d);setInfo('Vérifiez le type et la date proposés, puis validez.');return;}
  if(prevue){
   if(d<aujourdHui)throw Error('Une nouvelle prévision doit commencer aujourd’hui ou plus tard.');if(nature==='entree'&&certain===null)throw Error('Précisez si cette entrée attendue est certaine ou incertaine.');
   const creer=()=>{try{
    if(p){if(d<p.debutISO||d>p.finISO)throw Error('La date doit appartenir au projet.');const rubrique=nature==='entree'?'entree':'charge';const configuration={planification:{etat:'a_integrer' as const},id:numero.current,libelle,montant:n,periode:'Ponctuel',type:'Variable',dateSpecifique:d,dateEffet:d,certain:certain!==false};validation.proposerProgramme({id:numero.current,programmeId:p.id,type:'ligne',ligne:{...ligneDepuisF4(p,rubrique,configuration),planification:{etat:'a_integrer'}}},()=>{setDernierePrevision(numero.current);terminer('Prévision ajoutée au calendrier · solde inchangé');});setDoublon(undefined);return;}
    else validation.proposer([{id:numero.current,type:'planifier',nature,libelle,montant:n,dateISO:d,certain:certain===true}],()=>{setDernierePrevision(numero.current);terminer('Prévision ajoutée au calendrier · solde inchangé');});
    setDoublon(undefined);
   }catch(e){setErreur((e as Error).message);}};
   const existe=p?optionsMini.some(o=>o.dateISO===d&&o.ligne.libelle.trim().toLocaleLowerCase()===libelle.toLocaleLowerCase()):nature==='sortie'?resultats.plan.echeances.some(e=>e.dateISO===d&&e.libelle.trim().toLocaleLowerCase()===libelle.toLocaleLowerCase()):store.entrees.some(e=>e.libelle.trim().toLocaleLowerCase()===libelle.toLocaleLowerCase()&&(e.periode==='Ponctuel'?e.dateSpecifique?.slice(0,10)===d:e.periode==='Mensuel'&&e.jourDuMois===dateLocale(d).getDate()));
   if(existe)setDoublon(()=>creer);else creer();return;
  }
  if(d>aujourdHui)throw Error('Une opération réelle ne peut pas être dans le futur.');
  if(p){miniOperation(libelle,n,d);return;}
  if(nature==='sortie'){
   const e=source?.chargeId?resultats.plan.echeances.filter(e=>e.source.id===source.chargeId&&e.reste>0&&(e.dateISO>=d||e.paye>0)).sort((a,b)=>a.dateISO.localeCompare(b.dateISO))[0]:undefined;
   paiement.payer({id:numero.current,type:'payer',libelle,montant:n,dateISO:d,source:e?.source},()=>terminer('Dépense enregistrée'));return;
  }
  const r=receptionsPossibles(libelle,d);if(r.length>1)setVersement({libelle,montant:n,dateISO:d,choix:r});else recevoir(libelle,n,d,r[0]);
 }catch(e){setErreur((e as Error).message);}};
 const parts=useMemo(()=>{if(!p||!decisionMini||decisionMini.op.montant<=decisionMini.reste)return [];try{return appliquerCommandeProgramme(root,{id:numero.current,programmeId:p.id,type:'operation',operation:{...decisionMini.op,avancerSurplus:true}}).programmes?.operations.find(o=>o.id===numero.current)?.qualificationInitiale?.affectations||[];}catch{return [];}},[decisionMini,root,p?.id]);
 const operations=p?root.programmes.operations.filter(o=>o.programmeId===p.id&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id)).map(o=>({type:'mini' as const,id:o.id,date:o.dateISO,libelle:o.libelle,montant:o.nature==='entree'?o.montant:-o.montant})).sort((a,b)=>b.date.localeCompare(a.date)):[...store.validations.filter(v=>!v.annulePar&&!v.annulationDe).map(v=>({type:'paiement' as const,id:v.id,date:v.date,libelle:v.libelle,montant:-v.montantReel})),...store.suiviFinancier.encaissements.filter(e=>!e.annulePar&&!e.annulationDe).map(e=>({type:'reception' as const,id:e.id,date:e.dateISO,libelle:e.libelle,montant:e.montant}))].sort((a,b)=>b.date.localeCompare(a.date));
 if(detail?.type==='mini'&&p)return <CorrectionOperationMini id={detail.id} programmeId={p.id} onClose={()=>setDetail(undefined)}/>;
 if(detail?.type==='paiement')return <FichePaiement id={detail.id} onClose={()=>setDetail(undefined)}/>;
 if(detail?.type==='reception')return <FicheEncaissement id={detail.id} onClose={()=>setDetail(undefined)}/>;
 return <View nativeID="f4-saisie" style={{flex:1,minHeight:0,backgroundColor:Colors.canvas}}>
  {/* ergo mobile: défilement adapté au clavier natif et fermeture tactile. */}
  <ScrollView automaticallyAdjustKeyboardInsets keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:14,paddingBottom:32,maxWidth:700,width:'100%',alignSelf:'center'}}>
   <View style={u.ligne}>{onClose?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la saisie" onPress={onClose} style={{minHeight:48,minWidth:48,justifyContent:'center'}}><Text style={{fontSize:28,color:Colors.ink}}>‹</Text></TouchableOpacity>:null}<Text style={[u.section,{flex:1}]}>Saisir{p?' · '+p.titre:''}</Text><Text style={u.meta}>{formatMontant(p?fondsProgramme(root.programmes,p.id):store.soldeActuel)}</Text></View>
   <View style={u.wrap}><Choix label="Sortie" actif={nature==='sortie'} onPress={()=>changerNature('sortie')}/><Choix label="Entrée" actif={nature==='entree'} onPress={()=>changerNature('entree')}/><Choix label={nature==='entree'?'Reçue':'Effectuée'} actif={!prevue} onPress={()=>{preparerSaisie();setPrevue(false);if(date>aujourdHui)setDate(aujourdHui);}}/><Choix label="À prévoir" actif={prevue} onPress={()=>{preparerSaisie();setPrevue(true);if(date<aujourdHui)setDate(aujourdHui);}}/></View>
   {erreur||validation.erreur?<Message erreur texte={erreur||validation.erreur}/>:null}{info?<Text accessibilityLiveRegion="polite" style={u.texte}>{info}</Text>:null}
   <View><Text style={u.meta}>Montant · FCFA</Text><TextInput accessibilityLabel="Montant de l’opération (FCFA)" value={saisie} onChangeText={v=>{preparerSaisie();setSaisie(v.replace(/[^\d,.\s]/g,''));setSelection(undefined);selectionPrete.current=false;}} keyboardType="decimal-pad" inputMode="decimal" selectTextOnFocus selection={selectionTexte} onPressIn={()=>{if(selectionPrete.current&&saisie){selectionPrete.current=false;setSelectionTexte({start:0,end:saisie.length});requestAnimationFrame(()=>setSelectionTexte(undefined));}}} returnKeyType="done" onSubmitEditing={()=>Keyboard.dismiss()} placeholder="0" placeholderTextColor={Colors.inkMuted} style={[u.champ,{fontSize:34,lineHeight:44,minHeight:68}]}/></View>
   <Champ label="Libellé ou saisie rapide" value={texte} onChange={v=>{preparerSaisie();setTexte(v);setSource(undefined);setSelection(undefined);setCertain(null);}} placeholder={nature==='entree'?'salaire 150000':'3000 transport · payer 30000 demain'} onSubmit={rapprocherTexte}/>
   <DateProgramme label="Date de l’opération" value={date} onChange={d=>{preparerSaisie();setDate(d);if(d>aujourdHui)setPrevue(true);}} raccourcis={prevue?'prevision':'reel'}/>
   {prevue&&nature==='entree'?<View style={u.wrap}><Choix label="Entrée certaine" actif={certain===true} onPress={()=>{preparerSaisie();setCertain(true);}}/><Choix label="Entrée incertaine" actif={certain===false} onPress={()=>{preparerSaisie();setCertain(false);}}/></View>:null}
   <Action label={prevue?'Ajouter la prévision':nature==='entree'?'Enregistrer l’entrée reçue':'Enregistrer la dépense'} disabled={!texte.trim()||!Number.isFinite(montant)||montant<=0} onPress={valider}/>
   <View style={{gap:8}}>{raccourcis.slice(page*3,page*3+3).map(r=><TouchableOpacity key={r.id} accessibilityRole="button" accessibilityLabel={'Raccourci '+r.libelle} onPress={()=>raccourci(r)} style={[u.carte,{minHeight:48,padding:12,flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8}]}><Text style={[u.texte,{flexGrow:1,flexShrink:1,minWidth:140}]}>{r.libelle}</Text><Text style={u.meta}>{formatMontant(r.montant)}</Text>{selection?.id===r.id&&selection.facteur!==null?<Text testID="f4-raccourci-facteur" style={{fontSize:16,color:Colors.accent}}>×{selection.facteur}</Text>:null}</TouchableOpacity>)}{page>0?<LienFiche label="Raccourcis précédents" onPress={()=>setPage(n=>n-1)}/>:null}{raccourcis.length>(page+1)*3?<LienFiche label="Autres raccourcis" onPress={()=>setPage(n=>n+1)}/>:null}</View>
   {dernierePrevision&&[...store.charges,...store.entrees].some(c=>c.id===dernierePrevision&&c.planification?.etat==='a_integrer')?<LienFiche label="Comprendre et intégrer cette prévision au plan" onPress={()=>store.integrerPrevision(dernierePrevision)}/>:null}
   <LienFiche label="Plus d’options de saisie" onPress={()=>setPlus(!plus)}/>{plus?<><Text style={u.meta}>{source?'Rapprochement proposé : '+source.libelle:'Une réalisation est rapprochée du poste identifiable portant le même libellé. Aucun poste récurrent n’est imposé.'}</Text>{nature==='entree'&&!prevue?<Choix label="Le versement est définitivement terminé" actif={soldee} onPress={()=>setSoldee(!soldee)}/>:null}<LienFiche label="Voir les dernières opérations" onPress={()=>setHistorique(!historique)}/>{historique?operations.slice(pageHistorique*3,pageHistorique*3+3).map(o=><LienFiche key={o.type+'|'+o.id} label={o.libelle} detail={formaterDate(o.date)+' · '+formatMontant(o.montant)} onPress={()=>setDetail({type:o.type,id:o.id})}/>):null}{historique&&pageHistorique>0?<LienFiche label="Opérations précédentes" onPress={()=>setPageHistorique(n=>n-1)}/>:null}{historique&&operations.length>(pageHistorique+1)*3?<LienFiche label="Voir les opérations suivantes" onPress={()=>setPageHistorique(n=>n+1)}/>:null}</>:null}
   <LienFiche label="Masquer le clavier" onPress={()=>Keyboard.dismiss()}/>
  </ScrollView>
  <FicheInfo visible={!!doublon} onClose={()=>setDoublon(undefined)} titre="Une prévision existe déjà" valeur="" unite="" explication="Ce libellé est déjà prévu à cette date. Choisissez si vous souhaitez une ligne supplémentaire." contenuApres={<View style={{gap:12}}><Action label="Conserver la prévision existante" onPress={()=>{setDoublon(undefined);terminer('Prévision existante conservée · aucune duplication');}}/><LienFiche label="Ajouter une prévision distincte" onPress={()=>doublon?.()}/></View>}/>
  <FicheInfo visible={!!versement} onClose={()=>setVersement(undefined)} titre="Quelle entrée avez-vous reçue ?" valeur="" unite="" explication="Ces prévisions portent le même nom." contenuApres={<View>{versement?.choix.map(r=><LienFiche key={r.entreeId} label={store.entrees.find(e=>e.id===r.entreeId)?.libelle||'Entrée prévue'} detail={formaterDate(r.occurrenceISO)+' · '+formatMontant(r.reste)} onPress={()=>versement&&recevoir(versement.libelle,versement.montant,versement.dateISO,r)}/>)}</View>}/>
  <FicheInfo visible={!!decisionMini||choixAmbigus.length>0} onClose={()=>{setDecisionMini(undefined);setChoixAmbigus([]);}} onRetour={voirParts?()=>setVoirParts(false):undefined} titre={voirParts?'Répartition de l’avance':choixAmbigus.length?'Quel poste avez-vous payé ?':decisionMini&&decisionMini.op.montant<decisionMini.reste?'Paiement partiel ou exception ?':'Dépassement ou avance ?'} valeur={formatMontant(decisionMini?.op.montant||montant||0)} unite="" explication="" contenuApres={<View style={{gap:12}}>{choixAmbigus.map(o=><LienFiche key={o.ligne.id} label={o.ligne.libelle} detail={formaterDate(o.dateISO)} onPress={()=>miniOperation(texte,montant,date,o)}/>)}{decisionMini?voirParts?<>{parts.slice(pageParts*5,pageParts*5+5).map(a=><Text key={a.source.dateISO} style={u.texte}>{formaterDate(a.source.dateISO)} · {formatMontant(a.montant)}</Text>)}{pageParts>0?<LienFiche label="Échéances précédentes de l’avance" onPress={()=>setPageParts(n=>n-1)}/>:null}{parts.length>(pageParts+1)*5?<LienFiche label="Échéances suivantes de l’avance" onPress={()=>setPageParts(n=>n+1)}/>:null}</>:decisionMini.op.montant<decisionMini.reste?<><Action label="Enregistrer le paiement partiel" onPress={()=>envoyerMini({...decisionMini.op,soldeOccurrence:false})}/><LienFiche label="Le reste n’est plus dû : confirmer l’économie" onPress={()=>envoyerMini({...decisionMini.op,soldeOccurrence:true})}/></>:<><Action label="Dépassement réel" onPress={()=>envoyerMini(decisionMini.op)}/>{parts.length>1?<><LienFiche label="Avance sur les prochaines échéances" onPress={()=>envoyerMini({...decisionMini.op,avancerSurplus:true})}/><LienFiche label="Voir la répartition de l’avance" onPress={()=>setVoirParts(true)}/></>:null}</>:null}</View>}/>
  {validation.confirmation}{paiement.confirmation}
 </View>;
}
