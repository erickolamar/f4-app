import RevuePeriodeFenetre from '../components/RevuePeriodeFenetre';
import AnalyseDepensesFenetre from '../components/AnalyseDepensesFenetre';
import RappelsEmprunts from '../components/RappelsEmprunts';
import React,{useState} from 'react';
import {View,Text,ScrollView,TouchableOpacity} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {empreinteDiagnostic} from '../domain/revisionPlan';
import {reevaluerPlan} from '../domain/revisionNavigation';
import type {DiagnosticPlan} from '../domain/revisionTypes';
import {formaterDate} from '../domain/diagnostic';
import {Action,u} from '../programmes/ui';
import {LienFiche} from '../components/NavigationFiche';
import FeuilleDeRoute from '../components/FeuilleDeRoute';
import DossierFinancier from '../components/DossierFinancier';
import DiagnosticPlanFenetre from '../components/DiagnosticPlanFenetre';
import HistoriqueSoldeFenetre,{JournalPlanFenetre} from '../components/HistoriqueOperations';
import PrevoirScreen from './PrevoirScreen';
import {BottomSheet} from '../shared/UI';
type Vue='accueil'|'route'|'donnees'|'diagnostic'|'autres'|'archives'|'execution'|'documents'|'executionOptions';
/** Trois accès au même plan ; les opérations et archives restent à une porte discrète. */
export default function SuiviMonPlan(){
 const [revue,setRevue]=useState(false);
 const [rappels,setRappels]=useState(false),[analyseDepenses,setAnalyseDepenses]=useState(false);
 const store=useAppStore(),root=useRacineF4().getState(),r=useResultatsFinanciers(),ctx=store.contexteMini?.id||'personnel';
 const [vue,setVue]=useState<Vue>('accueil'),[historique,setHistorique]=useState(false),[journal,setJournal]=useState(false),[page,setPage]=useState(0),[archive,setArchive]=useState<DiagnosticPlan>();
 const courant=(root.diagnosticsPlan||[]).filter(d=>d.contexte===ctx).slice(-1)[0],aJour=!!courant&&courant.empreinte===empreinteDiagnostic(root,ctx),revisions=(root.revisionsPlan||[]).filter(p=>p.contexte===ctx).slice().reverse();
 if(vue==='route')return <FeuilleDeRoute onTerminer={()=>setVue('accueil')}/>;
 if(vue==='donnees')return <DossierFinancier onTerminer={()=>setVue('accueil')}/>;
 if(vue==='execution')return <View style={u.racine}><LienFiche label="Revenir au suivi de mon plan" onPress={()=>setVue('accueil')}/><PrevoirScreen/></View>;
 return <View style={u.racine} nativeID="f4-suivi-plan"><ScrollView contentContainerStyle={[u.contenu,u.large]}><Text style={u.meta}>SUIVI DE MON PLAN · {ctx==='personnel'?'Mon F4':store.contexteMini?.titre}</Text><Text style={u.titre}>{vue==='archives'?'Mes versions précédentes':vue==='autres'?'Historique et analyses':'Mon plan, où en suis-je ?'}</Text>
 {vue==='accueil'?<><Text style={u.meta}>Jusqu’au {formaterDate(r.finISO)} · {aJour?'Diagnostic à jour':courant?'Diagnostic à actualiser':'Diagnostic à confirmer'}</Text><View testID="f4-suivi-trois-acces"><LienFiche label="Ma feuille de route à jour" detail="Ce qu’il reste à faire et à payer" onPress={()=>setVue('route')}/><LienFiche label="Mes informations à jour" detail="Charges, engagements, besoins et finances" onPress={()=>setVue('donnees')}/><LienFiche label="Le diagnostic de ce plan" detail={courant?'Résultat conservé du '+formaterDate(courant.referenceISO):'Consulter ma situation actuelle'} onPress={()=>setVue('diagnostic')}/></View><Action label="Réévaluer mon plan" onPress={()=>reevaluerPlan(ctx)}/><LienFiche label="Historique et journal" onPress={()=>setVue('autres')}/></>:vue==='autres'?<><LienFiche label="Analyser mes dépenses" detail="Consommation, budgets et rythme" onPress={()=>setAnalyseDepenses(true)}/><LienFiche label="Historique des opérations" detail="Entrées, dépenses et autres mouvements" onPress={()=>setHistorique(true)}/><LienFiche label="Journal des modifications" detail="Comprendre une modification ou une décision" onPress={()=>setJournal(true)}/><TouchableOpacity accessibilityRole="button" accessibilityLabel="Bilans et versions précédentes" style={{minHeight:48,justifyContent:'center',alignSelf:'flex-end'}} onPress={()=>setVue('documents')}><Text style={u.texte}>Bilans et versions précédentes ›</Text></TouchableOpacity><LienFiche label="Revenir au suivi de mon plan" onPress={()=>setVue('accueil')}/></>:vue==='documents'?<><LienFiche label="Versions précédentes du plan" detail={revisions.length+' révision(s) conservée(s)'} onPress={()=>{setPage(0);setVue('archives');}}/><LienFiche label="Vérifier et valider un bilan" onPress={()=>setRevue(true)}/><LienFiche label="Exécution et rappels" onPress={()=>setVue('executionOptions')}/><LienFiche label="Revenir au suivi de mon plan" onPress={()=>setVue('accueil')}/></>:vue==='executionOptions'?<><LienFiche label="Bilans et suivi de l’exécution" onPress={()=>setVue('execution')}/><LienFiche label="Rappels d’emprunt" onPress={()=>setRappels(true)}/><LienFiche label="Revenir aux bilans et versions" onPress={()=>setVue('documents')}/></>:vue==='archives'?<>
 {revisions.length?revisions.slice(page*3,page*3+3).map(p=><LienFiche key={p.id} label={p.libelle} detail={formaterDate(p.dateHeure.slice(0,10))+' · '+p.format+' · jusqu’au '+formaterDate(p.apres.finISO)} onPress={()=>setArchive(p.apres)}/>):<Text style={u.texte}>Aucune révision confirmée pour cet espace.</Text>}{page>0?<LienFiche label="Révisions précédentes" onPress={()=>setPage(p=>p-1)}/>:null}{revisions.length>(page+1)*3?<LienFiche label="Autres révisions" onPress={()=>setPage(p=>p+1)}/>:null}<LienFiche label="Revenir au suivi de mon plan" onPress={()=>setVue('accueil')}/>
 </>:null}
 </ScrollView>{revue?<RevuePeriodeFenetre onClose={()=>setRevue(false)}/>:null}{analyseDepenses?<AnalyseDepensesFenetre onClose={()=>setAnalyseDepenses(false)}/>:null}{rappels?<RappelsEmprunts onClose={()=>setRappels(false)}/>:null}{vue==='diagnostic'||archive?<DiagnosticPlanFenetre snapshot={archive} onClose={()=>{setArchive(undefined);if(vue==='diagnostic')setVue('accueil');}}/>:null}{historique?<HistoriqueSoldeFenetre onClose={()=>setHistorique(false)}/>:null}{journal?<JournalPlanFenetre onClose={()=>setJournal(false)}/>:null}</View>;
}
