import DateFinIntelligente from './DateFinIntelligente';
import React,{useState} from 'react';
import {Text,View} from 'react-native';
import type {TrancheHebdo} from '../store/useAppStore';
import {jourISO} from '../programmes/finance';
import DateProgramme from '../programmes/DateProgramme';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import FicheInfo from './FeuilleGuidee';
import {ActionCorrection} from './ModaleCorrection';
import {LienFiche} from './NavigationFiche';

export type RegleDepenseDraft={remplacement?:{periode:string;jourDuMois?:number};dateDebut:string;dateFin:string;tranches:TrancheHebdo[];recurrentAnnuel:boolean;sansObligation:boolean;motif:string};
type Etape='frequence'|'dates'|'montant'|'jours'|'resume'|'options'|'raison'|'supprimer'|'supprimerRegle';
const jours:TrancheHebdo['jours'][]=['Lun-Ven','Sam-Dim','Tous les jours','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const couverts=(j:TrancheHebdo['jours'])=>j==='Tous les jours'?[0,1,2,3,4,5,6]:j==='Lun-Ven'?[1,2,3,4,5]:j==='Sam-Dim'?[0,6]:[['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'].indexOf(j)];
const id=()=> 'tranche-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
const nombre=(s:string)=>Number(s.replace(/\s/g,'').replace(',','.'));

/** Une seule question par écran ; aucun changement financier avant le callback final. */
export default function RegleDepenseGuidee({nature,contexte='configuration',libelle,initial,montantInitial,joursInitiaux='Tous les jours',remplacement=false,minISO,maxISO,obligation=false,periodeHabituelle,joursDisponibles=true,onValider,onClose,onReporter,onSupprimer}:{
 periodeHabituelle?:string;joursDisponibles?:boolean;remplacement?:boolean;nature:'exception'|'exclusion'|'tranches';contexte?:'configuration'|'ajustement';libelle:string;initial?:Partial<RegleDepenseDraft>;
 montantInitial:number;joursInitiaux?:TrancheHebdo['jours'];minISO?:string;maxISO?:string;obligation?:boolean;
 onValider:(d:RegleDepenseDraft)=>void;onClose:()=>void;onReporter?:()=>void;onSupprimer?:()=>void;
}){
 const ajustement=contexte==='ajustement',exclusion=nature==='exclusion',tranchesSeules=nature==='tranches';
 const [d,setD]=useState<RegleDepenseDraft>({dateDebut:minISO||jourISO(),dateFin:maxISO||minISO||jourISO(),tranches:[],recurrentAnnuel:false,sansObligation:false,motif:'',...initial});
 const [etape,setEtape]=useState<Etape>(remplacement?'frequence':tranchesSeules?(d.tranches.length?'resume':'montant'):'dates');
 const [montant,setMontant]=useState(String(montantInitial)),[groupe,setGroupe]=useState<TrancheHebdo['jours']>(joursInitiaux),[edition,setEdition]=useState<string>(),[pageJours,setPageJours]=useState(0),[pageTranches,setPageTranches]=useState(0),[erreur,setErreur]=useState('');
 const aller=(e:Etape)=>{setErreur('');setEtape(e);};
 const retour=()=>aller(etape==='jours'?'montant':etape==='options'||etape==='raison'||etape==='supprimer'||etape==='supprimerRegle'?'resume':etape==='montant'&&d.tranches.length?'resume':tranchesSeules?'resume':'dates');
 const editer=(t?:TrancheHebdo)=>{setEdition(t?.id);setMontant(String(t?.montant??montantInitial));setGroupe(t?.jours||joursInitiaux);aller('montant');};
 const [autresFrequences,setAutresFrequences]=useState(false);
 const datesSuivantes=()=>{
  const valide=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  if(!valide(d.dateDebut)||!valide(d.dateFin)||d.dateFin<d.dateDebut){setErreur('Choisissez une fin égale ou postérieure au début.');return;}
  if(minISO&&d.dateDebut<minISO||maxISO&&d.dateFin>maxISO){setErreur('Restez dans la période analysée : du '+formaterDate(minISO||d.dateDebut)+' au '+formaterDate(maxISO||d.dateFin)+'.');return;}
  aller(exclusion||d.tranches.length?'resume':'montant');
 };
 const garderMontant=()=>{
  const n=nombre(montant);if(!montant.trim()||!Number.isFinite(n)||n<0){setErreur('Saisissez un montant égal ou supérieur à zéro.');return;}
  const autres=d.tranches.filter(t=>t.id!==edition);
  if(autres.some(t=>couverts(t.jours).some(j=>couverts(groupe).includes(j)))){setErreur('Ces jours ont déjà un montant. Modifiez le groupe existant ou choisissez d’autres jours.');return;}
  const t={id:edition||id(),jours:groupe,montant:n};
  setD({...d,tranches:edition?d.tranches.map(x=>x.id===edition?t:x):[...d.tranches,t]});setPageTranches(0);aller('resume');
 };
 const valider=()=>{try{
  if(!exclusion&&!tranchesSeules&&!d.tranches.length)throw Error('Précisez le montant de cette période.');
  if((exclusion||obligation)&&!d.sansObligation)throw Error(exclusion?'Confirmez qu’aucune obligation ne reste due. Sinon, choisissez un report.':'Confirmez que le changement de montant est autorisé.');
  onValider(d);
 }catch(e){setErreur((e as Error).message);}};
 const titre=etape==='frequence'?'Quel rythme temporaire ?':etape==='dates'?'Sur quelle période ?':etape==='montant'?'Quel montant prévoir ?':etape==='jours'?'Pour quels jours ?':etape==='options'?'Une situation récurrente ?':etape==='raison'?'Votre raison, si utile':etape==='supprimer'?'Retirer ce montant ?':etape==='supprimerRegle'?'Retirer cette règle ?':exclusion?'Vérifier la suspension':tranchesSeules?'Vos montants par jour':'Vérifier l’exception';
 const principale=etape==='dates'?{label:'Continuer',onPress:datesSuivantes}:etape==='montant'?{label:'Vérifier ce montant',onPress:garderMontant}:etape==='resume'?{label:ajustement?'Voir l’effet':tranchesSeules?'Valider ces montants':exclusion?'Valider cette exclusion':'Valider cette exception',onPress:valider}:undefined;
 return <FicheInfo pied={principale?<ActionCorrection label={principale.label} icone={ajustement?'simulation':'valider'} onPress={principale.onPress} disabled={etape==='resume'&&!exclusion&&!tranchesSeules&&!d.tranches.length}/>:undefined} visible onClose={onClose} onRetour={remplacement&&etape==='dates'?()=>aller('frequence'):etape!=='frequence'&&etape!=='dates'&&!(tranchesSeules&&etape==='montant'&&!d.tranches.length)?(tranchesSeules&&etape==='resume'?onClose:retour):undefined} cleContenu={'regle|'+etape+'|'+pageJours+'|'+pageTranches} titre={titre} valeur="" unite="" explication="" contenuAvant={<Text style={u.meta}>{libelle} · {etape==='dates'?'1 · Dates':etape==='montant'?'2 · Montant':etape==='resume'?'Dernière étape · Vérifier':'Réglage à la demande'}</Text>} contenuApres={<View testID="f4-regle-guidee" style={{gap:12}}>
  {erreur?<Message erreur texte={erreur}/>:null}
  {etape==='frequence'?<>
   <Text style={u.texte}>Quel rythme appliquer pendant cette période ?</Text>
   {(autresFrequences?['Lun-Ven','Sam-Dim']:['Tous les jours','Hebdomadaire','Mensuel']).map(periode=><Choix key={periode} label={periode} actif={d.remplacement?.periode===periode} onPress={()=>setD({...d,remplacement:{periode,jourDuMois:periode==='Mensuel'?1:undefined}})}/>)}
   {d.remplacement?.periode==='Mensuel'?<Champ label="Jour du mois (1 à 31)" value={String(d.remplacement.jourDuMois||'')} onChange={jour=>setD({...d,remplacement:{periode:'Mensuel',jourDuMois:Number(jour)}})} clavier="number-pad"/>:null}
   <LienFiche label={autresFrequences?'Fréquences courantes':'Autres fréquences'} onPress={()=>setAutresFrequences(!autresFrequences)}/>
   <Action label="Continuer avec cette fréquence" onPress={()=>{if(!d.remplacement){setErreur('Choisissez une fréquence.');return;}const jour=d.remplacement.jourDuMois;if(d.remplacement.periode==='Mensuel'&&(!Number.isInteger(jour)||jour!<1||jour!>31)){setErreur('Choisissez un jour de 1 à 31.');return;}aller('dates');}}/>
  </>:null}
  {etape==='frequence'?null:etape==='dates'?<>
   <Text style={u.texte}>{exclusion?'Choisissez les dates où cette dépense ne sera réellement pas due.':'Choisissez les dates où le montant habituel sera différent.'}</Text>
   <DateProgramme label="Début de la mesure" value={d.dateDebut} onChange={v=>setD({...d,dateDebut:v})} minISO={minISO} maxISO={maxISO}/>
   <DateProgramme label="Fin de la mesure" value={d.dateFin} onChange={v=>setD({...d,dateFin:v})} minISO={minISO} maxISO={maxISO}/>{ajustement&&maxISO?<DateFinIntelligente debutISO={d.dateDebut} finISO={maxISO} onChoisir={dateFin=>setD({...d,dateFin})}/>:null}

  </>:etape==='montant'?<>
   <Champ zoneId="ajustement.montant" label="Nouveau montant envisagé (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/>
   <Text style={u.meta}>{remplacement?'Le rythme temporaire remplacera le planning sur les dates choisies.':ajustement?'Ce montant s’appliquera à chaque échéance existante dans la période. La fréquence est conservée.':'Montant par jour sélectionné. Pendant une exception, ces groupes remplacent le planning habituel.'}</Text>
   {!remplacement&&joursDisponibles?<LienFiche label={'Jours : '+groupe} onPress={()=>{setPageJours(0);aller('jours');}}/>:null}

   {edition&&!ajustement?<LienFiche label="Retirer ce groupe de jours" onPress={()=>aller('supprimer')}/>:null}
  </>:etape==='jours'?<>
   {jours.slice(pageJours*3,pageJours*3+3).map(j=><Choix key={j} label={j} actif={groupe===j} onPress={()=>{setGroupe(j);aller('montant');}}/>)}
   {pageJours>0?<LienFiche label="Choix de jours précédents" onPress={()=>setPageJours(n=>n-1)}/>:null}
   {(pageJours+1)*3<jours.length?<LienFiche label="Autres jours" onPress={()=>setPageJours(n=>n+1)}/>:null}
  </>:etape==='options'?<>
   <Text style={u.texte}>Faut-il reprendre les mêmes dates chaque année ?</Text>
   <Choix label="Chaque année" actif={d.recurrentAnnuel} onPress={()=>setD({...d,recurrentAnnuel:!d.recurrentAnnuel})}/>
   <Action label="Garder ce choix" onPress={()=>aller('resume')}/>
  </>:etape==='raison'?<>
   <Champ label="Raison de cette mesure" value={d.motif} onChange={v=>setD({...d,motif:v})}/>
   <Action label="Garder ma raison" onPress={()=>aller('resume')}/>
  </>:etape==='supprimerRegle'?<>
   <Text style={u.texte}>La règle sera retirée du brouillon. Le planning habituel reprendra sur ces dates après l’enregistrement de la charge.</Text>
   <Action label="Confirmer le retrait de la règle" onPress={()=>onSupprimer?.()}/>
  </>:etape==='supprimer'?<>
   <Text style={u.texte}>Seul ce groupe sera retiré du brouillon de la charge.</Text>
   <Action label="Confirmer le retrait du groupe" onPress={()=>{setD({...d,tranches:d.tranches.filter(t=>t.id!==edition)});setPageTranches(0);aller('resume');}}/>
  </>:<>
   {!tranchesSeules?<Text style={u.meta}>La fin est incluse. Les règles habituelles reprennent après cette date.</Text>:null}
   {!tranchesSeules?<LienFiche label={formaterDate(d.dateDebut)+' → '+formaterDate(d.dateFin)+(d.recurrentAnnuel?' · chaque année':'')} detail="Modifier les dates" onPress={()=>aller('dates')}/>:null}
   {!exclusion?d.tranches.slice(pageTranches*3,pageTranches*3+3).map(t=><LienFiche key={t.id} label={formatMontant(t.montant)} detail={remplacement?d.remplacement?.periode:joursDisponibles?t.jours:periodeHabituelle==='Mensuel'?'Échéances mensuelles de la période':'Échéances de la période'} onPress={()=>editer(t)}/>):<Text style={u.texte}>Aucune dépense prévue sur ces dates. Une somme encore due doit être reportée, pas exclue.</Text>}
   {!exclusion&&d.tranches.length>(pageTranches+1)*3?<LienFiche label="Autres montants configurés" onPress={()=>setPageTranches(n=>n+1)}/>:null}
   {pageTranches>0?<LienFiche label="Montants précédents" onPress={()=>setPageTranches(n=>n-1)}/>:null}
   {(exclusion||obligation)?<Choix label={exclusion?'Cette dépense ne sera pas due pendant cette période':'Je peux modifier cette dépense'} actif={d.sansObligation} onPress={()=>setD({...d,sansObligation:!d.sansObligation})}/>:null}

   {!remplacement&&!exclusion&&joursDisponibles?<LienFiche label={d.tranches.length?'Ajouter un autre groupe de jours':'Définir un montant par jour'} onPress={()=>editer()}/>:null}
   {!ajustement&&!tranchesSeules?<LienFiche label="Répéter chaque année" onPress={()=>aller('options')}/>:null}
   {ajustement?<LienFiche label={d.motif?'Modifier ma raison':'Ajouter une raison personnelle'} onPress={()=>aller('raison')}/>:null}
   {onSupprimer?<LienFiche label="Retirer cette règle" onPress={()=>aller('supprimerRegle')}/>:null}
   {exclusion&&onReporter?<LienFiche label="Je dois encore payer : choisir un report" onPress={onReporter}/>:null}
  </>}
 </View>}/>;
}
