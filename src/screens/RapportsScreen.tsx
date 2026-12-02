import RevuePeriodeFenetre from '../components/RevuePeriodeFenetre';
import HistoriqueSoldeFenetre,{JournalPlanFenetre} from '../components/HistoriqueOperations';
import FeuilleDeRoute from '../components/FeuilleDeRoute';
import React,{useState} from 'react';
import {View,Text,ScrollView} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {construireBilan} from '../domain/bilan';
import {jourISO} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {u} from '../programmes/ui';
import {LienFiche} from '../components/NavigationFiche';
import RapportPeriode from '../components/RapportPeriode';
import EspaceExplication from '../components/EspaceExplication';
import {JournalPanneau,HistoriquePanneau,ImprevusPanneau,EconomiesPanneau} from './PilotageScreen';
/** Rapports : la conclusion du réalisé d'abord, les archives et méthodes à la demande. */
export default function RapportsScreen(){
 const store=useAppStore(),[vue,setVue]=useState<'accueil'|'journal'|'historique'|'declarations'|'audit'|'route'|'documents'>('accueil'),[periode,setPeriode]=useState(false),[plans,setPlans]=useState(false),[plus,setPlus]=useState(false);
 const b=construireBilan(store,jourISO().slice(0,8)+'01',jourISO());
 if(vue==='journal')return <JournalPlanFenetre onClose={()=>setVue('accueil')}/>;
 if(vue==='historique')return <HistoriqueSoldeFenetre onClose={()=>setVue('accueil')}/>;
 if(vue==='route')return <FeuilleDeRoute onTerminer={()=>setVue('accueil')}/>;
 if(vue!=='accueil'&&vue!=='documents')return <View style={u.racine}><View style={{paddingHorizontal:16}}><LienFiche label="Revenir à mes rapports" onPress={()=>setVue('accueil')}/></View>{vue==='declarations'?<ImprevusPanneau/>:<EconomiesPanneau/>}</View>;
 return <View style={u.racine} nativeID="f4-rapports"><ScrollView contentContainerStyle={[u.contenu,u.large]}><Text style={u.meta}>RAPPORTS</Text><Text style={[u.titre,{fontSize:30,lineHeight:38}]}>Ce que mon suivi révèle</Text><Text style={u.meta}>{formaterDate(b.debutISO)} → {formaterDate(b.finISO)}</Text><Text style={u.section}>{b.conclusion}</Text><Text style={u.texte}>{b.recommandation}</Text><View>{vue==='documents'?<><LienFiche label="Ma feuille de route" onPress={()=>setVue('route')}/><LienFiche label="Mon journal des décisions" onPress={()=>setVue('journal')}/><LienFiche label="Autres archives et analyses" onPress={()=>setPlus(!plus)}/>{plus?<View><LienFiche label="Déclarations historiques d’imprévus" onPress={()=>setVue('declarations')}/><LienFiche label="Audit des dépenses, épargne et investissements" onPress={()=>setVue('audit')}/></View>:null}<LienFiche label="Revenir à mes rapports" onPress={()=>{setVue('accueil');setPlus(false);}}/></>:<><LienFiche label="Mon bilan de période" detail="Réalisé, imprévus et économies" onPress={()=>setPeriode(true)}/><LienFiche label="Historique des opérations" detail="Entrées, dépenses, transferts et corrections" onPress={()=>setVue('historique')}/><LienFiche label="Mes rapports d’ajustement" detail={(store.plansAjustement||[]).filter(p=>p.contexte===(store.contexteMini?.id||'personnel')&&p.phase!=='brouillon').length+' rapport(s) conservé(s)'} onPress={()=>setPlans(true)}/><LienFiche label="Voir les autres documents" onPress={()=>setVue('documents')}/></>}</View></ScrollView>{periode?<RevuePeriodeFenetre onClose={()=>setPeriode(false)}/>:null}{plans?<EspaceExplication mode="historique" onClose={()=>setPlans(false)}/>:null}</View>;
}
