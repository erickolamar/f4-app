import React,{useEffect,useMemo,useState} from 'react';
import {View,Text} from 'react-native';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {cibleConfig,type ModificationPlan} from '../domain/ajustements';
import type {CibleAjustement} from '../domain/exploration';
import {ficheDepense} from '../domain/ficheDepense';
import {jourISO,programmePourSource} from '../programmes/finance';
import {useProgrammesNavigation} from '../programmes/navigation';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';

type Outil='montant'|'pourcentage'|'moyenne'|'maximum'|'exception'|'exclusion'|'decaler'|'fractionner';
const labels:Record<Outil,string>={montant:'Revoir le montant',pourcentage:'Réduire en pourcentage',moyenne:'Utiliser ma moyenne observée',maximum:'Utiliser mon maximum observé',exception:'Prévoir une période différente',exclusion:'Suspendre une période',decaler:'Décaler une échéance',fractionner:'Fractionner une échéance'};
const nombre=(s:string)=>Number(s.replace(/\s/g,'').replace(',','.'));

/** Présentation ciblée ; les essais passent tous par le même moteur et le même brouillon. */
export default function AjustementSpecifique({cible,periode,visible,onClose,onRapport,onComplet}:{cible:CibleAjustement;periode?:{debutISO:string;finISO:string};visible:boolean;onClose:()=>void;onRapport:(id:string)=>void;onComplet:()=>void}){
 const h=usePlanAjustement(),nav=useProgrammesNavigation(),p=h.plan,cfg=cibleConfig(h.vueReelle,cible);
 const [etape,setEtape]=useState<'outils'|'edition'|'impact'>('outils'),[outil,setOutil]=useState<Outil>('montant'),[plus,setPlus]=useState(false),[details,setDetails]=useState(false);
 const [val,setVal]=useState(''),[taux,setTaux]=useState(''),[debut,setDebut]=useState(jourISO()),[fin,setFin]=useState(''),[nouvelleDate,setNouvelleDate]=useState(''),[montantFraction,setMontantFraction]=useState(''),[motif,setMotif]=useState(''),[accord,setAccord]=useState(false),[erreur,setErreur]=useState('');
 useEffect(()=>{h.commencer({mode:'specifique',cibleInitiale:cible});},[]);
 const futur=h.simulation?.resultats.plan.echeances.filter(e=>e.source.type===cible.type&&e.source.id===cible.id&&e.reste>0&&e.paye===0&&(!cible.dateISO||e.source.dateISO===cible.dateISO))||[];
 const [dateCible,setDateCible]=useState(cible.dateISO||'');
 const e=futur.find(e=>e.source.dateISO===dateCible)||futur[0];
 const hist=useMemo(()=>{try{return ficheDepense(h.vueReelle,cible,periode?.debutISO||jourISO().slice(0,8)+'01',periode?.finISO||jourISO());}catch{return undefined;}},[h.vueReelle,cible.id,periode?.debutISO,periode?.finISO]);
 const variable=cible.type==='besoin'||cfg?.type==='Variable',reguliere=cible.type==='charge'&&!cfg?.echelonne&&cfg?.periode!=='Ponctuel';
 const eligibles:Outil[]=[...(hist?.moyenne!==null&&hist?.moyenne!==undefined?['moyenne','maximum'] as Outil[]:[]),...(variable?['montant','pourcentage'] as Outil[]:[]),...(reguliere?['exception','exclusion'] as Outil[]:[]),'decaler','fractionner',...(!variable?['montant','pourcentage'] as Outil[]:[])];
 const choisir=(o:Outil)=>{setOutil(o);setVal(String(o==='moyenne'?hist?.moyenne:o==='maximum'?hist?.maximum:e?.reste??cfg?.montant??0));setTaux('');setDebut(e?.source.dateISO||p?.debutISO||jourISO());setFin(p?.finISO||jourISO());setNouvelleDate(e?.dateISO||jourISO());setMontantFraction(String(Math.floor((e?.reste||0)/2)));setMotif('');setAccord(false);setErreur('');setEtape('edition');};
 const ajouter=()=>{try{
  if(!p||!e)throw Error('Aucune échéance future sans paiement n’est disponible. Les restes déjà payés se gèrent dans leur fiche.');
  const n=outil==='pourcentage'?Math.round(e.reste*(1-nombre(taux)/100)):nombre(val);
  if(outil==='pourcentage'&&(!taux.trim()||!Number.isFinite(nombre(taux))||nombre(taux)<0||nombre(taux)>100))throw Error('Précisez un pourcentage de 0 à 100.');
  if(['montant','moyenne','maximum','exception'].includes(outil)&&!val.trim())throw Error('Précisez un montant.');
  if(!Number.isFinite(n)||n<0)throw Error('Montant invalide.');
  if((!variable&&['montant','pourcentage','moyenne','maximum','exception'].includes(outil)||['decaler','fractionner','exclusion'].includes(outil))&&!accord)throw Error('Confirmez que cette modification respecte vos obligations.');
  const lie=programmePourSource(h.vueReelle.programmes,e.source.type,e.source.id,e.source.dateISO);
  if(lie&&!h.vueReelle.contexteMini){nav.ouvrir(lie.id);return;}
  const m:ModificationPlan={id:'essai-'+Date.now().toString(36),cible:{...cible,dateISO:e.source.dateISO},libelle:cfg?.libelle||e.libelle,montant:n,motif:motif.trim()||labels[outil]};
  if(outil==='exclusion'||outil==='exception'||reguliere&&!cible.dateISO&&['montant','pourcentage','moyenne','maximum'].includes(outil)){
   m.cible={...cible,dateISO:undefined};m.regle={conserverPlanning:true,type:outil==='exclusion'?'exclusion':'exception',debutISO:debut,finISO:fin,sansObligation:accord};
  }else if(outil==='decaler'){m.montant=e.reste;m.nouvelleDateISO=nouvelleDate;}
  else if(outil==='fractionner'){const a=nombre(montantFraction);m.montant=e.reste;m.fractions=[{dateISO:e.dateISO,montant:a},{dateISO:nouvelleDate,montant:e.reste-a}];}
  h.ajouter(m);setErreur('');setEtape('impact');
 }catch(ex){setErreur((ex as Error).message);}};
 const rep=h.simulation?.rapport,calendrier=['decaler','fractionner'].includes(outil);
 return <FicheInfo visible={visible} onClose={onClose} onRetour={etape!=='outils'?()=>{setEtape('outils');setDetails(false);}:undefined} cleContenu={etape+'|'+outil+'|'+plus} titre={etape==='outils'?'Ajuster cette dépense':etape==='impact'?'Effet de mon essai':labels[outil]} natureValeur="texte" valeur={cfg?.libelle||'Poste à vérifier'} unite="" explication={etape==='impact'?'Essai enregistré dans le brouillon. Vos finances réelles sont inchangées.':''} contenuAvant={<Text style={u.meta}>{p?.titre||'Mon F4'} · jusqu’au {p?formaterDate(p.finISO):'…'}{p?.mode!=='specifique'?' · programme en cours':''}</Text>} contenuApres={<View style={{gap:12}}>
 {erreur||h.erreur?<Message erreur texte={erreur||h.erreur}/>:null}{h.erreur?<Action secondaire label="Actualiser le départ du plan" onPress={()=>{try{h.actualiser();}catch(e){setErreur((e as Error).message);}}}/>:null}
 {etape==='outils'?<>
  <Text style={u.meta}>{p&&!futur.length?'Ce poste n’a plus d’échéance future sans paiement à modifier. Gérez les restes déjà payés dans leur fiche.':'Choisissez une mesure. Les obligations déjà payées restent conservées.'}</Text>
  {(futur.length?eligibles:[]).slice(0,plus?eligibles.length:2).map(o=><LienFiche key={o} label={labels[o]} onPress={()=>choisir(o)}/>)}
  {futur.length?<LienFiche label={plus?'Réduire les outils':'Autres outils pour ce poste'} onPress={()=>setPlus(!plus)}/>:null}<LienFiche label="Élargir au programme complet" onPress={()=>{try{h.elargir();onComplet();}catch(e){setErreur((e as Error).message);}}}/>
 </>:etape==='edition'?<>
  {calendrier?<><Text style={u.meta}>Échéance du {e?formaterDate(e.dateISO):'…'} · {formatMontant(e?.reste||0)}</Text>{futur.length>1?<LienFiche label="Choisir une autre échéance" onPress={()=>setDetails(!details)}/>:null}{details?futur.slice(0,5).map(x=><LienFiche key={x.cle} label={formaterDate(x.dateISO)} onPress={()=>{setDateCible(x.source.dateISO);setDetails(false);}}/>):null}</>:null}
  {outil==='pourcentage'?<Champ label="Réduction en pourcentage" value={taux} onChange={setTaux} clavier="decimal-pad"/>:!calendrier&&outil!=='exclusion'?<Champ label="Nouveau montant envisagé (FCFA)" value={val} onChange={setVal} clavier="decimal-pad"/>:null}
  {outil==='moyenne'||outil==='maximum'?<Text style={u.meta}>{hist?.comparables} occurrence(s) réglée(s) et comparable(s), du {hist?formaterDate(hist.du):''} au {hist?formaterDate(hist.au):''}. Ce montant reste modifiable.</Text>:null}
  {calendrier?<>{outil==='fractionner'?<Champ label="Première fraction (FCFA)" value={montantFraction} onChange={setMontantFraction} clavier="decimal-pad"/>:null}<Champ label={outil==='fractionner'?'Date de la seconde fraction':'Date envisagée'} value={nouvelleDate} onChange={setNouvelleDate} date/></>:null}
  {!calendrier&&reguliere&&!cible.dateISO||outil==='exception'||outil==='exclusion'?<><Champ label="Début de la mesure" value={debut} onChange={setDebut} date/><Champ label="Fin de la mesure" value={fin} onChange={setFin} date/></>:null}
  {(!variable||calendrier||outil==='exclusion')?<Choix label={outil==='exclusion'?'Aucune obligation ne reste due aux dates suspendues':'Cette modification est autorisée pour cette obligation'} actif={accord} onPress={()=>setAccord(!accord)}/>:null}
  <LienFiche label="Ajouter une raison personnelle" onPress={()=>setDetails(!details)}/>{details?<Champ label="Raison de cette mesure" value={motif} onChange={setMotif}/>:null}
  <Action label="Tester cette mesure" onPress={ajouter}/>
 </>:<>
  <Text style={u.section}>Manque maximal : {formatMontant(rep?.avant.manque||0)} → {formatMontant(rep?.apres.manque||0)}</Text>
  <Text style={u.texte}>{rep?.apres.premierRisque?'Difficulté restante le '+formaterDate(rep.apres.premierRisque):rep?.conclusion}</Text>
  <Action label="Examiner et terminer cet ajustement" onPress={()=>p&&onRapport(p.id)}/>
  <LienFiche label="Voir les autres effets de la simulation" onPress={()=>setDetails(!details)}/>{details?<><Text style={u.texte}>ISF : {rep?.avant.isf===null?'Non calculable':rep?.avant.isf?.toFixed(1)+' %'} → {rep?.apres.isf===null?'Non calculable':rep?.apres.isf?.toFixed(1)+' %'}</Text><Text style={u.meta}>{calendrier?'Un report ou un fractionnement conserve la somme due ; il ne crée pas d’économie.':'La réduction reste une prévision. Seule l’exécution réelle pourra confirmer une économie.'}</Text></>:null}
  <LienFiche label="Préparer une autre mesure" onPress={()=>{setEtape('outils');setDetails(false);}}/>
 </>}
 </View>}/>;
}
