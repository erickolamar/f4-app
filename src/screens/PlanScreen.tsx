import PrevisionsAIntegrer from '../components/PrevisionsAIntegrer';
import LignesCoffre from '../components/LignesCoffre';
import {bornesPeriode} from '../domain/periode';
import {jourISO} from '../programmes/finance';
import Modal from '../jyo/FinancialModal';
/**
 * Plan — le plan du jour (et de la semaine, du mois, d'une période).
 * La déclaration des charges et revenus n'est pas un écran quotidien :
 * elle se configure dans les réglages.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Spacing, Weight } from '../constants/theme';
import PrevuPeriode from '../components/PrevuPeriode';
import BasDuPlan from '../components/BasDuPlan';
import PlusPlan from '../components/PlusPlan';
import { ecouterOptionsPlan } from '../components/optionsPlan';
import RapprochementSolde from '../components/RapprochementSolde';
import useTirage from '../components/useTirage';
import PlanHeader, { type PeriodePlan } from '../components/PlanHeader';
import PulsePlan from '../components/PulsePlan';
import { garderVuePlan, lireVuePlan } from '../hooks/vuePlan';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

export default function PlanScreen({ onGerer, onSaisir, saisieOuverte }: { onGerer: () => void; onSaisir: () => void; saisieOuverte: boolean }) {
  // Une seule ligne par défaut ; la zone complète vient sur un tirage appuyé.
  const tirage=useTirage();
  const [neuf,setNeuf]=useState<string>();
  useEffect(()=>{if(!neuf)return;const t=setTimeout(()=>setNeuf(undefined),2500);return()=>clearTimeout(t);},[neuf]);
  useEffect(()=>ecouterOptionsPlan(o=>{if(o==='rapport')setRapportRequest(v=>v+1);else setRapprocher(true);}),[]);
  const grand = estGrandEcran(useBreakpoint());
  const [vue, setVue] = useState<'jour' | 'semaine' | 'mois'>(()=>lireVuePlan().vue);
  const [rapprocher,setRapprocher]=useState(false);
  const [rapportRequest, setRapportRequest] = useState(0);
  const [periodeLibre, setPeriodeLibre] = useState<PeriodePlan | null>(null);

  return (
    <View style={s.racine}>
    <PlanHeader vue={vue} periodeLibre={periodeLibre} reduit={!tirage.ouvert} onOuvrir={()=>tirage.setOuvert(true)} />
    <View {...tirage.zone} style={{flex:1,minHeight:0}}>
    <ScrollView
      nativeID="f4-plan-scroll"
      style={{ flex: 1 }}
      contentContainerStyle={[s.contenu, grand && s.contenuLarge, { paddingBottom: 80 }]}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={tirage.onScroll}
    >
      <PrevuPeriode
        compact
        vue={vue}
        onVueChange={(valeur) => { garderVuePlan({vue:valeur}); setVue(valeur); setPeriodeLibre(null); }}
        onPeriodeChange={setPeriodeLibre}
        rapportRequest={rapportRequest}
        surligne={neuf}
        envelopper={regle=><><LignesCoffre debut={jourISO((periodeLibre??bornesPeriode(vue,new Date())).debut)} fin={jourISO((periodeLibre??bornesPeriode(vue,new Date())).fin)}/><BasDuPlan vue={vue} periodeLibre={periodeLibre}>{regle}</BasDuPlan></>}
      />
      <View style={{paddingHorizontal:16}}><PrevisionsAIntegrer/></View>
    </ScrollView>
    </View>
    <RapprochementSolde visible={rapprocher} onClose={()=>setRapprocher(false)}/>
    {saisieOuverte?null:<PulsePlan/>}
    <PlusPlan onSaisir={onSaisir} saisieOuverte={saisieOuverte} onAjoute={nom=>{tirage.setOuvert(false);setNeuf(nom);}} />
    </View>
  );
}

const s = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  contenu: { flexGrow: 1, paddingBottom: Spacing.sm },
  contenuLarge: { maxWidth: 900, width: '100%', alignSelf: 'center' },
  fond: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,18,32,0.45)' },
  feuille: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    paddingBottom: 28,
    gap: 4,
  },
  feuilleTitre: { fontSize: 15, fontWeight: Weight.heavy, color: Colors.ink, marginBottom: 6 },
  option: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.hairline },
  optionTitre: { fontSize: 14, fontWeight: Weight.strong, color: Colors.ink },
  optionSous: { fontSize: 12, color: Colors.inkMuted, marginTop: 1 },
  fermer: { alignItems: 'center', paddingTop: 12 },
  fermerTexte: { fontSize: 13, fontWeight: Weight.strong, color: Colors.inkSoft },
});
