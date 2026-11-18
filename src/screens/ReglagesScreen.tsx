/**
 * Réglages — ce qui se configure une fois puis se suit.
 * Le profil, la politique des impayés, et le financement (épargne, placements)
 * qui n'a pas sa place dans les écrans de gestion quotidienne.
 */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';
import FinancementSection from '../components/FinancementSection';

const POLITIQUES = [
  { cle: 'auto_echeance' as const, titre: 'Automatique', sous: 'Échéance manquée → dette reportée sur la prochaine échéance.' },
  { cle: 'confirmation' as const, titre: 'Me demander', sous: 'Je choisis pour chaque ligne.' },
  { cle: 'ignorer' as const, titre: 'Ignorer', sous: 'Ces échéances ne sont pas suivies.' },
];

export default function ReglagesScreen({
  onOuvrirFinancement,
  onOuvrirDeclaration,
}: {
  onOuvrirFinancement?: () => void;
  onOuvrirDeclaration?: () => void;
}) {
  const store = useAppStore();
  const grand = estGrandEcran(useBreakpoint());
  const [nom, setNom] = useState(store.profile.nom);
  const [telephone, setTelephone] = useState(store.profile.telephone);

  return (
    <View style={s.racine}>
      <ScrollView contentContainerStyle={[s.contenu, grand && s.contenuLarge]} showsVerticalScrollIndicator={false}>
        <View style={s.entete}>
          <Text style={s.surtitre}>PARAMÈTRES</Text>
          <Text style={s.titre}>Réglages</Text>
        </View>

        <View style={s.carte}>
          <Text style={s.carteTitre}>PROFIL</Text>
          <Text style={s.label}>Nom</Text>
          <TextInput
            value={nom}
            onChangeText={setNom}
            onBlur={() => store.setProfile({ nom, telephone })}
            placeholder="Votre nom"
            placeholderTextColor={Colors.inkMuted}
            style={s.champ}
          />
          <Text style={s.label}>Téléphone</Text>
          <TextInput
            value={telephone}
            onChangeText={setTelephone}
            onBlur={() => store.setProfile({ nom, telephone })}
            placeholder="+237 …"
            placeholderTextColor={Colors.inkMuted}
            style={s.champ}
          />
        </View>

        <FinancementSection />

        <View style={s.carte}>
          <Text style={s.carteTitre}>CHARGES & REVENUS</Text>
          <Text style={s.aide}>
            Configuration des dépenses et des entrées : périodicités, échéances, tranches,
            exceptions. Ce n'est pas un écran quotidien.
          </Text>
          {onOuvrirDeclaration ? (
            <TouchableOpacity style={s.boutonSecondaire} onPress={onOuvrirDeclaration}>
              <Text style={s.boutonSecondaireTexte}>Déclarer mes charges et revenus</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={s.carte}>
          <Text style={s.carteTitre}>ÉCHÉANCES MANQUÉES</Text>
          <Text style={s.aide}>
            Que faire quand une dépense prévue à date fixe n'est pas réglée ?
          </Text>
          {POLITIQUES.map((politique) => {
            const active = store.politiqueImpayes === politique.cle;
            return (
              <TouchableOpacity
                key={politique.cle}
                onPress={() => store.setPolitiqueImpayes(politique.cle)}
                style={[s.choix, active && s.choixActif]}
              >
                <View style={[s.radio, active && s.radioActif]}>
                  {active ? <View style={s.radioPoint} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.choixTitre}>{politique.titre}</Text>
                  <Text style={s.choixSous}>{politique.sous}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={s.carte}>
          <Text style={s.carteTitre}>DÉPENSES VARIABLES</Text>
          <TouchableOpacity
            onPress={() => store.setVariablesRepetables(!store.variablesRepetables)}
            style={s.choix}
          >
            <View style={[s.radio, store.variablesRepetables && s.radioActif]}>
              {store.variablesRepetables ? <View style={s.radioPoint} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.choixTitre}>Plusieurs règlements par jour</Text>
              <Text style={s.choixSous}>
                Une dépense variable reste disponible dans la saisie même après un premier règlement
                dans la journée.
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={s.carte}>
          <Text style={s.carteTitre}>DONNÉES</Text>
          <Text style={s.aide}>
            Tout est enregistré sur cet appareil. {store.charges.length} charges,{' '}
            {store.entrees.length} entrées, {store.validations.length} opérations suivies.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Ligne({ label, valeur }: { label: string; valeur: string }) {
  return (
    <View style={s.ligne}>
      <Text style={s.ligneLabel}>{label}</Text>
      <Text style={s.ligneValeur}>{valeur}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  contenu: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 32 },
  contenuLarge: { maxWidth: 760, width: '100%', alignSelf: 'center' },
  entete: { gap: 2 },
  surtitre: { fontSize: 12, letterSpacing: 1.5, fontWeight: Weight.heavy, color: Colors.accent },
  titre: { fontSize: 22, fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -0.5 },

  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 8,
    ...Shadow.card,
  },
  carteTitre: { fontSize: 12, letterSpacing: 1.2, fontWeight: Weight.heavy, color: Colors.inkMuted },
  aide: { fontSize: 12, color: Colors.inkMuted, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft, marginTop: 2 },
  champ: {
    borderWidth: 1,
    borderColor: Colors.hairline,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: Typography.sm,
    color: Colors.ink,
    backgroundColor: Colors.canvas,
  },

  ligne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  ligneLabel: { fontSize: Typography.xs, color: Colors.inkSoft },
  ligneValeur: { fontSize: Typography.xs, fontWeight: Weight.heavy, color: Colors.ink },

  choix: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 4 },
  choixActif: {},
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioActif: { borderColor: Colors.accent },
  radioPoint: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.darkSoft },
  choixTitre: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },
  choixSous: { fontSize: 12, color: Colors.inkMuted, lineHeight: 18 },

  boutonSecondaire: {
    marginTop: 4,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
  },
  boutonSecondaireTexte: { fontSize: 12.5, fontWeight: Weight.heavy, color: Colors.accent },
});
