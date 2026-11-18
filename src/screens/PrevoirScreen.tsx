/**
 * Écran « Prévoir » : deux vues.
 *  - Projection : courbe passé + futur du solde, faits clés de la période.
 *  - Rapports : les décisions et les rapports déjà produits.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { construireDiagnostic, formaterDate } from '../domain/diagnostic';
import { construireRapport } from '../domain/rapport';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';
import { Icone } from '../components/Icone';

type Vue = 'projection' | 'rapports';

export default function PrevoirScreen() {
  const store = useAppStore();
  const grand = estGrandEcran(useBreakpoint());
  const [vue, setVue] = useState<Vue>('projection');
  const [detail, setDetail] = useState(false);

  const entrees = {
    charges: store.charges,
    entrees: store.entrees,
    engagements: store.engagements,
    besoins: store.besoins,
    investissements: store.investissements,
    epargnesRegulieres: store.epargnesRegulieres,
    soldeInitial: store.soldeActuel,
   programmes: store.programmes };

  // Passé : on remonte le solde à partir des validations enregistrées.
  const points = useMemo(() => {
    const aujourdhui = new Date();
    aujourdhui.setHours(0, 0, 0, 0);

    const passe: { jour: number; valeur: number }[] = [];
    let solde = store.soldeActuel;
    const parJour = new Map<string, number>();
    for (const validation of store.validations) {
      parJour.set(validation.date, (parJour.get(validation.date) || 0) + validation.montantReel);
    }

    const valeursPasse: number[] = [];
    for (let recul = 30; recul >= 0; recul -= 1) {
      const jour = new Date(aujourdhui);
      jour.setDate(aujourdhui.getDate() - recul);
      const cle = `${jour.getFullYear()}-${String(jour.getMonth() + 1).padStart(2, '0')}-${String(jour.getDate()).padStart(2, '0')}`;
      valeursPasse.unshift(solde);
      solde += parJour.get(cle) || 0;
    }
    valeursPasse.forEach((valeur, index) => passe.push({ jour: index, valeur }));

    const fin = new Date(aujourdhui);
    fin.setDate(fin.getDate() + 60);
    const projection = construireDiagnostic(entrees, aujourdhui, fin);

    const futur = projection.serie
      .filter((_, index) => index % 2 === 0)
      .map((jour, index) => ({ jour: passe.length + index, valeur: jour.solde }));

    return { passe, futur, indexAujourdhui: passe.length - 1 };
  }, [store]);

  const rapportMois = useMemo(
    () => construireRapport(store.charges, store.validations, store.engagements, store.besoins, 'mois', new Date(), store.programmes),
    [store],
  );

  const decisions = useMemo(
    () => [...store.journal].slice(-12).reverse(),
    [store.journal],
  );

  const impayes = store.validations.filter((validation) => validation.imprévu).length;

  return (
    <View style={s.racine}>
      <View style={[s.contenu, grand && s.contenuLarge]}>
        <View style={s.entete}>
          <Text style={s.surtitre}>SUIVI</Text>
          <Text style={s.titre}>Réalité & prévision</Text>
        </View>

        <View style={s.segments}>
          <TouchableOpacity
            onPress={() => setVue('projection')}
            style={[s.segment, vue === 'projection' && s.segmentActif]}
          >
            <Text style={[s.segmentTexte, vue === 'projection' && s.segmentTexteActif]}>
              Projection
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setVue('rapports')}
            style={[s.segment, vue === 'rapports' && s.segmentActif]}
          >
            <Text style={[s.segmentTexte, vue === 'rapports' && s.segmentTexteActif]}>
              Rapports
            </Text>
          </TouchableOpacity>
        </View>

        {vue === 'projection' ? (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.md }}>
            <View style={s.carte}>
              <Text style={s.carteTitre}>ÉVOLUTION DU SOLDE</Text>
              <Courbe passe={points.passe} futur={points.futur} indexAujourdhui={points.indexAujourdhui} />
              <View style={s.legende}>
                <View style={s.legendeItem}>
                  <View style={[s.legendeTrait, { backgroundColor: Colors.inkMuted }]} />
                  <Text style={s.legendeTexte}>30 derniers jours</Text>
                </View>
                <View style={s.legendeItem}>
                  <View style={[s.legendeTrait, { backgroundColor: Colors.darkSoft }]} />
                  <Text style={s.legendeTexte}>60 prochains jours</Text>
                </View>
              </View>
            </View>

            <View style={s.duo}>
              <View style={s.cartePetite}>
                <Text style={s.carteTitre}>SOLDE ACTUEL</Text>
                <Text style={s.grandChiffre}>{formatMontant(store.soldeActuel)}</Text>
              </View>
              <View style={s.cartePetite}>
                <Text style={s.carteTitre}>IMPRÉVUS (30 J)</Text>
                <Text style={[s.grandChiffre, { color: Colors.caution }]}>{impayes}</Text>
              </View>
            </View>

            <View style={s.carte}>
              <Text style={s.carteTitre}>CE MOIS</Text>
              <Ligne label="Prévu" valeur={formatMontant(rapportMois.prevu)} />
              <Ligne label="Dépensé" valeur={formatMontant(rapportMois.reel)} />
              <Ligne
                label="Écart"
                valeur={`${rapportMois.ecart > 0 ? '+' : ''}${formatMontant(rapportMois.ecart)}`}
                couleur={rapportMois.ecart > 0 ? Colors.negative : Colors.positive}
              />
              <Ligne label="Respect du planning" valeur={`${rapportMois.tauxRespect} %`} />
            </View>

            <TouchableOpacity onPress={() => setDetail(!detail)} style={s.voirPlus}>
              <Text style={s.voirPlusTexte}>{detail ? 'Voir moins' : 'Voir plus de détails'}</Text>
            </TouchableOpacity>

            {detail ? (
              <View style={s.carte}>
                <Text style={s.carteTitre}>DÉTAIL</Text>
                <Ligne label="Charges suivies" valeur={String(store.charges.length)} />
                <Ligne label="Entrées suivies" valeur={String(store.entrees.length)} />
                <Ligne label="Engagements" valeur={String(store.engagements.length)} />
                <Ligne label="Besoins planifiés" valeur={String(store.besoins.length)} />
                <Ligne label="Épargne" valeur={formatMontant(store.epargne.solde)} />
              </View>
            ) : null}
          </ScrollView>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.md }}>
            <View style={s.carte}>
              <Text style={s.carteTitre}>RAPPORT DU MOIS</Text>
              <Ligne label="Respect du planning" valeur={`${rapportMois.tauxRespect} %`} />
              <Ligne label="Écart" valeur={formatMontant(rapportMois.ecart)} />
              <Ligne label="Imprévus" valeur={`${rapportMois.nbImprevus} · ${formatMontant(rapportMois.montantImprevus)}`} />
            </View>

            <View style={s.carte}>
              <Text style={s.carteTitre}>DÉCISIONS RÉCENTES</Text>
              {decisions.length === 0 ? (
                <Text style={s.vide}>Aucune décision enregistrée pour l'instant.</Text>
              ) : (
                decisions.map((entree) => (
                  <View key={entree.id} style={s.decision}>
                    <Icone nom="journal" taille={14} couleur={Colors.inkMuted} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={s.decisionLibelle} numberOfLines={1}>
                        {entree.libelle}
                      </Text>
                      <Text style={s.decisionDate}>{formaterDate(entree.dateHeure.slice(0, 10))}</Text>
                    </View>
                    <Text style={s.decisionType}>{entree.typeObjet}</Text>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function Ligne({ label, valeur, couleur }: { label: string; valeur: string; couleur?: string }) {
  return (
    <View style={s.ligne}>
      <Text style={s.ligneLabel}>{label}</Text>
      <Text style={[s.ligneValeur, couleur ? { color: couleur } : null]}>{valeur}</Text>
    </View>
  );
}

function Courbe({
  passe,
  futur,
  indexAujourdhui,
}: {
  passe: { jour: number; valeur: number }[];
  futur: { jour: number; valeur: number }[];
  indexAujourdhui: number;
}) {
  const largeur = 320;
  const hauteur = 130;
  const tous = [...passe, ...futur];
  const valeurs = tous.map((point) => point.valeur);
  const min = Math.min(...valeurs, 0);
  const max = Math.max(...valeurs, 1);
  const etendue = max - min || 1;

  const projeter = (point: { jour: number; valeur: number }) => ({
    x: (point.jour / Math.max(tous.length - 1, 1)) * largeur,
    y: hauteur - ((point.valeur - min) / etendue) * hauteur,
  });

  const trace = (points: { jour: number; valeur: number }[]) =>
    points
      .map((point, index) => {
        const { x, y } = projeter(point);
        return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const zero = hauteur - ((0 - min) / etendue) * hauteur;
  const xAujourdhui = (indexAujourdhui / Math.max(tous.length - 1, 1)) * largeur;

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={largeur} height={hauteur}>
        {zero >= 0 && zero <= hauteur ? (
          <Line x1={0} y1={zero} x2={largeur} y2={zero} stroke={Colors.hairline} strokeWidth={1} strokeDasharray="4 4" />
        ) : null}
        <Rect x={xAujourdhui} y={0} width={1} height={hauteur} fill={Colors.hairline} />
        <Path d={trace(passe)} stroke={Colors.inkMuted} strokeWidth={2} fill="none" />
        <Path d={trace(futur)} stroke={Colors.accent} strokeWidth={2.5} fill="none" />
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  contenu: { flex: 1, padding: Spacing.md, gap: Spacing.sm },
  contenuLarge: { maxWidth: 900, width: '100%', alignSelf: 'center' },
  entete: { gap: 2 },
  surtitre: { fontSize: 12, letterSpacing: 1.5, fontWeight: Weight.heavy, color: Colors.accent },
  titre: { fontSize: 22, fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -0.5 },

  segments: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  segment: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  segmentActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  segmentTexte: { fontSize: 13, fontWeight: Weight.strong, color: Colors.inkSoft },
  segmentTexteActif: { color: Colors.white },

  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 6,
    ...Shadow.card,
  },
  cartePetite: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 2,
    ...Shadow.card,
  },
  duo: { flexDirection: 'row', gap: 10 },
  carteTitre: { fontSize: 12, letterSpacing: 1.2, fontWeight: Weight.heavy, color: Colors.inkMuted },
  grandChiffre: { fontSize: Typography.lg, fontWeight: '600', color: Colors.ink, letterSpacing: -0.4 },

  legende: { flexDirection: 'row', gap: 14, justifyContent: 'center', marginTop: 2 },
  legendeItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendeTrait: { width: 14, height: 3, borderRadius: 2 },
  legendeTexte: { fontSize: 12, color: Colors.inkMuted },

  ligne: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  ligneLabel: { fontSize: Typography.xs, color: Colors.inkSoft },
  ligneValeur: { fontSize: Typography.xs, fontWeight: Weight.heavy, color: Colors.ink },

  voirPlus: { alignItems: 'center', paddingVertical: 6 },
  voirPlusTexte: { fontSize: 12.5, fontWeight: Weight.strong, color: Colors.accent },
  vide: { fontSize: Typography.xs, color: Colors.inkMuted },

  decision: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  decisionLibelle: { fontSize: Typography.xs, color: Colors.ink },
  decisionDate: { fontSize: 12, color: Colors.inkMuted },
  decisionType: { fontSize: 12, color: Colors.inkMuted, textTransform: 'uppercase' },
});
