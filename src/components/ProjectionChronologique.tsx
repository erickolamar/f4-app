import {AccesListe} from './ListeDepenses';
import React,{useMemo,useState} from 'react';
import {Text,View} from 'react-native';
import {chronologieProjection} from '../domain/chronologie';
import {fenetreExploration,type FluxExplication} from '../domain/exploration';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {dateValide} from '../programmes/finance';
import {Action,Message,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import {FenetreChronologie,FiltreChronologie,GroupeChronologie,LigneChronologie} from './ChronologieFinanciere';
import {FiltreFiche,LienFiche,type FiltrePeriode} from './NavigationFiche';
import FicheInfo from './FicheInfo';

export default function ProjectionChronologique({visible,flux,soldes,initial,debutISO,finISO,dateInitiale,fluxInitial,archive=false,simulation=false,onClose,onComprendre,onEcheance,onProgramme,onAjuster}:{visible:boolean;flux:FluxExplication[];soldes:[string,number][];initial:number;debutISO:string;finISO:string;dateInitiale?:string;fluxInitial?:string;archive?:boolean;simulation?:boolean;onClose:()=>void;onComprendre:()=>void;onEcheance:(cle:string)=>void;onProgramme:(id:string)=>void;onAjuster:(f:FluxExplication)=>void}){
 const [ecran,setEcran]=useState<'liste'|'periode'|'detail'|'options'>(fluxInitial&&flux.some(f=>f.cle===fluxInitial)?'detail':'liste'),[filtre,setFiltre]=useState<FiltrePeriode>(dateInitiale?'jour':'periode'),[reference,setReference]=useState(dateInitiale||debutISO),[debut,setDebut]=useState(debutISO),[fin,setFin]=useState(finISO),[limite,setLimite]=useState(14),[selection,setSelection]=useState<(FluxExplication&{soldeApres:number|null})|undefined>(()=>fluxInitial?chronologieProjection(flux,soldes,initial).flatMap(j=>j.lignes).find(l=>l.cle===fluxInitial):undefined),[erreur,setErreur]=useState(''),[plus,setPlus]=useState(false);
 const jours=useMemo(()=>chronologieProjection(flux,soldes,initial),[flux,soldes,initial]);
 const b=filtre==='periode'?{debutISO:debut<debutISO?debutISO:debut,finISO:fin>finISO?finISO:fin}:fenetreExploration(filtre,reference,{referenceISO:debutISO,finISO});
 const selectionJours=jours.filter(j=>j.dateISO>=b.debutISO&&j.dateISO<=b.finISO),affiches=selectionJours.filter((j,i)=>j.lignes.length||i===0||i===selectionJours.length-1);
 if(!visible)return null;
 if(ecran==='liste')return <FenetreChronologie titre="Prévision du futur" testID="f4-projection-chronologique" onClose={onClose} filtre={<FiltreChronologie label={formaterDate(b.debutISO)+' → '+formaterDate(b.finISO)} detail={(archive?'Rapport figé · ':simulation?'Simulation · ':'')+'Jour · Semaine · Mois · Période'} onPress={()=>setEcran('periode')}/>}>
  {affiches.slice(0,limite).map(j=><GroupeChronologie key={j.dateISO} dateISO={j.dateISO} montant={j.variation} solde={j.soldeFinal}>
   {j.lignes.map(f=><LigneChronologie cible={!archive&&f.sens==='sortie'?f.source:undefined} key={f.cle} libelle={f.libelle} categorie={f.categorie} montant={f.montant} sens={f.sens} solde={f.soldeApres} detail={[f.categorie!==f.libelle?f.categorie:'','Prévu'].filter(Boolean).join(' · ')} onPress={()=>{setSelection(f);setPlus(false);setEcran('detail');}}/>)}
   {!j.lignes.length?<Text style={[u.meta,{padding:12}]}>Aucun mouvement prévu ce jour.</Text>:null}
  </GroupeChronologie>)}
  {!affiches.length?<Text style={u.texte}>Aucun jour de projection dans cette période.</Text>:null}
  {affiches.length>limite?<LienFiche label="Voir les jours suivants" onPress={()=>setLimite(n=>n+14)}/>:null}
  <LienFiche label="Comprendre la projection" detail="Composition, hypothèses et échéances déjà couvertes" onPress={onComprendre}/>
  <LienFiche label="Comment lire ces soldes ?" onPress={()=>setEcran('options')}/>
 </FenetreChronologie>;
 return <FicheInfo visible onClose={onClose} onRetour={()=>fluxInitial&&ecran==='detail'?onClose():setEcran('liste')} cleContenu={'projection|'+ecran+'|'+selection?.cle} titre={ecran==='periode'?'Quelle période afficher ?':ecran==='detail'?selection?.libelle||'Mouvement prévu':'Lire la projection'} valeur={ecran==='detail'&&selection?formatMontant(selection.montant):''} unite="" explication={ecran==='detail'&&selection?formaterDate(selection.dateISO)+' · '+(selection.sens==='entree'?'Entrée prévue':'Sortie prévue'):''} contenuApres={<View style={{gap:12}}>
  {ecran==='periode'?<><FiltreFiche valeur={filtre} onChange={setFiltre}/>{filtre==='periode'?<><DateProgramme label="Début de la période affichée" value={debut} minISO={debutISO} maxISO={finISO} onChange={setDebut}/><DateProgramme label="Fin de la période affichée" value={fin} minISO={debutISO} maxISO={finISO} onChange={setFin}/></>:<DateProgramme label="Date à consulter" value={reference} minISO={debutISO} maxISO={finISO} onChange={setReference}/>}<Text style={u.meta}>Ce filtre change la vue. La période du diagnostic reste inchangée.</Text>{erreur?<Message erreur texte={erreur}/>:null}<Action label="Afficher cette période" onPress={()=>{if(!dateValide(b.debutISO)||!dateValide(b.finISO)||b.debutISO>b.finISO||reference<debutISO||reference>finISO||filtre==='periode'&&(debut<debutISO||fin>finISO)){setErreur('Choisissez des dates comprises dans la période du diagnostic.');return;}setErreur('');setLimite(14);setEcran('liste');}}/></>:null}
  {ecran==='detail'&&selection?<>
   {selection.soldeApres!==null?<Text style={u.texte}>Solde après ce mouvement : {formatMontant(selection.soldeApres)}</Text>:null}
   {!archive&&selection.cleEcheance?<Action label="Voir l’échéance et ses actions" onPress={()=>onEcheance(selection.cleEcheance!)}/>:!archive&&selection.source?.type==='programme'?<Action label="Ouvrir la Mini F4" onPress={()=>onProgramme(selection.source!.id)}/>:null}
   {!archive&&selection.source&&['charge','besoin','engagement'].includes(selection.source.type)?<AccesListe lien cible={{source:selection.source as any}}/>:null}
   {!archive&&selection.source&&['charge','besoin','engagement'].includes(selection.source.type)?<Action secondaire label="Ajuster cette dépense" onPress={()=>onAjuster(selection)}/>:null}
   <LienFiche label="Pourquoi ce montant ?" onPress={()=>setPlus(!plus)}/>
   {plus?<><Text style={u.texte}>{selection.explication}</Text><Text style={u.meta}>{selection.categorie} · Ordre indicatif dans la journée, sans horaire déclaré.{archive?' Rapport conservé, sans modification des finances actuelles.':''}</Text>{!archive&&!['charge','besoin','engagement'].includes(selection.source?.type||'')?<LienFiche label="Tester un ajustement" onPress={()=>onAjuster(selection)}/>:null}</>:null}
  </>:null}
  {ecran==='options'?<><Text style={u.texte}>Chaque bandeau montre la variation prévue et le solde en fin de journée calculés par le diagnostic F4.</Text><Text style={u.texte}>Les soldes entre les lignes suivent l’ordre du moteur, sans horaire déclaré. Ils sont masqués si les mouvements ne suffisent pas à expliquer exactement le solde du jour.</Text><LienFiche label="Voir la composition et les hypothèses" onPress={onComprendre}/></>:null}
 </View>}/>;
}
