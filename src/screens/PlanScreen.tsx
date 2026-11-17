import Modal from '../jyo/FinancialModal';
/**
 * Plan — le plan du jour (et de la semaine, du mois, d'une période).
 * La déclaration des charges et revenus n'est pas un écran quotidien :
 * elle se configure dans les réglages.
 */
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { Icone } from '../components/Icone';
import PrevuPeriode from '../components/PrevuPeriode';
import ComposerPlan from '../components/ComposerPlan';
import PlanHeader from '../components/PlanHeader';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

export default function PlanScreen({ onGerer }: { onGerer: () => void }) {
  const grand = estGrandEcran(useBreakpoint());
  const [vue, setVue] = useState<'jour' | 'semaine' | 'mois'>('jour');
  const [menuOuvert, setMenuOuvert] = useState(false);

  return (
    <View style={s.racine}>
    <PlanHeader vue={vue} />
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[s.contenu, grand && s.contenuLarge]}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.entete}>
        <Text style={s.surtitre}>PLAN</Text>
        <Text style={s.titre}>Mon plan</Text>
        <Text style={s.sousTitre}>
          Ce qui est prévu : ajoutez, ajustez ou retirez une dépense du plan.
        </Text>
      </View>

      <PrevuPeriode vue={vue} onVueChange={setVue} />

      <TouchableOpacity style={s.menuLigne} onPress={() => setMenuOuvert(true)} activeOpacity={0.85}>
        <Text style={s.menuTexte}>⋯ Plus d'options</Text>
      </TouchableOpacity>

      <Modal visible={menuOuvert} transparent animationType="slide" onRequestClose={() => setMenuOuvert(false)}>
        <Pressable style={s.fond} onPress={() => setMenuOuvert(false)} />
        <View style={s.feuille}>
          <Text style={s.feuilleTitre}>Options du plan</Text>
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
          <TouchableOpacity style={s.option} onPress={() => setMenuOuvert(false)}>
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
    </ScrollView>

    <ComposerPlan />
    </View>
  );
}

const s = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  contenu: { paddingBottom: 32, gap: Spacing.sm },
  contenuLarge: { maxWidth: 900, width: '100%', alignSelf: 'center' },
  entete: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md, gap: 2 },
  surtitre: { fontSize: 9, letterSpacing: 1.5, fontWeight: Weight.heavy, color: Colors.accent },
  titre: { fontSize: 22, fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -0.5 },
  sousTitre: { fontSize: Typography.xs, color: Colors.inkSoft, lineHeight: 17 },

  gerer: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    ...Shadow.card,
  },
  gererTitre: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink },
  gererSous: { fontSize: 10, color: Colors.inkMuted, marginTop: 1 },
  menuLigne: { alignItems: 'center', paddingVertical: 14 },
  menuTexte: { fontSize: 11, fontWeight: Weight.strong, color: Colors.inkMuted },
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
  optionTitre: { fontSize: 13, fontWeight: Weight.strong, color: Colors.ink },
  optionSous: { fontSize: 10.5, color: Colors.inkMuted, marginTop: 1 },
  fermer: { alignItems: 'center', paddingTop: 12 },
  fermerTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
});
