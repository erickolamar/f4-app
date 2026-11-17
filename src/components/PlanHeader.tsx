/**
 * Bandeau de contexte du plan (fixe) : solde réel, progression du jour,
 * imprévu, et la phrase qui dit si le plan tient.
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Typography, Weight } from '../constants/theme';
import { evaluerCapaciteATenir, formaterDate } from '../domain/diagnostic';
import { depensesPrevues, bornesPeriode } from '../domain/periode';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';

const isoAujourdhui = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function PlanHeader({ vue = 'jour' }: { vue?: 'jour' | 'semaine' | 'mois' }) {
  const store = useAppStore();

  const donnees = useMemo(() => {
    const aujourdhui = new Date();
    const prevu = depensesPrevues(store.charges, store.engagements, store.besoins, vue, aujourdhui).total;

    const bornes = bornesPeriode(vue, aujourdhui);
    const isoDe = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const dateDebut = isoDe(bornes.debut);
    const dateFin = isoDe(bornes.fin);

    const validationsPeriode = store.validations.filter(
      (validation) => validation.date >= dateDebut && validation.date <= dateFin,
    );
    const paye = validationsPeriode.reduce((somme, validation) => somme + validation.montantReel, 0);
    const imprevu = validationsPeriode
      .filter((validation) => validation.imprévu)
      .reduce((somme, validation) => somme + validation.montantReel, 0);

    const capacite = evaluerCapaciteATenir({
      charges: store.charges,
      entrees: store.entrees,
      engagements: store.engagements,
      besoins: store.besoins,
      investissements: store.investissements,
      epargnesRegulieres: store.epargnesRegulieres,
      soldeInitial: store.soldeActuel,
    });

    return {
      prevu,
      paye,
      imprevu,
      finDeJournee: store.soldeActuel - Math.max(0, prevu - paye),
      capacite,
    };
  }, [store, vue]);

  const avancement = donnees.prevu > 0 ? Math.min(1, donnees.paye / donnees.prevu) : 0;

  return (
    <View style={s.carte}>
      <View style={s.haut}>
        <View style={{ flex: 1 }}>
          <Text style={s.cle}>SOLDE ACTUEL</Text>
          <Text style={s.solde}>{formatMontant(store.soldeActuel)}</Text>
        </View>

        <View style={s.droite}>
          <Text style={s.cleDroite}>PRÉVU À GÉRER</Text>
          <Text style={s.progression}>
            {Math.round(donnees.paye).toLocaleString('fr-FR')} / {Math.round(donnees.prevu).toLocaleString('fr-FR')} FCFA
          </Text>
          <View style={s.barre}>
            <View style={[s.barreRemplissage, { width: `${Math.round(avancement * 100)}%` }]} />
          </View>
        </View>
      </View>

      {donnees.imprevu > 0 ? (
        <Text style={s.imprevu}>Imprévu {formatMontant(donnees.imprevu)}</Text>
      ) : null}

      <Text style={s.synthese}>
        Solde prévu fin de journée {formatMontant(donnees.finDeJournee)} ·{' '}
        {donnees.capacite.statut === 'rupture'
          ? `risque le ${formaterDate(donnees.capacite.dateRisqueISO || '')}`
          : `tu tiens jusqu'au ${formaterDate(donnees.capacite.horizonISO)}`}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  carte: {
    backgroundColor: Colors.darkSoft,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 12,
    gap: 6,
  },
  haut: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cle: { fontSize: 10, letterSpacing: 1.1, fontWeight: Weight.heavy, color: 'rgba(255,255,255,0.55)' },
  solde: { fontSize: 30, fontWeight: '900', color: Colors.white, letterSpacing: -1, marginTop: 1 },
  droite: { flex: 1, alignItems: 'flex-end', gap: 3 },
  cleDroite: { fontSize: 9, letterSpacing: 1, fontWeight: Weight.heavy, color: 'rgba(255,255,255,0.55)' },
  progression: { fontSize: 13, fontWeight: '800', color: Colors.white },
  barre: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  barreRemplissage: { height: 4, borderRadius: 2, backgroundColor: Colors.accentSoft },
  imprevu: { fontSize: 11.5, fontWeight: '800', color: Colors.caution },
  synthese: { fontSize: 10.5, color: 'rgba(255,255,255,0.62)', lineHeight: 15 },
});
