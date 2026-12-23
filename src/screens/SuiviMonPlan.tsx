import RevuePeriodeFenetre from '../components/RevuePeriodeFenetre';
import AnalyseDepensesFenetre from '../components/AnalyseDepensesFenetre';
import RappelsEmprunts from '../components/RappelsEmprunts';
import React,{useState} from 'react';
import {View,Text,StyleSheet,TouchableOpacity,useWindowDimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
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
import {JournalPlanFenetre} from '../components/HistoriqueOperations';
import EspaceSuivi from '../components/EspaceSuivi';
import FeuilleSuivi from '../components/FeuilleSuivi';
import PrevoirScreen from './PrevoirScreen';
type Vue='suivi'|'route'|'donnees'|'execution';
type Feuille='options'|'archives'|'execution';
type Fenetre='diagnostic'|'depenses'|'journal'|'bilan'|'rappels';
/** Suivi : l’historique et la prévision d’abord, l’analyse du plan derrière un seul signe. */
export default function SuiviMonPlan(){
 const store=useAppStore(),root=useRacineF4().getState(),r=useResultatsFinanciers(),ctx=store.contexteMini?.id||'personnel',{width}=useWindowDimensions();
 const [vue,setVue]=useState<Vue>('suivi'),[feuille,setFeuille]=useState<Feuille>(),[fenetre,setFenetre]=useState<Fenetre>(),[page,setPage]=useState(0),[archive,setArchive]=useState<DiagnosticPlan>();
 const courant=(root.diagnosticsPlan||[]).filter(d=>d.contexte===ctx).slice(-1)[0],aJour=!!courant&&courant.empreinte===empreinteDiagnostic(root,ctx),revisions=(root.revisionsPlan||[]).filter(p=>p.contexte===ctx).slice().reverse();
 const aller=(v:Vue)=>{setFeuille(undefined);setVue(v);},ouvrir=(f:Fenetre)=>{setFeuille(undefined);setFenetre(f);},fermer=()=>setFenetre(undefined);
 if(vue==='route')return <FeuilleDeRoute onTerminer={()=>setVue('suivi')}/>;
 if(vue==='donnees')return <DossierFinancier onTerminer={()=>setVue('suivi')}/>;
 if(vue==='execution')return <View style={u.racine}><LienFiche label="Revenir au suivi de mon plan" onPress={()=>setVue('suivi')}/><PrevoirScreen/></View>;
 const options:[string,keyof typeof Ionicons.glyphMap,()=>void][]=[
  ['Ma feuille de route à jour','list-outline',()=>aller('route')],
  ['Mes informations à jour','file-tray-full-outline',()=>aller('donnees')],
  ['Le diagnostic de ce plan','pie-chart-outline',()=>ouvrir('diagnostic')],
  ['Analyser mes dépenses','bar-chart-outline',()=>ouvrir('depenses')],
  ['Journal des modifications','document-text-outline',()=>ouvrir('journal')],
  ['Versions précédentes du plan','time-outline',()=>{setPage(0);setFeuille('archives');}],
  ['Vérifier et valider un bilan','shield-checkmark-outline',()=>ouvrir('bilan')],
  ['Exécution et rappels','notifications-outline',()=>setFeuille('execution')]
 ];
 return <View style={u.racine} nativeID="f4-suivi-plan">
  <EspaceSuivi r={r} onAnalyser={()=>setFeuille('options')}/>
  {feuille==='options'?<FeuilleSuivi titre="Mon plan, où en suis-je ?" detail={'Jusqu’au '+formaterDate(r.finISO)+' · '+(aJour?'Diagnostic à jour':courant?'Diagnostic à actualiser':'Diagnostic à confirmer')} testID="f4-suivi-options" onClose={()=>setFeuille(undefined)}>
   <View style={s.grille}>{options.map(([label,icone,onPress])=><View key={label} style={s.cellule}><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.option,width<360&&{gap:8,paddingHorizontal:9}]}><Ionicons name={icone} size={21} color={Colors.accent}/><Text style={[s.texte,width<360&&{fontSize:12.5}]}>{label}</Text></TouchableOpacity></View>)}</View>
   <View style={{paddingTop:8}}><Action label="Réévaluer mon plan" onPress={()=>{setFeuille(undefined);reevaluerPlan(ctx);}}/></View>
  </FeuilleSuivi>:null}
  {feuille==='archives'?<FeuilleSuivi titre="Versions précédentes du plan" detail={revisions.length+' révision(s) conservée(s)'} testID="f4-suivi-archives" onRetour={()=>setFeuille('options')} onClose={()=>setFeuille(undefined)}>
   {revisions.length?revisions.slice(page*3,page*3+3).map(p=><LienFiche key={p.id} label={p.libelle} detail={formaterDate(p.dateHeure.slice(0,10))+' · '+p.format+' · jusqu’au '+formaterDate(p.apres.finISO)} onPress={()=>{setFeuille(undefined);setArchive(p.apres);}}/>):<Text style={[u.texte,{paddingBottom:12}]}>Aucune révision confirmée pour cet espace.</Text>}
   {page>0?<LienFiche label="Révisions plus récentes" onPress={()=>setPage(p=>p-1)}/>:null}{revisions.length>(page+1)*3?<LienFiche label="Autres révisions" onPress={()=>setPage(p=>p+1)}/>:null}
  </FeuilleSuivi>:null}
  {feuille==='execution'?<FeuilleSuivi titre="Exécution et rappels" testID="f4-suivi-execution" onRetour={()=>setFeuille('options')} onClose={()=>setFeuille(undefined)}><LienFiche label="Bilans et suivi de l’exécution" onPress={()=>aller('execution')}/><LienFiche label="Rappels d’emprunt" onPress={()=>ouvrir('rappels')}/></FeuilleSuivi>:null}
  {fenetre==='bilan'?<RevuePeriodeFenetre onClose={fermer}/>:null}{fenetre==='depenses'?<AnalyseDepensesFenetre onClose={fermer}/>:null}{fenetre==='rappels'?<RappelsEmprunts onClose={fermer}/>:null}{fenetre==='journal'?<JournalPlanFenetre onClose={fermer}/>:null}
  {fenetre==='diagnostic'||archive?<DiagnosticPlanFenetre snapshot={archive} onClose={()=>{setArchive(undefined);fermer();}}/>:null}
 </View>;
}
const s=StyleSheet.create({
 grille:{flexDirection:'row',flexWrap:'wrap',marginHorizontal:-4},cellule:{width:'50%',padding:4},
 option:{flexGrow:1,minHeight:60,flexDirection:'row',alignItems:'center',gap:10,paddingVertical:8,paddingLeft:12,paddingRight:10,borderRadius:14,backgroundColor:Colors.darkSoft},texte:{flex:1,fontSize:13.5,lineHeight:18,fontWeight:'600',color:Colors.ink}
});
