/** « Tenue du plan » : l’analyse des écarts de la feuille de route, ouverte directement depuis Focus. */
import React,{useMemo,useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers,{useJourCourant} from '../hooks/useResultatsFinanciers';
import {resoudreHorizon} from '../domain/horizon';
import {ecartsRecents} from '../domain/feuilleRoute';
import {dateLocale,jourISO} from '../programmes/finance';
import {BottomSheet} from '../shared/UI';
import EspaceExplication from './EspaceExplication';
import AnalyseEcarts from './route/AnalyseEcarts';
import useDecisions from './route/useDecisions';
import {t} from './route/styles';

export default function EcartsPlan({onClose}:{onClose:()=>void}){
 const store=useAppStore(),aujourdhui=useJourCourant(),mini=store.contexteMini,d0=dateLocale(aujourdhui);
 // Même horizon que la feuille de route à l’ouverture.
 const r=useResultatsFinanciers(mini?resoudreHorizon(store.horizonResultats,aujourdhui,mini.finISO):jourISO(new Date(d0.getFullYear(),d0.getMonth()+7,0)));
 const ecarts=useMemo(()=>ecartsRecents(store,r.referenceISO),[store,r.referenceISO]);
 const [onglet,setOnglet]=useState(0),[vue,setVue]=useState<'analyse'|'fait'|'ajuster'>('analyse');
 const {propositions,verdict,appliquer,annuler,annulable,erreur}=useDecisions(r,true,()=>setVue('fait'),()=>setVue('fait'));
 if(vue==='ajuster')return <EspaceExplication mode="plan" onClose={onClose} onTermine={onClose}/>;
 if(vue==='fait')return <BottomSheet visible title="Mon plan" onClose={onClose}><View style={{gap:8}}>
  {annulable?<View style={t.ligne}><Text style={t.texte}>{annulable.nombre} décision(s) appliquée(s)</Text><TouchableOpacity accessibilityRole="button" onPress={annuler} style={t.lien}><Text style={t.or}>Annuler</Text></TouchableOpacity></View>:<Text style={t.texte}>{erreur||'Décision annulée.'}</Text>}
  {annulable&&erreur?<Text style={t.texte}>{erreur}</Text>:null}
  <TouchableOpacity accessibilityRole="button" onPress={onClose} style={t.bouton}><Text style={t.boutonTexte}>Terminer</Text></TouchableOpacity></View></BottomSheet>;
 return <AnalyseEcarts ecarts={ecarts} onglet={onglet} setOnglet={setOnglet} propositions={propositions} verdict={verdict} onAppliquer={appliquer} onAjuster={()=>setVue('ajuster')} onClose={onClose}/>;
}
