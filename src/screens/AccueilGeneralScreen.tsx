/**
 * Accueil général — ouvert par le logo F4.
 * Il regroupe ce qui n'appartient pas au menu quotidien : parcours guidé,
 * besoins, engagements, programmes, financement et paramètres.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { Icone, type NomIcone } from '../components/Icone';
import { useAppStore } from '../store/useAppStore';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';
import { formatMontant } from '../utils/finance';

type Entree = {
  cle: string;
  titre: string;
  sous: string;
  icone: NomIcone;
  valeur?: string;
  onPress: () => void;
  aVenir?: boolean;
};

export default function AccueilGeneralScreen({
  onFocus, onParcours,
  onProgrammes,
  onConnect,
  onBesoins,
  onEngagements,
  onFinancement,
  onParametres,
}: {
  onFocus:()=>void; onParcours: () => void;
  onProgrammes: () => void;
  onConnect: () => void;
  onBesoins: () => void;
  onEngagements: () => void;
  onFinancement: () => void;
  onParametres: () => void;
}) {
  const store = useAppStore();
  const grand = estGrandEcran(useBreakpoint());

  const entrees: Entree[] = [
    {
      cle: 'parcours',
      titre: 'Mon parcours',
      sous: 'Consultation · Diagnostic · Feuille de route',
      icone: 'plan',
      onPress: onParcours,
    },
    {
      cle: 'besoins',
      titre: 'Mes besoins',
      sous: 'Financement · Priorité · Réalisation',
      icone: 'economie',
      valeur: `${store.besoins.length}`,
      onPress: onBesoins,
    },
    {
      cle: 'engagements',
      titre: 'Mes engagements',
      sous: 'Dettes · Échéances · Règlements',
      icone: 'journal',
      valeur: `${store.engagements.length}`,
      onPress: onEngagements,
    },
    {
      cle: 'programmes',
      titre: 'Mes programmes',
      sous: 'Préparer · Financer · Suivre mes projets',
      icone: 'prevoir',
      onPress: onProgrammes,
    },
    {cle:'connect',titre:'F4 Connect',sous:'Foyer · Projets partagés · Dons',icone:'programme',onPress:onConnect},
    {
      cle: 'financement',
      titre: 'Épargne & investissements',
      sous: 'Soldes · Transferts · Retours',
      icone: 'epargne',
      valeur: formatMontant(store.epargne.solde),
      onPress: onFinancement,
    },
    {
      cle: 'parametres',
      titre: 'Paramètres & journal',
      sous: 'Règles · Profil · Traçabilité',
      icone: 'reglage',
      onPress: onParametres,
    },
  ];

  return (
    <View style={s.racine}>
      <ScrollView contentContainerStyle={[s.contenu, grand && s.contenuLarge]} showsVerticalScrollIndicator={false}>
        <Text style={s.surtitre}>MES ESPACES</Text>
        <Text style={s.titre}>Accueil F4</Text>

        <TouchableOpacity accessibilityRole="button" style={s.reprendre} onPress={onFocus} activeOpacity={0.9}>
          <View style={{ flex: 1 }}>
            <Text style={s.reprendreTitre}>Reprendre ma gestion</Text>
            <Text style={s.reprendreSous}>Retour au menu quotidien</Text>
          </View>
          <Icone nom="fleche" taille={18} couleur={Colors.white} />
        </TouchableOpacity>

        <View style={{ gap: 8 }}>
          {entrees.map((entree) => (
            <TouchableOpacity
              key={entree.cle}
              style={[s.entree, entree.aVenir && { opacity: 0.55 }]}
              onPress={entree.onPress}
              disabled={entree.aVenir}
              activeOpacity={0.85}
            >
              <View style={s.entreeIcone}>
                <Icone nom={entree.icone} taille={17} couleur={Colors.accent} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.entreeTitre}>{entree.titre}</Text>
                <Text style={s.entreeSous}>{entree.sous}</Text>
              </View>
              {entree.valeur ? <Text style={s.entreeValeur}>{entree.valeur}</Text> : null}
              <Icone nom="fleche" taille={16} couleur={Colors.inkMuted} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  contenu: { padding: Spacing.md, gap: Spacing.sm, paddingBottom: 32 },
  contenuLarge: { maxWidth: 760, width: '100%', alignSelf: 'center' },
  surtitre: { fontSize: 12, letterSpacing: 1.5, fontWeight: Weight.heavy, color: Colors.accent },
  titre: { fontSize: 24, fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -0.6 },

  reprendre: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadow.card,
  },
  reprendreTitre: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.white },
  reprendreSous: { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 1 },

  entree: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
  },
  entreeIcone: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entreeTitre: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink },
  entreeSous: { fontSize: 12, color: Colors.inkMuted, marginTop: 1 },
  entreeValeur: { fontSize: Typography.xs, fontWeight: Weight.heavy, color: Colors.inkSoft },
});
