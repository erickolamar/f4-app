import {balayage} from '../ui/effets';
import EspaceExplication from './EspaceExplication';
import React,{useState} from 'react';
import {View,Text,ScrollView} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {LienFiche} from './NavigationFiche';
import {u} from '../programmes/ui';
import BilanEcheances from './BilanEcheances';
import {EtapeRoute} from '../screens/ParcoursScreen';
/** Une décision confirmée reste une prévision jusqu’à son exécution réelle. */
export default function FeuilleDeRoute({onTerminer}:{onTerminer:()=>void}){
 const store=useAppStore(),r=useResultatsFinanciers(),[composition,setComposition]=useState(false),[cle,setCle]=useState<string>(),[decisions,setDecisions]=useState(false),[impression,setImpression]=useState(false);
 const prochains=r.plan.echeances.filter(e=>e.reste>0).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
 const plan=(store.plansAjustement||[]).filter(p=>p.contexte===(store.contexteMini?.id||'personnel')&&p.phase==='applique').slice(-1)[0];
 const liste=React.useRef<View>(null),avant=React.useRef<string[]|undefined>(undefined),cles=prochains.map(e=>e.cle);
 React.useEffect(()=>{if(avant.current?.some(k=>!cles.includes(k)))balayage(liste.current);avant.current=cles;},[cles.join('|')]);
 if(impression)return <EtapeRoute onTerminer={()=>setImpression(false)}/>;
 return <View style={u.racine} nativeID="f4-route"><ScrollView contentContainerStyle={[u.contenu,u.large]}><Text style={u.meta}>MA FEUILLE DE ROUTE</Text><Text style={[u.titre,{fontSize:30,lineHeight:38}]}>{r.plan.impayes>0?'Traiter les échéances impayées':r.analyse.dateRisqueISO?'Préparer les prochaines dates difficiles':'Suivre mes prochaines échéances'}</Text><Text style={u.meta}>Jusqu’au {formaterDate(r.finISO)}</Text><View ref={liste}>{prochains.slice(0,3).map(e=><LienFiche key={e.cle} label={e.libelle} detail={formaterDate(e.dateISO)+' · Reste '+formatMontant(e.reste)} onPress={()=>{setCle(e.cle);setComposition(true);}}/>)}{!prochains.length?<Text style={u.texte}>Aucune échéance encore due sur les données de cette période.</Text>:null}<LienFiche label="Vérifier toutes les échéances" detail={prochains.length+' encore à gérer'} onPress={()=>{setCle(undefined);setComposition(true);}}/>{plan?<><LienFiche label="Mes dernières décisions confirmées" detail={plan.modifications.length+' ajustement(s)'} onPress={()=>setDecisions(!decisions)}/></>:null}<LienFiche label="Version imprimable des charges sur 7 jours" onPress={()=>setImpression(true)}/><LienFiche label="Terminer" onPress={onTerminer}/></View></ScrollView><BilanEcheances visible={composition} echeances={r.plan.echeances} initialCle={cle} onClose={()=>setComposition(false)}/>{decisions&&plan?<EspaceExplication mode="plan" planId={plan.id} onClose={()=>setDecisions(false)}/>:null}</View>;
}
