import {calculerResultats} from '../domain/resultats';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import Modal from '../jyo/FinancialModal';
/**
 * Studio de réajustement (spec D03) — ouvert depuis une alerte.
 *
 * On teste l'effet d'une réduction de charge **avant** de toucher au plan réel :
 * l'utilisateur voit l'ISF et la capacité à tenir simulés, puis applique s'il le veut.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { construireDiagnostic, evaluerCapaciteATenir, formaterDate } from '../domain/diagnostic';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

const POURCENTAGES = [5, 10, 20];

export default function StudioAjustement({
  visible,
  onClose,
  chargeId,
  onTermine,
}: {
  visible: boolean;
  onClose: () => void;
  chargeId?: string;
  onTermine?: (resume: {
    libelle: string;
    montantAvant: number;
    montantApres: number;
    soldeMinAvant: number;
    soldeMinApres: number;
    manqueAvant: number;
    manqueApres: number;
  }) => void;
}) {
  const store = useAppStore();
  const resultats=useResultatsFinanciers();
  const versCapacite=(r:ReturnType<typeof calculerResultats>)=>({statut:r.analyse.etat==='risque'?'rupture' as const:r.analyse.etat==='couvert'?'ok' as const:'fragile' as const,dateRisqueISO:r.analyse.dateRisqueISO,manque:r.analyse.manque,soldeMin:r.analyse.soldeMinimum});
  const grand = estGrandEcran(useBreakpoint());
  const [pourcentage, setPourcentage] = useState(10);

  const cible = useMemo(() => {
    if (chargeId) return store.charges.find((charge) => charge.id === chargeId) ?? null;
    return [...store.charges].sort((a, b) => b.montant - a.montant)[0] ?? null;
  }, [chargeId, store.charges, store.programmes]);

  const entrees = useMemo(
    () => ({
      charges: store.charges,
      entrees: store.entrees,
      engagements: store.engagements,
      besoins: store.besoins,
      investissements: store.investissements,
      epargnesRegulieres: store.epargnesRegulieres,
      soldeInitial: store.soldeActuel,
     programmes: store.programmes }),
    [store],
  );

  const adapterMini=(base:ReturnType<typeof evaluerCapaciteATenir>,d:NonNullable<typeof store.diagnosticMini>)=>({...base,statut:d.dateRisqueMini?'rupture' as const:!d.projectionComplete?'fragile' as const:'stable' as const,dateRisqueISO:d.dateRisqueMini||null,manque:d.manqueMini||0,soldeMin:d.soldeMin});
  const avant = useMemo(() => {const base=evaluerCapaciteATenir(entrees);return versCapacite(resultats);}, [entrees,resultats]);

  const apres = useMemo(() => {
    if (!cible) return avant;
    const chargesModifiees = store.charges.map((charge) =>
      charge.id === cible.id
        ? { ...charge, montant: Math.max(0, Math.round(charge.montant * (1 - pourcentage / 100))) }
        : charge,
    );
    const base=evaluerCapaciteATenir({ ...entrees, charges: chargesModifiees });return store.simulerMini?adapterMini(base,store.simulerMini(chargesModifiees)):versCapacite(calculerResultats({...store,charges:chargesModifiees},resultats.finISO));
  }, [avant, cible, entrees, pourcentage, store.charges, store.programmes,resultats.finISO]);

  const gain = avant.manque - apres.manque;
  const gagneUnJour =
    avant.dateRisqueISO && apres.dateRisqueISO ? apres.dateRisqueISO > avant.dateRisqueISO : false;

  const appliquer = () => {
    if (!cible) return;
    const nouveauMontant = Math.max(0, Math.round(cible.montant * (1 - pourcentage / 100)));
    const aujourdhui = new Date();
    const dateEffet = `${aujourdhui.getFullYear()}-${String(aujourdhui.getMonth() + 1).padStart(2, '0')}-${String(aujourdhui.getDate()).padStart(2, '0')}`;
    store.updateCharge(cible.id, { montant: nouveauMontant, dateEffet });

    onTermine?.({
      libelle: cible.libelle,
      montantAvant: cible.montant,
      montantApres: nouveauMontant,
      soldeMinAvant: avant.soldeMin,
      soldeMinApres: apres.soldeMin,
      manqueAvant: avant.manque,
      manqueApres: apres.manque,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.fond} onPress={onClose} />
      <View style={grand ? s.centreur : s.ancrageBas} pointerEvents="box-none">
      <View style={[s.feuille, grand && s.feuilleCentre]}>
        <View style={s.poignee} />
        <View style={s.entete}>
          <View style={{flex:1}}><Text style={s.titre}>Tester un ajustement</Text><Text style={{fontSize:13,color:Colors.inkSoft}}>Jusqu’au {formaterDate(resultats.finISO)}</Text></View>
          <TouchableOpacity onPress={onClose} style={s.fermer}>
            <Text style={s.fermerTexte}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.md }}>
          {cible ? (
            <>
              <Text style={s.intro}>
                Réduire <Text style={{ fontWeight: Weight.heavy }}>{cible.libelle}</Text> (actuellement{' '}
                {formatMontant(cible.montant)}) et voir l'effet avant de l'appliquer.
              </Text>

              <View style={s.pastilles}>
                {POURCENTAGES.map((valeur) => (
                  <TouchableOpacity
                    key={valeur}
                    onPress={() => setPourcentage(valeur)}
                    style={[s.pastille, pourcentage === valeur && s.pastilleActive]}
                  >
                    <Text style={[s.pastilleTexte, pourcentage === valeur && s.pastilleTexteActif]}>
                      −{valeur} %
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={s.comparaison}>
                <View style={s.colonne}>
                  <Text style={s.colonneTitre}>AVANT</Text>
                  <Text style={s.colonneValeur}>
                    {avant.statut === 'rupture'
                      ? `−${formatMontant(avant.manque)}`
                      : formatMontant(avant.soldeMin)}
                  </Text>
                  <Text style={s.colonneSous}>
                    {avant.dateRisqueISO ? `risque le ${formaterDate(avant.dateRisqueISO)}` : 'vous tenez'}
                  </Text>
                </View>

                <Text style={s.fleche}>→</Text>

                <View style={s.colonne}>
                  <Text style={s.colonneTitre}>APRÈS</Text>
                  <Text
                    style={[
                      s.colonneValeur,
                      { color: apres.statut === 'rupture' ? Colors.negative : Colors.positive },
                    ]}
                  >
                    {apres.statut === 'rupture'
                      ? `−${formatMontant(apres.manque)}`
                      : formatMontant(apres.soldeMin)}
                  </Text>
                  <Text style={s.colonneSous}>
                    {apres.dateRisqueISO ? `risque le ${formaterDate(apres.dateRisqueISO)}` : 'vous tenez'}
                  </Text>
                </View>
              </View>

              <View style={s.resultat}>
                <Text style={s.resultatTexte}>
                  {gagneUnJour
                    ? `Le risque est repoussé au ${formaterDate(apres.dateRisqueISO || '')}.`
                    : apres.statut === 'ok' && avant.statut !== 'ok'
                      ? 'Cet ajustement supprime le risque sur l’horizon.'
                      : gain > 0
                        ? `Manque réduit de ${formatMontant(gain)}.`
                        : 'Cet ajustement ne suffit pas à lui seul.'}
                </Text>
              </View>

              <TouchableOpacity style={s.principal} onPress={appliquer}>
                <Text style={s.principalTexte}>
                  Appliquer (−{formatMontant(cible.montant - Math.round(cible.montant * (1 - pourcentage / 100)))})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.secondaire} onPress={onClose}>
                <Text style={s.secondaireTexte}>Ne rien changer</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={s.intro}>
              Aucune charge à ajuster pour l'instant. Ajoutez d'abord vos dépenses dans Finances.
            </Text>
          )}
        </ScrollView>
      </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  fond: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,18,32,0.45)' },
  ancrageBas: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  centreur: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  feuilleCentre: {
    position: 'relative',
    left: undefined,
    right: undefined,
    bottom: undefined,
    width: 520,
    maxWidth: '100%',
    borderRadius: Radius.xl,
    paddingBottom: Spacing.lg,
  },
  feuille: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '86%',
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    paddingBottom: 26,
    gap: 10,
    ...Shadow.card,
  },
  poignee: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray200,
    marginBottom: 4,
  },
  entete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titre: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink },
  fermer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fermerTexte: { fontSize: 14, fontWeight: Weight.heavy, color: Colors.inkSoft },
  intro: { fontSize: Typography.sm, color: Colors.inkSoft, lineHeight: 19 },

  pastilles: { flexDirection: 'row', gap: 6 },
  pastille: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.hairline,
    alignItems: 'center',
  },
  pastilleActive: { backgroundColor: Colors.darkSoft, borderColor: Colors.accent },
  pastilleTexte: { fontSize: 13, fontWeight: Weight.strong, color: Colors.inkSoft },
  pastilleTexteActif: { color: Colors.white },

  comparaison: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.canvas,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
  },
  colonne: { flex: 1, alignItems: 'center', gap: 2 },
  colonneTitre: { fontSize: 12, letterSpacing: 1, fontWeight: Weight.heavy, color: Colors.inkMuted },
  colonneValeur: { fontSize: Typography.base, fontWeight: '600', color: Colors.ink },
  colonneSous: { fontSize: 12, color: Colors.inkMuted, textAlign: 'center' },
  fleche: { fontSize: 16, color: Colors.inkMuted },

  resultat: { backgroundColor: Colors.accentSoft, borderRadius: Radius.md, padding: Spacing.md },
  resultatTexte: { fontSize: Typography.xs, color: Colors.accent, fontWeight: Weight.strong, lineHeight: 18 },

  principal: {
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  principalTexte: { color: Colors.white, fontSize: Typography.sm, fontWeight: Weight.heavy },
  secondaire: { paddingVertical: 10, alignItems: 'center' },
  secondaireTexte: { color: Colors.inkSoft, fontSize: Typography.sm, fontWeight: Weight.strong },
});
