import FicheBudget from './FicheBudget';
import {configurationChargePourDate} from '../domain/echeances';
import {bornesBudget,type ChargeBudget} from '../domain/budgets';
import {optionsAjustement,type OutilAjustement} from '../domain/optionsAjustement';
import {parametrerDepense} from '../domain/revisionNavigation';
import DateFinIntelligente from './DateFinIntelligente';
import {calculerResultats} from '../domain/resultats';
import RegleDepenseGuidee,{type RegleDepenseDraft} from './RegleDepenseGuidee';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {chercherDateAdmissible} from '../domain/programmeAjustement';
import React,{useEffect,useMemo,useState,useRef} from 'react';
import {View,Text} from 'react-native';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {cibleConfig,type ModificationPlan,type MesuresAjustement} from '../domain/ajustements';
import type {CibleAjustement} from '../domain/exploration';
import {ficheDepense} from '../domain/ficheDepense';
import {jourISO,programmePourSource} from '../programmes/finance';
import {useProgrammesNavigation} from '../programmes/navigation';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FeuilleGuidee';
import {ActionCorrection,OptionCorrection} from './ModaleCorrection';

export type {OutilAjustement} from '../domain/optionsAjustement';
type Outil=OutilAjustement;
const labels:Record<Outil,string>={remplacement:'Remplacer temporairement',supprimer:'Supprimer une prévision',montant:'Réduire le montant',pourcentage:'Réduire en pourcentage',moyenne:'Utiliser ma moyenne observée',maximum:'Utiliser mon maximum observé',exception:'Prévoir une période différente',exclusion:'Suspendre une période',decaler:'Décaler une échéance',fractionner:'Fractionner une échéance',dateSure:'Trouver une date favorable',durable:'Réviser durablement ce poste'};
const nombre=(s:string)=>Number(s.replace(/\s/g,'').replace(',','.'));

/** Présentation ciblée ; les essais passent tous par le même moteur et le même brouillon. */
export default function AjustementSpecifique(props:React.ComponentProps<typeof AjustementSpecifiqueClassique>){
 const s=useAppStore(),c=props.cible.type==='charge'?configurationChargePourDate(s,props.cible.id,props.cible.dateISO||jourISO()):undefined;
 if(c?.budget&&!s.contexteMini)return <FicheBudget intention='ajuster' chargeId={c.id} periode={bornesBudget(c as ChargeBudget,props.cible.dateISO||jourISO())} visible={props.visible} onClose={props.onClose}/>;
 return <AjustementSpecifiqueClassique {...props}/>;
}
function AjustementSpecifiqueClassique({cible,periode,visible,onClose,onRapport,onComplet,onRetourProgramme,onResultat,mesureId,outilInitial}:{outilInitial?:OutilAjustement;cible:CibleAjustement;mesureId?:string;periode?:{debutISO:string;finISO:string};visible:boolean;onClose:()=>void;onRapport:(id:string)=>void;onComplet:()=>void;onRetourProgramme?:()=>void;onResultat?:()=>void}){
 const api=useRacineF4();
 const h=usePlanAjustement(),nav=useProgrammesNavigation(),p=h.plan,cfg=cibleConfig(h.vueReelle,cible);
 const existante=p?.modifications.find(m=>m.id===mesureId);
 const controle=useRef<AbortController|null>(null);
 const [frequenceDurable,setFrequenceDurable]=useState(''),[jourDurable,setJourDurable]=useState(''),[optionsDurables,setOptionsDurables]=useState(false);
 const [regleOuverte,setRegleOuverte]=useState(false);
 const [portee,setPortee]=useState<'echeance'|'periode'>('echeance'),[groupeOutils,setGroupeOutils]=useState<'calendrier'|'montants'|'regles'>();
 const finirEssai=()=>{if(onResultat)onResultat();else setEtape('impact');};
 const [avantEssai,setAvantEssai]=useState<MesuresAjustement>();
 const [recherche,setRecherche]=useState<Awaited<ReturnType<typeof chercherDateAdmissible>>>(),[rechercheEtat,setRechercheEtat]=useState(''),[enRecherche,setEnRecherche]=useState(false);
 useEffect(()=>()=>controle.current?.abort(),[]);
 useEffect(()=>{if(!visible){controle.current?.abort();setEnRecherche(false);}},[visible]);
 const [etape,setEtape]=useState<'outils'|'edition'|'impact'>('outils'),[outil,setOutil]=useState<Outil>('montant'),[plus,setPlus]=useState(false),[details,setDetails]=useState(false);
 const [val,setVal]=useState(''),[taux,setTaux]=useState(''),[debut,setDebut]=useState(jourISO()),[fin,setFin]=useState(''),[nouvelleDate,setNouvelleDate]=useState(''),[montantFraction,setMontantFraction]=useState(''),[motif,setMotif]=useState(''),[accord,setAccord]=useState(false),[erreur,setErreur]=useState('');
 useEffect(()=>{h.commencer({mode:'specifique',cibleInitiale:cible});},[]);
 const echeancesReelles=useMemo(()=>existante?calculerResultats(h.vueReelle,p?.finISO||jourISO(),p?.debutISO||jourISO()).plan.echeances:[],[h.vueReelle,existante?.id,p?.debutISO,p?.finISO]);
 const futur=(existante?echeancesReelles: h.simulation?.resultats.plan.echeances)?.filter(e=>e.source.type===cible.type&&e.source.id===cible.id&&e.reste>0&&e.paye===0&&(!cible.dateISO||e.source.dateISO===cible.dateISO))||[];
 const [choixReports,setChoixReports]=useState(false),[reports,setReports]=useState<string[]>([]);
 const [pageEcheances,setPageEcheances]=useState(0);
 const [dateCible,setDateCible]=useState(cible.dateISO||'');
 const e=futur.find(e=>e.source.dateISO===dateCible)||futur[0];
 const hist=useMemo(()=>{try{return ficheDepense(h.vueReelle,cible,periode?.debutISO||jourISO().slice(0,8)+'01',periode?.finISO||jourISO());}catch{return undefined;}},[h.vueReelle,cible.id,periode?.debutISO,periode?.finISO]);
 const variable=cible.type==='besoin'||cfg?.type==='Variable',reguliere=cible.type==='charge'&&!cfg?.echelonne&&cfg?.periode!=='Ponctuel';
 const capacites=optionsAjustement(cible,cfg,futur,jourISO(),hist?.comparables||0),eligibles=capacites.outils;
 const consultation=()=>{parametrerDepense(cible,h.vueReelle.contexteMini?.id||'personnel');onClose();};
 const annulerRecherche=()=>{controle.current?.abort();setEnRecherche(false);setRecherche(undefined);setRechercheEtat('');};
 const choisir=(o:Outil)=>{annulerRecherche();setAvantEssai(h.simulation?.rapport.apres||p?.avant);setOutil(o);setPortee('echeance');setReports([]);setChoixReports(false);setOptionsDurables(false);setFrequenceDurable(cfg?.periode||'');setJourDurable(String(cfg?.jourDuMois||1));setPageEcheances(0);setRecherche(undefined);setRechercheEtat('');setVal(String(o==='moyenne'?hist?.moyenne:o==='maximum'?hist?.maximum:e?.reste??cfg?.montant??0));setTaux('');setDebut(o==='dateSure'?p?.debutISO||jourISO():e?.source.dateISO||p?.debutISO||jourISO());setFin(p?.finISO||jourISO());setNouvelleDate(e?.dateISO||jourISO());setMontantFraction(String(Math.floor((e?.reste||0)/2)));setMotif('');setAccord(false);setErreur('');setRegleOuverte(o==='exception'||o==='exclusion'||o==='remplacement');setEtape('edition');};
 useEffect(()=>{if(outilInitial&&!existante&&p&&cfg){if(outilInitial==='durable'||outilInitial==='remplacement')consultation();else if(eligibles.includes(outilInitial))choisir(outilInitial);}},[outilInitial,!!p,!!cfg]);
 const ajouter=()=>{try{
  if(!p||!e)throw Error('Aucune échéance future sans paiement n’est disponible. Les restes déjà payés se gèrent dans leur fiche.');
  if(outil==='supprimer'&&e.statut==='impayee')throw Error('Cette somme est déjà due. Choisissez un report ou consultez son paiement.');
  const n=outil==='supprimer'?0:outil==='pourcentage'?Math.round(e.reste*(1-nombre(taux)/100)):nombre(val);
  if(outil==='pourcentage'&&(!taux.trim()||!Number.isFinite(nombre(taux))||nombre(taux)<0||nombre(taux)>100))throw Error('Précisez un pourcentage de 0 à 100.');
  if(['montant','moyenne','maximum','exception','durable'].includes(outil)&&!val.trim())throw Error('Précisez un montant.');
  if(!Number.isFinite(n)||n<0)throw Error('Montant invalide.');
  if((!variable&&['montant','pourcentage','moyenne','maximum','exception','durable'].includes(outil)||['decaler','dateSure','fractionner','exclusion','supprimer'].includes(outil))&&!accord)throw Error('Confirmez que cette modification respecte vos obligations.');
  const lie=programmePourSource(h.vueReelle.programmes,e.source.type,e.source.id,e.source.dateISO);
  if(lie&&!h.vueReelle.contexteMini){nav.ouvrir(lie.id);return;}
  const m:ModificationPlan={id:existante?.id||'essai-'+Date.now().toString(36),cible:{...cible,dateISO:e.source.dateISO},libelle:cfg?.libelle||e.libelle,montant:n,motif:motif.trim()||labels[outil]};
  if(outil==='dateSure'){if(!recherche)throw Error('Recherchez d’abord une date favorable.');h.ajouter(recherche.modification);finirEssai();return;}
  if(outil==='supprimer'&&portee==='periode'){m.cible={...cible,dateISO:undefined};m.durable={dateEffet:debut};}
  else if(outil==='durable'){m.cible={...cible,dateISO:undefined};m.durable={dateEffet:debut,periode:frequenceDurable||undefined,jourDuMois:frequenceDurable==='Mensuel'?Number(jourDurable):undefined};}
  else if(outil==='exclusion'||outil==='exception'||reguliere&&portee==='periode'&&['montant','pourcentage','moyenne','maximum'].includes(outil)){
   m.cible={...cible,dateISO:undefined};m.regle={type:outil==='exclusion'?'exclusion':'exception',debutISO:debut,finISO:fin,sansObligation:accord,conserverPlanning:true};
  }else if(outil==='decaler'){
   if(reports.length){
    const selections=(h.simulation?.resultats.plan.echeances||[]).filter(x=>x.source.type===cible.type&&x.source.id===cible.id&&reports.includes(x.source.dateISO)&&x.reste>0&&x.paye===0);
    if(selections.length!==reports.length)throw Error('Les échéances ont changé. Choisissez à nouveau les dates à décaler.');
    h.ajouter(selections.map((x,index)=>({...m,id:index===0?m.id:m.id+'-'+index,cible:{...cible,dateISO:x.source.dateISO},montant:x.reste,nouvelleDateISO:nouvelleDate})));
    finirEssai();return;
   }
   m.montant=e.reste;m.nouvelleDateISO=nouvelleDate;
  }
  else if(outil==='fractionner'){const a=nombre(montantFraction);m.montant=e.reste;m.fractions=[{dateISO:e.dateISO,montant:a},{dateISO:nouvelleDate,montant:e.reste-a}];}
  h.ajouter(m);setErreur('');finirEssai();
 }catch(ex){setErreur((ex as Error).message);}};
 useEffect(()=>{if(!existante)return;const o:Outil=existante.regle?.type==='exclusion'?'exclusion':existante.regle?.remplacement?'remplacement':existante.regle?'exception':existante.fractions?'fractionner':existante.nouvelleDateISO?'decaler':existante.durable?'durable':'montant';choisir(o);setVal(String(existante.montant));setDateCible(existante.cible.dateISO||'');setNouvelleDate(existante.nouvelleDateISO||e?.dateISO||jourISO());setMotif(existante.motif);setAccord(true);if(existante.regle){setDebut(existante.regle.debutISO);setFin(existante.regle.finISO);}if(existante.durable)setDebut(existante.durable.dateEffet);if(existante.fractions)setMontantFraction(String(existante.fractions[0].montant));},[mesureId]);
 const rechercher=async()=>{if(!p)return;controle.current?.abort();const c=new AbortController();controle.current=c;setEnRecherche(true);setRecherche(undefined);setRechercheEtat('Recherche en cours…');try{const r=await chercherDateAdmissible(api.getState(),p,{...cible,dateISO:e?.source.dateISO},{debutISO:debut,finISO:fin,autorise:accord,signal:c.signal,onProgress:n=>setRechercheEtat(n+' dates vérifiées')});if(!c.signal.aborted){setRecherche(r);setRechercheEtat(r?'Première date favorable : '+formaterDate(r.dateISO)+(r.risquesRestants?' · d’autres difficultés restent à traiter.':'. Aucun nouveau jour difficile.'):'Aucune date favorable dans cette période. Essayez une réduction ou un fractionnement.');}}catch(e){if(!c.signal.aborted)setRechercheEtat((e as Error).message);}finally{if(!c.signal.aborted)setEnRecherche(false);}};
 const reduction=['montant','pourcentage','moyenne','maximum'].includes(outil);
 const rep=h.simulation?.rapport,calendrier=['decaler','dateSure','fractionner'].includes(outil);
 // L’essai reste dans le plan commun ; les dates et montants locaux ne sont pas des paiements.
 const testerRegle=(d:RegleDepenseDraft)=>{
  if(!p||!e)throw Error('Aucune échéance future sans paiement n’est disponible.');
  const lie=programmePourSource(h.vueReelle.programmes,e.source.type,e.source.id,e.source.dateISO);
  if(lie&&!h.vueReelle.contexteMini){nav.ouvrir(lie.id);return;}
  const base=existante?.id||'essai-'+Date.now().toString(36);
  const tranches=outil==='exclusion'?[{id:base,jours:'Tous les jours' as const,montant:0}]:d.tranches;
  h.ajouter(tranches.map((t,index)=>({
   id:index===0?base:base+'-'+index,cible:{...cible,dateISO:undefined},libelle:cfg?.libelle||e.libelle,
   montant:t.montant,motif:d.motif.trim()||labels[outil],
   regle:{remplacement:d.remplacement,type:outil==='exclusion'?'exclusion' as const:'exception' as const,debutISO:d.dateDebut,finISO:d.dateFin,jours:t.jours,sansObligation:d.sansObligation,conserverPlanning:!d.remplacement}
  })));

  setRegleOuverte(false);setErreur('');setDetails(false);finirEssai();
 };
 if(visible&&regleOuverte)return <RegleDepenseGuidee periodeHabituelle={cfg?.periode} joursDisponibles={capacites.joursDisponibles} remplacement={outil==='remplacement'} nature={outil==='exclusion'?'exclusion':'exception'} contexte="ajustement" libelle={cfg?.libelle||'Ma dépense'} montantInitial={existante?.montant??e?.reste??cfg?.montant??0} minISO={p?.debutISO} maxISO={p?.finISO} initial={{remplacement:existante?.regle?.remplacement,dateDebut:debut,dateFin:fin,sansObligation:!!existante?.regle?.sansObligation,tranches:existante?.regle?.type==='exception'?[{id:existante.id,jours:'Tous les jours',montant:existante.montant}]:[]}} obligation={!variable} onValider={testerRegle} onClose={()=>{setRegleOuverte(false);setEtape('outils');}} onReporter={()=>{setRegleOuverte(false);choisir('decaler');}}/>;

 const reportables=(h.simulation?.resultats.plan.echeances||[]).filter(x=>x.source.type===cible.type&&x.source.id===cible.id&&x.reste>0&&x.paye===0);
 const courants:Outil[]=capacites.courants;
 const familles={calendrier:['dateSure','fractionner'],montants:['pourcentage','moyenne','maximum'],regles:['exception']} as const;
 return <FicheInfo compact={etape==='outils'} pied={etape==='edition'?<ActionCorrection label={outil==='dateSure'&&!recherche?'Chercher la première date favorable':'Voir l’effet'} icone="simulation" disabled={enRecherche} onPress={outil==='dateSure'&&!recherche?rechercher:ajouter}/>:undefined} visible={visible} onClose={onClose} onRetour={etape!=='outils'?()=>{annulerRecherche();setEtape('outils');setDetails(false);}:undefined} cleContenu={etape+'|'+outil+'|'+plus} titre={etape==='outils'?'Ajuster cette dépense':etape==='impact'?'Effet de mon essai':labels[outil]} natureValeur="texte" valeur={cfg?.libelle||'Poste à vérifier'} unite="" explication={etape==='impact'?'Essai enregistré dans le brouillon. Vos finances réelles sont inchangées.':''} contenuAvant={<Text style={u.meta}>{p?.titre||'Mon F4'} · jusqu’au {p?formaterDate(p.finISO):'…'}</Text>} contenuApres={<View style={{gap:12}}>
 {erreur||h.erreur?<Message erreur texte={erreur||h.erreur}/>:null}{h.erreur?<><LienFiche label="Revoir les mesures du programme" onPress={()=>{h.elargir();onComplet();}}/><Action secondaire label="Actualiser le départ du plan" onPress={()=>{try{h.actualiser();}catch(e){setErreur((e as Error).message);}}}/></>:null}
 {etape==='outils'?<>
  <Text style={u.meta}>{p&&!futur.length?'Ce poste n’a plus d’échéance future sans paiement à modifier. Gérez les restes déjà payés dans leur fiche.':'Choisissez ce que vous souhaitez changer. Les paiements enregistrés sont conservés.'}</Text>
  {futur.length&&!plus?courants.map(o=><OptionCorrection key={o} label={labels[o]} detail={o==='montant'?'Prévoir un montant moins élevé':o==='decaler'?'Payer à une autre date':'Ne rien prévoir sur certaines dates'} icone={o==='decaler'?'calendrier':o==='exclusion'?'historique':'ajustement'} onPress={()=>choisir(o)}/>):null}
  {futur.length&&plus&&!groupeOutils?<><OptionCorrection label="Réorganiser le paiement" detail="Fractionnement ou date favorable" icone="calendrier" onPress={()=>setGroupeOutils('calendrier')}/>{familles.montants.some(o=>eligibles.includes(o))?<OptionCorrection label="Comparer et réduire" detail="Pourcentage, moyenne ou maximum observé" icone="calcul" onPress={()=>setGroupeOutils('montants')}/>:null}{reguliere?<OptionCorrection label="Adapter les règles du poste" detail="Adapter une période sans changer le rythme" icone="reglage" onPress={()=>setGroupeOutils('regles')}/>:null}</>:null}
  {plus&&groupeOutils?familles[groupeOutils].filter(o=>eligibles.includes(o)).map(o=><OptionCorrection key={o} label={labels[o]} icone="ajustement" onPress={()=>choisir(o)}/>):null}
  {futur.length?<LienFiche label={plus?'Revenir aux choix courants':'Autres possibilités'} onPress={()=>{setPlus(!plus);setGroupeOutils(undefined);}}/>:null}
  {plus&&groupeOutils==='regles'?<LienFiche label="Paramétrage complet dans la Consultation" onPress={consultation}/>:null}
  {plus&&groupeOutils==='regles'?<LienFiche label="Élargir au programme complet" onPress={()=>{try{h.elargir();onComplet();}catch(e){setErreur((e as Error).message);}}}/>:null}
 </>:etape==='edition'?<>
  {outil==='supprimer'?<View style={{gap:12}}>
   <Text style={u.texte}>Cette action retire uniquement les montants encore prévus. Confirmez que rien ne restera dû.</Text>
   {reguliere&&!h.vueReelle.contexteMini?<><Choix label="Cette échéance" actif={portee==='echeance'} onPress={()=>setPortee('echeance')}/><Choix label="Les échéances futures" actif={portee==='periode'} onPress={()=>setPortee('periode')}/>{portee==='periode'?<Champ label="Retirer à partir du" value={debut} onChange={setDebut} date/>:null}</>:null}
   <Choix label="Je confirme qu’aucune obligation ne restera due" actif={accord} onPress={()=>setAccord(!accord)}/>
  </View>:null}
  {calendrier||reduction&&portee==='echeance'?<><Text style={u.meta}>Échéance du {e?formaterDate(e.dateISO):'…'} · {formatMontant(e?.reste||0)}</Text>{futur.length>1?<LienFiche label="Choisir une autre échéance" onPress={()=>setDetails(!details)}/>:null}{details?futur.slice(pageEcheances*5,pageEcheances*5+5).map(x=><LienFiche key={x.cle} label={formaterDate(x.dateISO)} onPress={()=>{annulerRecherche();setDateCible(x.source.dateISO);setVal(String(x.reste));setMontantFraction(String(Math.floor(x.reste/2)));setRecherche(undefined);setDetails(false);}}/>):null}</>:null}
  {details&&(calendrier||reduction)&&pageEcheances>0?<LienFiche label="Échéances précédentes" onPress={()=>setPageEcheances(n=>n-1)}/>:null}{details&&calendrier&&futur.length>(pageEcheances+1)*5?<LienFiche label="Échéances suivantes" onPress={()=>setPageEcheances(n=>n+1)}/>:null}
  {outil==='pourcentage'?<Champ label="Réduction en pourcentage" value={taux} onChange={setTaux} clavier="decimal-pad"/>:!calendrier&&outil!=='exclusion'&&outil!=='supprimer'?<Champ zoneId="ajustement.montant" label="Nouveau montant envisagé (FCFA)" value={val} onChange={setVal} clavier="decimal-pad"/>:null}
  {outil==='moyenne'||outil==='maximum'?<Text style={u.meta}>{hist?.comparables} occurrence(s) réglée(s) et comparable(s), du {hist?formaterDate(hist.du):''} au {hist?formaterDate(hist.au):''}. Ce montant reste modifiable.</Text>:null}
  {calendrier&&outil!=='dateSure'?<>{outil==='fractionner'?<Champ zoneId="ajustement.fraction" label="Première fraction (FCFA)" value={montantFraction} onChange={setMontantFraction} clavier="decimal-pad"/>:null}<Champ label={outil==='fractionner'?'Date de la seconde fraction':'Date envisagée'} value={nouvelleDate} onChange={setNouvelleDate} date/></>:null}
  {outil==='dateSure'||outil!=='durable'&&(!calendrier&&reguliere&&portee==='periode'||outil==='exception'||outil==='exclusion')?<><Champ label="Début de la mesure" value={debut} onChange={v=>{setDebut(v);setRecherche(undefined);controle.current?.abort();setEnRecherche(false);}} date/><Champ label="Fin de la mesure" value={fin} onChange={v=>{setFin(v);setRecherche(undefined);controle.current?.abort();setEnRecherche(false);}} date/></>:null}
  {reduction&&reguliere?<LienFiche label={portee==='echeance'?'Appliquer sur une période':'Limiter à cette échéance'} onPress={()=>setPortee(portee==='echeance'?'periode':'echeance')}/>:null}
  {outil==='decaler'&&reguliere?<>
   <LienFiche label={reports.length>1?reports.length+' échéances à décaler':'Décaler plusieurs échéances'} onPress={()=>{setPageEcheances(0);setChoixReports(!choixReports);}}/>
   {choixReports?<View style={{gap:8}}>
    {reportables.slice(pageEcheances*3,pageEcheances*3+3).map(x=><Choix
     key={x.cle}
     label={formaterDate(x.source.dateISO)+' · '+formatMontant(x.reste)}
     actif={reports.includes(x.source.dateISO)}
     onPress={()=>setReports(ds=>ds.includes(x.source.dateISO)?ds.filter(d=>d!==x.source.dateISO):[...ds,x.source.dateISO])}
    />)}
    {reportables.length>(pageEcheances+1)*3?<LienFiche label="Échéances suivantes" onPress={()=>setPageEcheances(n=>n+1)}/>:null}
    {pageEcheances>0?<LienFiche label="Échéances précédentes" onPress={()=>setPageEcheances(n=>n-1)}/>:null}
    <Action label="Garder les échéances choisies" onPress={()=>{if(reports.length===1)setDateCible(reports[0]);setChoixReports(false);}}/>
   </View>:null}
  </>:null}
  {outil==='decaler'&&p?<DateFinIntelligente debutISO={p.debutISO} finISO={p.finISO} onChoisir={setNouvelleDate}/>:null}
  {outil==='durable'?<><Champ label="Date d’effet durable" value={debut} onChange={v=>{setDebut(v);setRecherche(undefined);controle.current?.abort();setEnRecherche(false);}} date/><LienFiche label="Fréquence et échéance de la nouvelle habitude" onPress={()=>setOptionsDurables(!optionsDurables)}/>{optionsDurables?<>{['Tous les jours','Lun-Ven','Sam-Dim','Mensuel'].map(f=><Choix key={f} label={f} actif={frequenceDurable===f} onPress={()=>setFrequenceDurable(f)}/>)}{frequenceDurable==='Mensuel'?<Champ label="Jour mensuel de la nouvelle habitude" value={jourDurable} onChange={setJourDurable} clavier="number-pad"/>:null}</>:null}</>:null}
  {(outil!=='supprimer'&&(!variable||calendrier||outil==='exclusion'))?<Choix label={outil==='exclusion'?'Cette dépense ne sera pas due pendant cette période':'Je peux modifier cette dépense'} actif={accord} onPress={()=>{annulerRecherche();setAccord(!accord);}}/>:null}
  <LienFiche label="Ajouter une raison personnelle" onPress={()=>setDetails(!details)}/>{details?<Champ label="Raison de cette mesure" value={motif} onChange={setMotif}/>:null}
  {outil==='dateSure'?<>{enRecherche?<LienFiche label="Annuler la recherche" onPress={annulerRecherche}/>:null}{rechercheEtat?<Text style={u.texte}>{rechercheEtat}</Text>:null}</>:null}
 </>:<>
  <Text style={u.section}>{(avantEssai?.manque||rep?.avant.manque||rep?.apres.manque)?'Manque maximal : '+formatMontant(avantEssai?.manque??rep?.avant.manque??0)+' → '+formatMontant(rep?.apres.manque||0):calendrier?'Montant dû conservé · calendrier modifié':'Réduction envisagée : '+formatMontant((avantEssai?.depenses??rep?.avant.depenses??0)-(rep?.apres.depenses||0))}</Text>
  <Text style={u.texte}>{rep?.apres.premierRisque?'Difficulté restante le '+formaterDate(rep.apres.premierRisque):rep?.conclusion}</Text>
  <Action label={p?.mode==='complet'?"Revenir à mon défi":"Examiner et terminer cet ajustement"} onPress={()=>p?.mode==='complet'&&onRetourProgramme?onRetourProgramme():p&&onRapport(p.id)}/>
  <LienFiche label="Voir les autres effets de la simulation" onPress={()=>setDetails(!details)}/>{details?<><Text style={u.texte}>ISF : {rep?.avant.isf===null?'Non calculable':rep?.avant.isf?.toFixed(1)+' %'} → {rep?.apres.isf===null?'Non calculable':rep?.apres.isf?.toFixed(1)+' %'}</Text><Text style={u.meta}>{calendrier?'Un report ou un fractionnement conserve la somme due ; il ne crée pas d’économie.':'La réduction reste une prévision. Seule l’exécution réelle pourra confirmer une économie.'}</Text></>:null}
  <LienFiche label="Préparer une autre mesure" onPress={()=>{annulerRecherche();setEtape('outils');setDetails(false);}}/>
 </>}
 </View>}/>;
}
