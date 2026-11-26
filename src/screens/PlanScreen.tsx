import PrevisionsAIntegrer from '../components/PrevisionsAIntegrer';
import Modal from '../jyo/FinancialModal';
/**
 * Plan — le plan du jour (et de la semaine, du mois, d'une période).
 * La déclaration des charges et revenus n'est pas un écran quotidien :
 * elle se configure dans les réglages.
 */
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Colors, Spacing, Weight } from '../constants/theme';
import PrevuPeriode from '../components/PrevuPeriode';
import EntreesPlan from '../components/EntreesPlan';
import ComposerPlan from '../components/ComposerPlan';
import RapprochementSolde from '../components/RapprochementSolde';
import PlanHeader, { type PeriodePlan } from '../components/PlanHeader';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

export default function PlanScreen({ onGerer }: { onGerer: () => void }) {
  const mobile=useWindowDimensions().width<=480;
  const grand = estGrandEcran(useBreakpoint());
  const [vue, setVue] = useState<'jour' | 'semaine' | 'mois'>('jour');
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [rapprocher,setRapprocher]=useState(false);
  const [rapportRequest, setRapportRequest] = useState(0);
  const [periodeLibre, setPeriodeLibre] = useState<PeriodePlan | null>(null);

  return (
    <View style={s.racine}>
    {!mobile&&<PlanHeader vue={vue} periodeLibre={periodeLibre} onOptions={() => setMenuOuvert(true)} />}
    <ScrollView
      nativeID="f4-plan-scroll"
      style={{ flex: 1 }}
      contentContainerStyle={[s.contenu, grand && s.contenuLarge]}
      showsVerticalScrollIndicator={false}
    >
      {/* ergo mobile: le bandeau peut défiler à texte agrandi sans pousser le menu hors écran. */}
      {mobile&&<PlanHeader vue={vue} periodeLibre={periodeLibre} onOptions={() => setMenuOuvert(true)}/>}
      {!mobile&&<EntreesPlan vue={vue} periodeLibre={periodeLibre}/>}
      <PrevuPeriode
        compact
        vue={vue}
        onVueChange={(valeur) => { setVue(valeur); setPeriodeLibre(null); }}
        onPeriodeChange={setPeriodeLibre}
        rapportRequest={rapportRequest}
      />
      {mobile&&<EntreesPlan vue={vue} periodeLibre={periodeLibre}/>}
      <View style={{paddingHorizontal:16}}><PrevisionsAIntegrer/></View>
    </ScrollView>
      <Modal visible={menuOuvert} transparent animationType="slide" onRequestClose={() => setMenuOuvert(false)}>
        <Pressable style={s.fond} onPress={() => setMenuOuvert(false)} />
        <View style={s.feuille}>
          <Text style={s.feuilleTitre}>Options du plan</Text>
          <TouchableOpacity style={s.option} onPress={() => { setMenuOuvert(false); setRapportRequest(value => value + 1); }}>
            <Text style={s.optionTitre}>Rapport de la période</Text>
            <Text style={s.optionSous}>Détail des montants et des occurrences</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.option}
            onPress={() => {
              setMenuOuvert(false);
              onGerer();
            }}
          >
            <Text style={s.optionTitre}>Gérer mes charges et mes revenus</Text>
            <Text style={s.optionSous}>Déclaration, périodicités, échéances</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={s.option} onPress={() => {setMenuOuvert(false);setRapprocher(true);}}>
            <Text style={s.optionTitre}>Écarts non justifiés</Text>
            <Text style={s.optionSous}>
              Se traitent lors d'un rapprochement de solde
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.fermer} onPress={() => setMenuOuvert(false)}>
            <Text style={s.fermerTexte}>Fermer</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    <RapprochementSolde visible={rapprocher} onClose={()=>setRapprocher(false)}/>
    <ComposerPlan />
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
