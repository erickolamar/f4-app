/**
 * Bandeau de contexte du plan (fixe) : solde réel, progression du jour,
 * imprévu, et la phrase qui dit si le plan tient.
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Spacing, Typography, Weight } from '../constants/theme';
import { depensesPrevues, bornesPeriode } from '../domain/periode';
import { formatMontant } from '../utils/finance';
import {useConsommationStore as useAppStore} from '../store/useConsommationStore';

export type PeriodePlan = { debut: Date; fin: Date; total: number };

export default function PlanHeader({ vue = 'jour', periodeLibre, onOptions }: {
  vue?: 'jour' | 'semaine' | 'mois';
  periodeLibre?: PeriodePlan | null;
  onOptions?: () => void;
}) {
  const store = useAppStore();

  const donnees = useMemo(() => {
    const aujourdhui = new Date();
    const prevu = periodeLibre?.total ?? store.previsionsMini?.(vue,aujourdhui).total??depensesPrevues(store.charges, store.engagements, store.besoins, vue, aujourdhui, store.programmes).total;

    const bornes = periodeLibre ?? bornesPeriode(vue, aujourdhui);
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

    const payePlanifie=validationsPeriode.filter(v=>!v.imprévu).reduce((n,v)=>n+v.montantReel,0);
    return {
      prevu:store.contexteMini?prevu+payePlanifie:prevu,
      paye,
      payePlanifie,
      restant:store.contexteMini?prevu:Math.max(0,prevu-paye),
      imprevu,
      finDeJournee: store.soldeActuel - (store.contexteMini?prevu:Math.max(0, prevu - paye)),
    };
  }, [store, vue, periodeLibre]);

  const avancement = donnees.prevu > 0 ? Math.min(1, (store.contexteMini?donnees.payePlanifie:donnees.paye) / donnees.prevu) : 0;

  return (
    <View style={s.carte} nativeID="f4-plan-summary">
      <View style={s.haut}>
        <View style={{ flex: 1 }}>
          <Text style={s.cle}>SOLDE ACTUEL</Text>
          <Text style={s.solde}>{formatMontant(store.soldeActuel)}</Text>
        </View>

        <TouchableOpacity onPress={onOptions} style={s.options} accessibilityRole="button" accessibilityLabel="Options du plan">
          <Text style={s.optionsTexte}>⋯</Text>
        </TouchableOpacity>
      </View>

      <View style={s.mesures}>
        <View style={s.mesure}><Text style={s.libelle}>Prévu</Text><Text style={s.valeur} nativeID="f4-plan-prevu">{formatMontant(donnees.prevu)}</Text></View>
        <View style={s.mesure}><Text style={s.libelle}>Payé</Text><Text style={s.valeur}>{formatMontant(donnees.paye)}</Text></View>
        <View style={s.mesure}><Text style={s.libelle}>Reste</Text><Text style={[s.valeur, { color: Colors.accent }]}>{formatMontant(donnees.restant)}</Text></View>
      </View>
      {donnees.prevu > 0 ? <View style={s.barre}><View style={[s.barreRemplissage, { width: `${Math.round(avancement * 100)}%` }]} /></View> : null}

      {donnees.imprevu > 0 ? (
        <Text style={s.imprevu}>Imprévu {formatMontant(donnees.imprevu)}</Text>
      ) : null}

      {donnees.prevu > 0 || donnees.paye > 0 ? <Text style={s.synthese}>Solde après la période : {formatMontant(donnees.finDeJournee)}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  carte: {
    backgroundColor: Colors.darkSoft,
    paddingHorizontal: Spacing.md,
    paddingTop: 4,
    paddingBottom: 8,
    gap: 4,
  },
  haut: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cle: { fontSize: 12, letterSpacing: 1, fontWeight: Weight.heavy, color: Colors.inkSoft },
  solde: { fontSize: 23, fontWeight: '600', color: Colors.white, letterSpacing: -0.5 },
  options: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  optionsTexte: { fontSize: 27, color: Colors.inkSoft },
  mesures: { flexDirection: 'row', gap: 12 },
  mesure: { flex: 1, minWidth: 0, gap: 1 },
  libelle: { fontSize: 12, color: Colors.inkSoft },
  valeur: { fontSize: 15, fontWeight: Weight.heavy, color: Colors.ink },
  barre: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  barreRemplissage: { height: 4, borderRadius: 2, backgroundColor: Colors.accent },
  imprevu: { fontSize: 12.5, fontWeight: '600', color: Colors.caution },
  synthese: { fontSize: 12, color: Colors.inkSoft, lineHeight: 18 },
});
