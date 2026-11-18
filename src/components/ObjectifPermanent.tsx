/**
 * Objectif permanent (spec F05) : dans toute la zone de suivi, l'utilisateur
 * voit s'il tient son objectif — tenir jusqu'au prochain revenu sûr.
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Spacing, Typography, Weight } from '../constants/theme';
import { evaluerCapaciteATenir, formaterDate } from '../domain/diagnostic';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';

export default function ObjectifPermanent() {
  const store = useAppStore();

  const capacite = useMemo(
    () =>
      evaluerCapaciteATenir({
        charges: store.charges,
        entrees: store.entrees,
        engagements: store.engagements,
        besoins: store.besoins,
        investissements: store.investissements,
        epargnesRegulieres: store.epargnesRegulieres,
        soldeInitial: store.soldeActuel,
       programmes: store.programmes }),
    [store.charges, store.entrees, store.engagements, store.besoins, store.investissements, store.epargnesRegulieres, store.soldeActuel, store.programmes],
  );

  const aDesDonnees = [store.charges, store.entrees, store.engagements, store.besoins,
    store.investissements, store.epargnesRegulieres, store.programmes].some(items => Array.isArray(items) ? items.length > 0 : items.items.length > 0);
  if (!aDesDonnees) return <View style={s.bandeau}><View style={[s.point, { backgroundColor: Colors.inkMuted }]} /><Text style={s.objectif}>Diagnostic à compléter</Text></View>;

  const couleur =
    capacite.statut === 'rupture'
      ? Colors.negative
      : capacite.statut === 'fragile'
        ? Colors.caution
        : Colors.positive;

  const libelleStatut =
    capacite.statut === 'rupture'
      ? `Risque le ${formaterDate(capacite.dateRisqueISO || '')}`
      : capacite.statut === 'fragile'
        ? 'Marge fragile'
        : 'Dans le rythme';

  return (
    <View style={s.bandeau}>
      <View style={[s.point, { backgroundColor: couleur }]} />
      <Text style={s.objectif} numberOfLines={1}>
        Tenir jusqu'au {formaterDate(capacite.horizonISO)}
      </Text>
      <View style={s.separateur} />
      <Text style={[s.statut, { color: couleur }]} numberOfLines={1}>
        {libelleStatut}
      </Text>
      <Text style={s.montant} numberOfLines={1}>
        {capacite.statut === 'rupture'
          ? `−${formatMontant(capacite.manque)}`
          : formatMontant(capacite.soldeMin)}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  bandeau: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8, flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  point: { width: 7, height: 7, borderRadius: 4 },
  objectif: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft, flexShrink: 1 },
  separateur: { width: 1, height: 10, backgroundColor: Colors.hairline, marginHorizontal: 2 },
  statut: { fontSize: 12, fontWeight: Weight.heavy, flexShrink: 1 },
  montant: { marginLeft: 'auto', fontSize: 12, fontWeight: Weight.heavy, color: Colors.ink },
});
