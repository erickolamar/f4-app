import React,{useState} from 'react';
import {View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {u} from '../programmes/ui';
import {LienFiche} from '../components/NavigationFiche';
import EspaceExplication from '../components/EspaceExplication';
import EspaceRapports from '../components/EspaceRapports';
import FeuilleDeRoute from '../components/FeuilleDeRoute';
import FeuilleSuivi from '../components/FeuilleSuivi';
import GrilleOptions,{type OptionGrille} from '../components/GrilleOptions';
import HistoriqueSoldeFenetre,{JournalPlanFenetre} from '../components/HistoriqueOperations';
import RevuePeriodeFenetre from '../components/RevuePeriodeFenetre';
import {ImprevusPanneau,EconomiesPanneau} from './PilotageScreen';
type Vue='accueil'|'declarations'|'audit'|'route';
type Fenetre='documents'|'bilan'|'historique'|'plans'|'journal'|'ajuster';
/** Rapports : la situation et ses répercussions d’abord ; les documents derrière un seul signe. */
export default function RapportsScreen(){
 const store=useAppStore(),[vue,setVue]=useState<Vue>('accueil'),[fenetre,setFenetre]=useState<Fenetre>(),fermer=()=>setFenetre(undefined);
 const nbRapports=(store.plansAjustement||[]).filter(p=>p.contexte===(store.contexteMini?.id||'personnel')&&p.phase!=='brouillon').length;
 if(vue==='route')return <FeuilleDeRoute onTerminer={()=>setVue('accueil')}/>;
 if(vue!=='accueil')return <View style={u.racine}><View style={{paddingHorizontal:16}}><LienFiche label="Revenir à mes rapports" onPress={()=>setVue('accueil')}/></View>{vue==='declarations'?<ImprevusPanneau/>:<EconomiesPanneau/>}</View>;
 const aller=(v:Vue)=>{fermer();setVue(v);},documents:OptionGrille[]=[['Mon bilan de période','bar-chart-outline',()=>setFenetre('bilan')],['Historique des opérations','time-outline',()=>setFenetre('historique')],['Mes rapports d’ajustement','options-outline',()=>setFenetre('plans')],['Ma feuille de route','list-outline',()=>aller('route')],['Mon journal des décisions','document-text-outline',()=>setFenetre('journal')],['Déclarations historiques d’imprévus','warning-outline',()=>aller('declarations')],['Audit des dépenses, épargne et investissements','search-outline',()=>aller('audit')]];
 return <View style={u.racine} nativeID="f4-rapports"><EspaceRapports onDocuments={()=>setFenetre('documents')} onAjuster={()=>setFenetre('ajuster')}/>
  {fenetre==='documents'?<FeuilleSuivi titre="Mes rapports et documents" detail={nbRapports?nbRapports+' rapport(s) d’ajustement conservé(s)':undefined} testID="f4-rapport-documents" onClose={fermer}><GrilleOptions options={documents}/></FeuilleSuivi>:null}
  {fenetre==='bilan'?<RevuePeriodeFenetre onClose={fermer}/>:null}{fenetre==='historique'?<HistoriqueSoldeFenetre onClose={fermer}/>:null}{fenetre==='journal'?<JournalPlanFenetre onClose={fermer}/>:null}
  {fenetre==='plans'?<EspaceExplication mode="historique" onClose={fermer}/>:null}{fenetre==='ajuster'?<EspaceExplication mode="plan" onClose={fermer}/>:null}
 </View>;
}
