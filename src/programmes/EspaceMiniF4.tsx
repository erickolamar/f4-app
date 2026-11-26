import SuiviMonPlan from '../screens/SuiviMonPlan';
import DiagnosticPlanFenetre from '../components/DiagnosticPlanFenetre';
import {reevaluerPlan} from '../domain/revisionNavigation';
import SaisieOperation from '../components/SaisieOperation';
import {LienFiche} from '../components/NavigationFiche';
import DossierFinancier from '../components/DossierFinancier';
import {HistoriqueAjustements} from '../components/EspaceExplication';
import React,{useMemo,useState} from 'react';
import {View,Text,ScrollView,TouchableOpacity} from 'react-native';
import {useAppStore,F4StoreContext} from '../store/useAppStore';
import JyoHeader from '../jyo/JyoHeader';
import Modal from '../jyo/FinancialModal';
import HomeScreen from '../components/HomeScreen';
import PlanScreen from '../screens/PlanScreen';
import ParcoursScreen from '../screens/ParcoursScreen';
import ConsultationScreen from '../components/ConsultationScreen';
import TabBar,{type Phase} from '../components/NavigationF4';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {creerVueF4} from './vueF4';
import {budgetProgramme,jourISO,fondsProgramme} from './finance';
import {montantAffecteSource} from './liaison';
import {snapshotRapport} from './projection';
import {Action,Carte,Champ,Message,Mesure,u} from './ui';
import {FinancementForm,OperationForm,ParametresForm,ClotureForm,RapportVue,HistoriqueVue,PeriodeRapport} from './FenetresProgramme';
import type {Programme,CommandeProgramme,OccurrenceProgramme} from './types';
const uid=()=> 'espace-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
type Fenetre='operation'|'fonds'|'options'|'cloture'|'historique'|'source'|null;
export default function EspaceMiniF4({p,configuration=false,onClose,onBibliotheque,intention}:{p:Programme;configuration?:boolean;onClose:()=>void;onBibliotheque:()=>void;intention?:'operation'}) {
 const root=useAppStore();
 const [diagnosticPlan,setDiagnosticPlan]=useState(false);
 const [historiqueFonds,setHistoriqueFonds]=useState(false);
 const [ajoutFonds,setAjoutFonds]=useState(false),[parametresVisibles,setParametresVisibles]=useState(false),[rapportPeriodeVisible,setRapportPeriodeVisible]=useState(false),[archivesVisibles,setArchivesVisibles]=useState(false);
 const [instanceSuivi,setInstanceSuivi]=useState(0);
 const naviguer=(p:Phase)=>{if(p==='analyse')setInstanceSuivi(n=>n+1);setPhase(p);};
 const [phase,setPhase]=useState<Phase>('home'),[parcours,setParcours]=useState<'consultation'|'isf'|'ajustement'|null>(configuration?'consultation':null),[revision,setRevision]=useState(0);
 const [fenetre,setFenetre]=useState<Fenetre>(intention?'operation':null),[erreur,setErreur]=useState(''),[occurrence,setOccurrence]=useState<OccurrenceProgramme>(),[rapportId,setRapportId]=useState<string>();
 const [affectation,setAffectation]=useState(String(Math.max(0,p.budget-montantAffecteSource(root.programmes,p))));
 const executer=(c:CommandeProgramme)=>{try{root.executerProgramme(c);setErreur('');return true;}catch(e){setErreur((e as Error).message);return false;}};
 const ouvrirOperation=(ligneId?:string,dateISO?:string)=>{setOccurrence(ligneId?budgetProgramme(root.programmes,p).occurrences.find(o=>o.ligne.id===ligneId&&(!dateISO||o.dateISO===dateISO)&&o.reste>0):undefined);setFenetre('operation');};
 const vue=useMemo(()=>creerVueF4(root,p,setErreur,ouvrirOperation),[root,p]);
 vue.gererFondsMini=()=>setFenetre('fonds');
 const allerParcours=(depart:'consultation'|'isf'|'ajustement')=>{setRevision(n=>n+1);setParcours(depart);setErreur('');};
 const fermer=()=>{setFenetre(null);setAjoutFonds(false);setHistoriqueFonds(false);setParametresVisibles(false);setErreur('');};
 const titre=fenetre==='operation'?'Enregistrer une opération':fenetre==='fonds'?'Entrées et fonds du projet':fenetre==='cloture'?'Clôturer le projet':fenetre==='historique'?'Historique du projet':fenetre==='source'?'Affectation depuis mon F4':'Options du projet';
 const actif=p.statut!=='termine';
 if(fenetre==='operation')return <F4StoreContext.Provider value={vue}><SaisieOperation miniId={p.id} initialOccurrence={occurrence} onClose={fermer}/></F4StoreContext.Provider>;
 return <View style={u.racine} nativeID="f4-mini-espace">
  <JyoHeader onLogo={onBibliotheque} onSettings={()=>setFenetre('options')} contexte={{titre:p.titre,onRetour:onClose,onChoisir:onBibliotheque}}/>
  <View nativeID="f4-mini-context-desktop" style={[u.ligne,{paddingHorizontal:16,borderBottomWidth:1,borderColor:Colors.hairline}]}>
   <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Revenir à mon F4 personnel" style={u.retour}><Text style={u.meta}>‹ Mon F4</Text></TouchableOpacity>
   <TouchableOpacity onPress={onBibliotheque} accessibilityRole="button" accessibilityLabel="Changer de contexte F4" style={{flex:1,minHeight:48,justifyContent:'center'}}><Text numberOfLines={1} style={[u.texte,{textAlign:'right',fontWeight:'600'}]}>{p.titre} ⌄</Text><Text style={[u.petit,{textAlign:'right'}]}>{p.source?'Lié à mon F4':'Indépendant'}{!actif?' · Terminé':''}</Text></TouchableOpacity>
  </View>
  {erreur?<Message texte={erreur} erreur/>:null}
  <F4StoreContext.Provider value={vue}>
   <View style={{flex:phase==='ajustement'&&!parcours?0:1,minHeight:0}}>
    {parcours?<ParcoursScreen key={revision} departMini={parcours} onTermine={()=>{setParcours(null);setPhase('home');}}/>:
     phase==='home'?<HomeScreen onGoConsultation={()=>setPhase('consultation')} onGoDeclaration={()=>setPhase('declaration')} onGoAnalyse={()=>setDiagnosticPlan(true)} onGoAjustement={()=>allerParcours('ajustement')} onGoSuivi={()=>ouvrirOperation()} onRefaireParcours={()=>reevaluerPlan(p.id,'complet')}/>:
     phase==='consultation'?<PlanScreen onGerer={()=>setPhase('declaration')}/>:
     phase==='declaration'?<DossierFinancier onTerminer={()=>setPhase('consultation')}/>:
     phase==='analyse'?<SuiviMonPlan key={instanceSuivi}/>:null}
   </View>
   {diagnosticPlan?<DiagnosticPlanFenetre onClose={()=>setDiagnosticPlan(false)}/>:null}
  </F4StoreContext.Provider>
  {!parcours&&phase==='ajustement'&&<ScrollView contentContainerStyle={[u.contenu,u.large]}><Text style={u.titre}>Rapports</Text><F4StoreContext.Provider value={vue}><HistoriqueAjustements/></F4StoreContext.Provider><LienFiche label="Enregistrer un rapport de période" onPress={()=>setRapportPeriodeVisible(!rapportPeriodeVisible)}/>{rapportPeriodeVisible?<PeriodeRapport p={p} executer={executer} onRapport={setRapportId}/>:null}<LienFiche label="Voir les rapports conservés du projet" onPress={()=>setArchivesVisibles(!archivesVisibles)}/>{archivesVisibles?root.programmes.rapports.filter(r=>r.programmeId===p.id).slice().reverse().map(r=><Carte key={r.id}><TouchableOpacity onPress={()=>setRapportId(r.id)} accessibilityRole="button"><Text style={u.section}>{r.cloture?'Bilan de clôture':'Rapport enregistré'}</Text><Text style={u.meta}>{new Date(r.generatedAt).toLocaleString('fr-FR')}</Text></TouchableOpacity>{rapportId===r.id&&<RapportVue snapshot={r.snapshot} onErreur={setErreur}/>}</Carte>):null}{!root.programmes.rapports.some(r=>r.programmeId===p.id)&&<RapportVue snapshot={snapshotRapport(root.programmes,p,root.soldeActuel,p.debutISO,p.finISO,root)} onErreur={setErreur}/>}{actif&&<Action secondaire label="Clôturer le projet" onPress={()=>setFenetre('cloture')}/>}</ScrollView>}
  {parcours?<View style={{padding:8}}><Action secondaire label="Revenir au Focus du projet" onPress={()=>setParcours(null)}/></View>:<TabBar active={phase==='declaration'?'consultation':phase} onChange={naviguer} onSuiviPress={()=>ouvrirOperation()}/>}
  <Modal visible={!!fenetre} transparent animationType="slide" onRequestClose={fermer}>
   <View style={{backgroundColor:Colors.card,padding:16}}><View style={u.ligne}><Text style={[u.section,{flex:1}]}>{titre}</Text><TouchableOpacity onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la fenêtre du projet" style={{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'}}><Text style={u.titre}>×</Text></TouchableOpacity></View>
    <ScrollView contentContainerStyle={{gap:12,paddingVertical:16}} keyboardShouldPersistTaps="handled">
     {erreur?<Message texte={erreur} erreur/>:null}
     {fenetre==='fonds'&&<>{p.source&&montantAffecteSource(root.programmes,p)<p.budget&&<Action label="Régler l’affectation prévue dans F4" onPress={()=>setFenetre('source')}/>}{ajoutFonds?<FinancementForm p={p} executer={executer} onDone={fermer}/>:<><Mesure label="Disponible dans le projet" valeur={formatMontant(fondsProgramme(root.programmes,p.id))}/><LienFiche label="Ajouter un financement" onPress={()=>setAjoutFonds(true)}/><LienFiche label="Financements et entrées à venir" onPress={()=>setHistoriqueFonds(!historiqueFonds)}/>{historiqueFonds?<FinancementForm p={p} executer={executer} onDone={fermer} lectureSeule/>:null}</>}</>}
     {fenetre==='historique'&&<HistoriqueVue p={p} executer={executer}/>}
     {fenetre==='options'&&<>{!actif&&<Action label="Réouvrir pour corriger" onPress={()=>{if(executer({id:uid(),programmeId:p.id,type:'reouvrir'}))fermer();}}/>}<Action label="Consulter les entrées et les fonds" onPress={()=>setFenetre('fonds')}/>{p.source&&<Action secondaire label="Régler l’affectation depuis mon F4" onPress={()=>setFenetre('source')}/>}<Action secondaire label="Revoir la consultation" onPress={()=>{fermer();reevaluerPlan(p.id,'complet');}}/><Action secondaire label="Clôturer le projet" onPress={()=>setFenetre('cloture')}/><LienFiche label="Modifier les paramètres du projet" onPress={()=>setParametresVisibles(!parametresVisibles)}/>{parametresVisibles?<ParametresForm p={p} executer={executer} onDone={fermer}/>:null}</>}
     {fenetre==='source'&&<><Mesure label="Déjà affecté depuis F4" valeur={formatMontant(montantAffecteSource(root.programmes,p))}/><Champ label="Montant à affecter (FCFA)" value={affectation} onChange={setAffectation} clavier="decimal-pad"/><Message texte="Cette action règle la ligne liée dans F4 et rend la même somme disponible dans le projet. Le débit est effectué une seule fois."/><Action label="Payer dans F4 et rendre disponible" onPress={()=>{if(executer({id:uid(),programmeId:p.id,type:'payer_source',montant:Number(affectation.replace(/\s/g,''))}))fermer();}}/></>}
     {fenetre==='cloture'&&<ClotureForm p={p} executer={executer} onDone={()=>{fermer();setPhase('ajustement');setParcours(null);}}/>}
    </ScrollView>
   </View>
  </Modal>
 </View>;
}
