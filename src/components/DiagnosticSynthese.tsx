import React,{useState} from 'react';
import {View,Text,ScrollView} from 'react-native';
import {Colors} from '../constants/theme';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {useAppStore} from '../store/useAppStore';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import EspaceExplication from './EspaceExplication';
import ProgresFinanciers from './ProgresFinanciers';
import FicheInfo from './FicheInfo';
import {EtapePeriode} from '../screens/ParcoursScreen';
import Modal from '../jyo/FinancialModal';
/** La conclusion précède les explications ; tous les repères gardent leur source réelle. */
export default function DiagnosticSynthese({onAjuster,onTerminer,onCompleter}:{onAjuster:()=>void;onTerminer:()=>void;onCompleter?:()=>void}){
 const r=useResultatsFinanciers(),store=useAppStore(),d=r.diagnostic;
 const [explorer,setExplorer]=useState<'isf'|'projection'|'imprevus'>(),[progres,setProgres]=useState(false),[periode,setPeriode]=useState(false),[limites,setLimites]=useState(false),[besoins,setBesoins]=useState(false);
 return <View style={u.racine} nativeID="f4-diagnostic-synthese"><ScrollView contentContainerStyle={[u.contenu,u.large]}>
 <LienFiche label={'Jusqu’au '+formaterDate(r.finISO)} detail="Période d’analyse · modifier" onPress={()=>setPeriode(true)}/>
 <Text style={u.meta}>VOTRE DIAGNOSTIC</Text><Text style={[u.titre,{fontSize:30,lineHeight:38}]}>{r.analyse.conclusion}</Text>
 <Text style={[u.texte,{color:r.analyse.dateRisqueISO?Colors.negative:Colors.inkSoft}]}>{r.analyse.dateRisqueISO?'Première difficulté le '+formaterDate(r.analyse.dateRisqueISO)+(r.analyse.manquePremier>0?' · Il manque '+formatMontant(r.analyse.manquePremier):''):r.analyse.etat==='incomplet'?'Complétez les informations pour confirmer la projection.':r.analyse.etat==='fragile'?'Votre marge mérite d’être renforcée.':'Aucune difficulté datée sur cette période.'}</Text>
 <Action label={r.analyse.etat==='risque'?'Préparer la solution':r.analyse.etat==='incomplet'?'Compléter mes informations':'Retrouver mon Focus'} onPress={r.analyse.etat==='risque'?onAjuster:r.analyse.etat==='incomplet'?onCompleter||onTerminer:onTerminer}/>
 <View><LienFiche label="Ma sécurité financière" detail={d.isfCalculable===false?'Non calculable':d.isf.toFixed(1)+' % · comprendre l’ISF'} onPress={()=>setExplorer('isf')}/><LienFiche label="Mes jours difficiles et ma trajectoire" detail={d.joursDifficiles.length?d.joursDifficiles.length+' période(s) à examiner':'Aucun solde négatif daté dans la projection'} onPress={()=>setExplorer('projection')}/>{!store.contexteMini?<LienFiche label="Mon train de vie et mes réserves" onPress={()=>setProgres(true)}/>:null}<LienFiche label="Ma résistance aux imprévus" detail={r.imprevus.fiable?'Scénarios datés disponibles':'Historique à compléter pour les scénarios'} onPress={()=>setExplorer('imprevus')}/></View>
 {d.besoinsPlanifies.length?<LienFiche label="Quand financer mes besoins ?" detail={d.besoinsPlanifies.length+' besoin(s) à préparer'} onPress={()=>setBesoins(true)}/>:null}
 <LienFiche label="Examiner un ajustement" onPress={onAjuster}/>
 {r.qualite.length?<><LienFiche label="Ce qui reste à préciser" detail={r.qualite.length+' point(s)'} onPress={()=>setLimites(!limites)}/>{limites?r.qualite.map(q=><Text key={q} style={u.texte}>{q}</Text>):null}</>:null}
 {r.analyse.etat==='risque'||r.analyse.etat==='incomplet'?<LienFiche label="Retrouver mon Focus" onPress={onTerminer}/>:null}
 </ScrollView>{besoins?<FicheInfo visible titre="Financer mes besoins" valeur="" unite="" explication="Les dates proposées dépendent des ressources et engagements déclarés. Elles ne constituent pas un paiement ni une garantie." onClose={()=>setBesoins(false)} details={d.besoinsPlanifies.map(b=>({label:b.libelle,valeur:formatMontant(b.montant)+' · '+(b.dateAuPlusTotISO?formaterDate(b.dateAuPlusTotISO):'Aucune date sûre sur cet horizon')}))}/>:null}{explorer?<EspaceExplication initial={explorer} onClose={()=>setExplorer(undefined)}/>:null}{progres?<ProgresFinanciers onClose={()=>setProgres(false)}/>:null}
 <Modal visible={periode} transparent onRequestClose={()=>setPeriode(false)}><EtapePeriode compact onRetour={()=>setPeriode(false)} onLancer={(_d,_f,h)=>{store.setHorizonResultats(h);setPeriode(false);}}/></Modal>
 </View>;
}
