import Modal from '../jyo/FinancialModal';
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Animated, Pressable, Platform, Alert, Share,
  ActivityIndicator, Dimensions,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useConsommationStore as useAppStore} from '../store/useConsommationStore';
import { Button, Card, ISFIndicator, SelectPill, Divider } from '../shared/UI';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import {
  genererProjection, calculerISF, detecterPeriodesDifficiles,
  getDatesForPeriode, formatMontant, montantChargePeriode,
  montantEntreePeriode, JourProjection,
} from '../utils/finance';
import { format, parseISO, addDays } from 'date-fns';
import { fr } from 'date-fns/locale';

const { width } = Dimensions.get('window');
const HEADER_COLOR = '#1565C0';

// ── expo-print / expo-sharing pour PDF ──────────────────────
let Print: any = null;
let Sharing: any = null;

// ════════════════════════════════════════════════════════════
// 1️⃣ PROJECTION FINANCIÈRE SCREEN
// ════════════════════════════════════════════════════════════
function ProjectionFinanciereScreen({
  isf, totalEntrees, totalSorties, projection, debut, fin, store,
}: {
  isf: number;
  totalEntrees: number;
  totalSorties: number;
  projection: JourProjection[];
  debut: Date;
  fin: Date;
  store: any;
}) {
  const dernierJour = projection.length > 0 ? projection[projection.length - 1] : null;
  const premierJourNegatif = projection.find(j => j.solde < 0);

  const isfColor = isf >= 20 ? '#F1C777' : isf >= 0 ? '#D97706' : '#DC2626';
  const isfLabel = isf >= 20 ? 'BON ✅' : isf >= 0 ? 'FAIBLE ⚠️' : 'INSUFFISANT ❌';

  const soldeInitial = store.soldeActuel;
  const soldeFinal = dernierJour?.solde || 0;
  const evolution = soldeFinal - soldeInitial;

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* ISF Principal */}
      <View style={pfs.isfContainer}>
        <Text style={pfs.isfLabel}>Indice de Sécurité Financière</Text>
        <View style={pfs.isfCircle}>
          <Text style={pfs.isfValue}>{isf.toFixed(1)}%</Text>
        </View>
        <Text style={[pfs.isfStatus, { color: isfColor }]}>{isfLabel}</Text>
        <Text style={pfs.isfHint}>
          {isf >= 20
            ? 'Situation financière stable et sécurisée'
            : isf >= 0
            ? 'Votre marge de sécurité est faible'
            : 'Situation critique : dépenses > revenus'}
        </Text>
      </View>

      <View style={pfs.divider} />

      {/* Synthèse Période */}
      <Card>
        <Text style={pfs.cardTitle}>Synthèse de la période</Text>
        <Text style={pfs.periodText}>
          {format(debut, 'd MMMM yyyy', { locale: fr })} → {format(fin, 'd MMMM yyyy', { locale: fr })}
        </Text>

        <View style={pfs.summaryGrid}>
          <View style={pfs.summaryItem}>
            <Text style={pfs.summaryLabel}>Solde initial</Text>
            <Text style={[pfs.summaryValue, { color: Colors.black }]}>
              {formatMontant(soldeInitial)}
            </Text>
          </View>
          <View style={pfs.summaryItem}>
            <Text style={pfs.summaryLabel}>Solde final</Text>
            <Text style={[pfs.summaryValue, { color: soldeFinal < 0 ? Colors.danger : Colors.success }]}>
              {formatMontant(soldeFinal)}
            </Text>
          </View>
          <View style={pfs.summaryItem}>
            <Text style={pfs.summaryLabel}>Évolution</Text>
            <Text style={[pfs.summaryValue, { color: evolution >= 0 ? Colors.success : Colors.danger }]}>
              {evolution >= 0 ? '+' : ''}{formatMontant(evolution)}
            </Text>
          </View>
        </View>
      </Card>

      {/* Entrées vs Sorties */}
      <Card>
        <Text style={pfs.cardTitle}>Flux financier</Text>
        <View style={pfs.flowRow}>
          <View style={pfs.flowItem}>
            <Text style={pfs.flowIcon}>↓</Text>
            <Text style={pfs.flowLabel}>Entrées</Text>
            <Text style={[pfs.flowAmount, { color: Colors.success }]}>
              +{formatMontant(totalEntrees)}
            </Text>
          </View>
          <View style={pfs.flowDividerV} />
          <View style={pfs.flowItem}>
            <Text style={pfs.flowIcon}>↑</Text>
            <Text style={pfs.flowLabel}>Sorties</Text>
            <Text style={[pfs.flowAmount, { color: Colors.danger }]}>
              -{formatMontant(totalSorties)}
            </Text>
          </View>
        </View>
      </Card>

      {/* Détail des charges */}
      <Card>
        <Text style={pfs.cardTitle}>Charges principales</Text>
        {store.charges && store.charges.length > 0 ? (
          <View>
            {store.charges.slice(0, 5).map((c: any, i: number) => (
              <View key={i} style={pfs.chargeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={pfs.chargeLabel}>{c.libelle}</Text>
                  <Text style={pfs.chargeCategory}>{c.categorie || c.periode}</Text>
                </View>
                <Text style={pfs.chargeAmount}>{formatMontant(c.montant)}</Text>
              </View>
            ))}
            {store.charges.length > 5 && (
              <Text style={pfs.moreText}>+{store.charges.length - 5} autre(s)</Text>
            )}
          </View>
        ) : (
          <Text style={{ color: Colors.gray400 }}>Aucune charge enregistrée</Text>
        )}
      </Card>

      {/* Alerte solde négatif */}
      {premierJourNegatif && (
        <View style={pfs.alertBox}>
          <Text style={pfs.alertIcon}>⚠️</Text>
          <View style={{ flex: 1 }}>
            <Text style={pfs.alertTitle}>Solde négatif détecté</Text>
            <Text style={pfs.alertText}>
              À partir du {format(parseISO(premierJourNegatif.dateStr), 'd MMMM yyyy', { locale: fr })}
            </Text>
          </View>
        </View>
      )}

      {/* Interprétation */}
      <Card style={{ backgroundColor: Colors.card, borderLeftWidth: 4, borderLeftColor: Colors.cautionSoft }}>
        <Text style={[pfs.cardTitle, { color: Colors.caution }]}>💡 Interprétation</Text>
        <Text style={pfs.interpretationText}>
          {isf >= 20
            ? 'Votre projection montre une situation stable. Continuez à suivre vos dépenses et à réduire les charges non essentielles.'
            : isf >= 0
            ? 'Votre marge de sécurité est faible. Essayez d\'augmenter vos revenus ou de réduire vos dépenses pour améliorer votre situation.'
            : 'Situation critique : vos dépenses dépassent largement vos revenus. Action urgente nécessaire pour équilibrer votre budget.'}
        </Text>
      </Card>
    </ScrollView>
  );
}

// ════════════════════════════════════════════════════════════
// 2️⃣ JOURS DIFFICILES SCREEN
// ════════════════════════════════════════════════════════════
function JoursDifficilesScreen({
  projection, periodesDifficiles,
}: {
  projection: JourProjection[];
  periodesDifficiles: any[];
}) {
  const premierJourNegatif = projection.find(j => j.solde < 0);
  const totalDaysNegative = projection.filter(j => j.solde < 0).length;

  if (periodesDifficiles.length === 0) {
    return (
      <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingTop: Spacing.xl }}>
        <Card style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: 48, marginBottom: Spacing.md }}>✅</Text>
          <Text style={jds.emptyTitle}>Pas de période difficile</Text>
          <Text style={jds.emptyText}>
            Votre projection montre un solde positif sur toute la période. Bien joué !
          </Text>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header Summary */}
      <Card style={{ backgroundColor: Colors.card, borderLeftWidth: 4, borderLeftColor: Colors.danger }}>
        <Text style={[jds.cardTitle, { color: Colors.danger }]}>
          ⚠️ {periodesDifficiles.length} période(s) difficile(s) détectée(s)
        </Text>
        {premierJourNegatif && (
          <View style={jds.summaryBox}>
            <Text style={jds.summaryLabel}>Prochain jour difficile</Text>
            <Text style={jds.summaryDate}>
              {format(parseISO(premierJourNegatif.dateStr), 'd MMMM yyyy', { locale: fr })}
            </Text>
          </View>
        )}
        <View style={jds.statsRow}>
          <View style={jds.statItem}>
            <Text style={jds.statValue}>{totalDaysNegative}</Text>
            <Text style={jds.statLabel}>Jours négatifs</Text>
          </View>
          <View style={jds.statItem}>
            <Text style={jds.statValue}>{periodesDifficiles.length}</Text>
            <Text style={jds.statLabel}>Périodes</Text>
          </View>
        </View>
      </Card>

      {/* Périodes List */}
      {periodesDifficiles.map((periode, idx) => {
        const montantTotal = periode.montantNecessaire;
        return (
          <Card key={idx} style={{ borderLeftWidth: 4, borderLeftColor: Colors.danger }}>
            <View style={jds.periodHeader}>
              <View>
                <Text style={jds.periodNumber}>Période {idx + 1}</Text>
                <Text style={jds.periodDates}>
                  {format(parseISO(periode.debut), 'd MMM', { locale: fr })} →{' '}
                  {format(parseISO(periode.fin), 'd MMM yyyy', { locale: fr })}
                </Text>
              </View>
              <Text style={[jds.periodAmount, { color: Colors.danger }]}>
                -{formatMontant(montantTotal)}
              </Text>
            </View>

            <Divider style={{ marginVertical: Spacing.sm }} />

            <View style={jds.periodDetailRow}>
              <View style={jds.periodDetailItem}>
                <Text style={jds.periodDetailLabel}>⏰ Durée</Text>
                <Text style={jds.periodDetailValue}>{periode.jours} jour(s)</Text>
              </View>
              <View style={jds.periodDetailItem}>
                <Text style={jds.periodDetailLabel}>💰 Manque</Text>
                <Text style={jds.periodDetailValue}>{formatMontant(montantTotal)}</Text>
              </View>
              <View style={jds.periodDetailItem}>
                <Text style={jds.periodDetailLabel}>📅 Fréquence</Text>
                <Text style={jds.periodDetailValue}>
                  {Math.round((periode.jours / 30) * 100)}% du mois
                </Text>
              </View>
            </View>

            {/* Conseil */}
            <View style={jds.adviceBox}>
              <Text style={jds.adviceIcon}>💡</Text>
              <View style={{ flex: 1 }}>
                <Text style={jds.adviceTitle}>Conseil</Text>
                <Text style={jds.adviceText}>
                  Préparez-vous en augmentant vos revenus, réduisant les dépenses ou en créant une réserve
                  d'urgence avant cette période.
                </Text>
              </View>
            </View>
          </Card>
        );
      })}

      {/* Recommendation */}
      <Card style={{ backgroundColor: Colors.accentSoft, borderLeftWidth: 4, borderLeftColor: Colors.blue }}>
        <Text style={[jds.cardTitle, { color: Colors.blue }]}>📊 Recommandations</Text>
        <View style={jds.recommendationList}>
          <Text style={jds.recommendationItem}>
            • Construire une réserve d'urgence de{' '}
            <Text style={{ fontWeight: '600' }}>
              {formatMontant(
                Math.max(...periodesDifficiles.map(p => p.montantNecessaire))
              )}
            </Text>
          </Text>
          <Text style={jds.recommendationItem}>
            • Lissez vos dépenses sur l'année ou augmentez vos revenus
          </Text>
          <Text style={jds.recommendationItem}>
            • Suivez votre solde quotidiennement pendant ces périodes
          </Text>
        </View>
      </Card>
    </ScrollView>
  );
}

// ════════════════════════════════════════════════════════════
// 3️⃣ INDICE SÉCURITÉ FINANCIÈRE SCREEN
// ════════════════════════════════════════════════════════════
function IndiceSecuriteScreen({
  isf, totalEntrees, totalSorties,
}: {
  isf: number;
  totalEntrees: number;
  totalSorties: number;
  projection: JourProjection[];
}) {
  const marge = totalEntrees - totalSorties;

  const getISFStatus = (value: number) => {
    if (value >= 60) return { label: 'Excellent', color: Colors.positive, emoji: '🌟' };
    if (value >= 40) return { label: 'Bon', color: Colors.positive, emoji: '✅' };
    if (value >= 20) return { label: 'Acceptable', color: Colors.caution, emoji: '⚠️' };
    if (value >= 0) return { label: 'Insuffisant', color: Colors.negative, emoji: '❌' };
    return { label: 'Critique', color: Colors.negative, emoji: '🚨' };
  };

  const status = getISFStatus(isf);
  const normalizedISF = Math.max(-20, Math.min(isf, 60));
  const rotation = -180 + ((normalizedISF + 20) / 80) * 360;

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Gauge Principal */}
      <View style={iss.gaugeContainer}>
        <Text style={iss.gaugeLabel}>Indice de Sécurité Financière</Text>
        <Text style={iss.gaugeHint}>
          Mesure votre marge de sécurité financière : différence entre vos revenus et vos dépenses
        </Text>

        <View style={iss.gaugeWrapper}>
          <View style={iss.gaugeBase} />
          <View
            style={[
              iss.gaugeNeedle,
              { transform: [{ rotate: `${rotation}deg` }] },
            ]}
          />
          <Text style={[iss.gaugeValue, { color: status.color }]}>{isf.toFixed(1)}%</Text>
          <Text style={[iss.gaugeStatus, { color: status.color }]}>
            {status.emoji} {status.label}
          </Text>
        </View>

        <View style={iss.scaleLabels}>
          <Text style={iss.scaleLabel}>-20%</Text>
          <Text style={iss.scaleLabel}>0%</Text>
          <Text style={iss.scaleLabel}>20%</Text>
          <Text style={iss.scaleLabel}>40%</Text>
          <Text style={iss.scaleLabel}>60%+</Text>
        </View>
      </View>

      {/* Détails Financiers */}
      <Card>
        <Text style={iss.cardTitle}>Détails financiers</Text>

        <View style={iss.detailRow}>
          <View style={iss.detailBox}>
            <Text style={iss.detailIcon}>↓</Text>
            <Text style={iss.detailLabel}>Entrées totales</Text>
            <Text style={[iss.detailValue, { color: Colors.success }]}>
              {formatMontant(totalEntrees)}
            </Text>
          </View>

          <View style={iss.detailBox}>
            <Text style={iss.detailIcon}>↑</Text>
            <Text style={iss.detailLabel}>Sorties totales</Text>
            <Text style={[iss.detailValue, { color: Colors.danger }]}>
              {formatMontant(totalSorties)}
            </Text>
          </View>

          <View style={iss.detailBox}>
            <Text style={iss.detailIcon}>💹</Text>
            <Text style={iss.detailLabel}>Solde (Marge)</Text>
            <Text style={[iss.detailValue, { color: marge >= 0 ? Colors.success : Colors.danger }]}>
              {marge >= 0 ? '+' : ''}{formatMontant(marge)}
            </Text>
          </View>
        </View>
      </Card>

      {/* Interprétation */}
      <Card style={{ backgroundColor: Colors.card, borderLeftWidth: 4, borderLeftColor: status.color }}>
        <Text style={[iss.cardTitle, { color: status.color }]}>📊 Interprétation</Text>

        <Text style={iss.interpretationTitle}>Votre marge de sécurité est {status.label.toLowerCase()}</Text>

        <Text style={iss.interpretationText}>
          {isf >= 60
            ? 'Situation financière excellente. Vous êtes bien protégé contre les imprévus et pouvez épargner ou investir.'
            : isf >= 40
            ? 'Situation financière saine. Vous avez une bonne marge de sécurité pour gérer les imprévus.'
            : isf >= 20
            ? 'Votre marge de sécurité est acceptable mais pourrait être améliorée. Travaillez à réduire vos dépenses ou augmenter vos revenus.'
            : isf >= 0
            ? 'Votre marge de sécurité est insuffisante. Vous êtes vulnérable aux dépenses inattendues.'
            : 'Situation critique. Vos dépenses dépassent largement vos revenus. Action immédiate requise.'}
        </Text>

        <Text style={iss.interpretationSubtext}>
          {isf < 20
            ? 'L\'objectif idéal est d\'atteindre au moins +20% pour être en sécurité financière.'
            : 'Continuez à surveiller votre gestion financière pour maintenir cette situation positive.'}
        </Text>
      </Card>

      {/* Échelle d'appréciation */}
      <Card>
        <Text style={iss.cardTitle}>Échelle d'appréciation</Text>
        <View style={iss.scaleContainer}>
          {[
            { label: 'Critique', range: '< 0%', color: Colors.negative },
            { label: 'Insuffisant', range: '0% - 20%', color: Colors.negative },
            { label: 'Acceptable', range: '20% - 40%', color: Colors.caution },
            { label: 'Bon', range: '40% - 60%', color: Colors.positive },
            { label: 'Excellent', range: '> 60%', color: Colors.positive },
          ].map((item, idx) => (
            <View
              key={idx}
              style={[
                iss.scaleItem,
                { borderLeftColor: item.color, backgroundColor: item.color + '10' },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[iss.scaleItemLabel, { color: item.color }]}>{item.label}</Text>
                <Text style={iss.scaleItemRange}>{item.range}</Text>
              </View>
              {isf >= 0 &&
                ((item.range.includes('<') && isf < 0) ||
                  (item.range.includes('-') && isf >= parseInt(item.range) && isf <= parseInt(item.range) + 20) ||
                  (item.range.includes('>') && isf > 60)) && (
                  <Text style={iss.currentMarker}>👈</Text>
                )}
            </View>
          ))}
        </View>
      </Card>

      {/* Conseils */}
      <Card style={{ backgroundColor: Colors.card, borderLeftWidth: 4, borderLeftColor: Colors.hairline }}>
        <Text style={[iss.cardTitle, { color: Colors.accent }]}>💡 Conseils pour améliorer votre ISF</Text>
        <View style={iss.adviceList}>
          <Text style={iss.adviceItem}>
            🎯 <Text style={{ fontWeight: '600' }}>Augmentez vos revenus</Text> - Cherchez des sources de revenus supplémentaires
          </Text>
          <Text style={iss.adviceItem}>
            ✂️ <Text style={{ fontWeight: '600' }}>Réduisez vos dépenses</Text> - Identifiez et éliminez les dépenses non essentielles
          </Text>
          <Text style={iss.adviceItem}>
            📊 <Text style={{ fontWeight: '600' }}>Suivez régulièrement</Text> - Vérifiez votre ISF chaque mois pour voir la progression
          </Text>
          <Text style={iss.adviceItem}>
            🏦 <Text style={{ fontWeight: '600' }}>Créez une réserve</Text> - Mettez de côté une partie de vos revenus pour les urgences
          </Text>
        </View>
      </Card>
    </ScrollView>
  );
}

// ════════════════════════════════════════════════════════════
// PROJECTION NAVIGATOR (intégré)
// ════════════════════════════════════════════════════════════
function ProjectionNavigator({
  isf, totalEntrees, totalSorties, projection, debut, fin, store, onClose,
}: {
  isf: number;
  totalEntrees: number;
  totalSorties: number;
  projection: JourProjection[];
  debut: Date;
  fin: Date;
  store: any;
  onClose: () => void;
}) {
  const [currentScreen, setCurrentScreen] = useState(0);
  const periodesDifficiles = detecterPeriodesDifficiles(projection);
  const translateX = useRef(new Animated.Value(0)).current;

  const screens = [
    {
      title: 'Projection',
      icon: '📊',
      component: (
        <ProjectionFinanciereScreen
          isf={isf}
          totalEntrees={totalEntrees}
          totalSorties={totalSorties}
          projection={projection}
          debut={debut}
          fin={fin}
          store={store}
        />
      ),
    },
    {
      title: 'Jours difficiles',
      icon: '⚠️',
      component: (
        <JoursDifficilesScreen
          projection={projection}
          periodesDifficiles={periodesDifficiles}
        />
      ),
    },
    {
      title: 'Sécurité',
      icon: '🛡️',
      component: (
        <IndiceSecuriteScreen
          isf={isf}
          totalEntrees={totalEntrees}
          totalSorties={totalSorties}
          projection={projection}
        />
      ),
    },
  ];

  useEffect(() => {
    Animated.timing(translateX, {
      toValue: -currentScreen * width,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [currentScreen]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{screens[currentScreen].title}</Text>
        <View style={styles.indicators}>
          {screens.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.indicator,
                idx === currentScreen && styles.indicatorActive,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Animated Screen Container */}
      <Animated.View
        style={[styles.screenContainer, { transform: [{ translateX }] }]}
      >
        {screens.map((screen, idx) => (
          <View key={idx} style={styles.screen}>
            {screen.component}
          </View>
        ))}
      </Animated.View>

      {/* Navigation Buttons */}
      <View style={styles.navFooter}>
        <TouchableOpacity
          onPress={() => setCurrentScreen(Math.max(0, currentScreen - 1))}
          disabled={currentScreen === 0}
          style={[styles.navBtn, currentScreen === 0 && styles.navBtnDisabled]}
        >
          <Text style={styles.navBtnText}>← Précédent</Text>
        </TouchableOpacity>

        <View style={styles.navDots}>
          {screens.map((_, idx) => (
            <TouchableOpacity
              key={idx}
              onPress={() => setCurrentScreen(idx)}
              style={[styles.dot, idx === currentScreen && styles.dotActive]}
            />
          ))}
        </View>

        <TouchableOpacity
          onPress={() => setCurrentScreen(Math.min(screens.length - 1, currentScreen + 1))}
          disabled={currentScreen === screens.length - 1}
          style={[styles.navBtn, currentScreen === screens.length - 1 && styles.navBtnDisabled]}
        >
          <Text style={styles.navBtnText}>Suivant →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ════════════════════════════════════════════════════════════
// GÉNÉRATION HTML POUR PDF
// ════════════════════════════════════════════════════════════
function buildPdfHtml(params: {
  store: any;
  projection: JourProjection[];
  totalEntrees: number;
  totalSorties: number;
  isf: number;
  debut: Date;
  fin: Date;
  ficheMode: 'jour' | 'semaine' | 'mois';
  pvr: { prevu: number; reel: number; ratio: number } | null;
}): string {
  const { store, projection, totalEntrees, totalSorties, isf, debut, fin, ficheMode, pvr } = params;
  const periodesDifficiles = detecterPeriodesDifficiles(projection);
  const dernierJour = projection.length > 0 ? projection[projection.length - 1] : null;
  const premierJourNegatif = projection.find(j => j.solde < 0);

  const jours = ficheMode === 'jour'
    ? projection.slice(0, 1)
    : ficheMode === 'semaine'
    ? projection.slice(0, 7)
    : projection.slice(0, 30);

  const rowsHtml = jours.map(j => {
    const negStyle = j.solde < 0 ? 'color:#DC2626;' : 'color:#16A34A;';
    return `
      <tr>
        <td>${format(j.date, 'EEE d MMM', { locale: fr })}</td>
        <td style="color:#1D4ED8;">+${formatMontant(j.entrees)}</td>
        <td style="color:#DC2626;">-${formatMontant(j.sorties)}</td>
        <td style="${negStyle}font-weight:700;">${formatMontant(j.solde)}</td>
      </tr>`;
  }).join('');

  const isfColor = isf >= 20 ? '#16A34A' : isf >= 0 ? '#D97706' : '#DC2626';
  const isfLabel = isf >= 20 ? 'BON ✅' : isf >= 0 ? 'FAIBLE ⚠️' : 'INSUFFISANT ❌';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; padding: 24px; color: #1a1a1a; font-size: 13px; }
    h1 { font-size: 22px; font-weight: 900; color: #1E3A8A; margin-bottom: 4px; }
    h2 { font-size: 14px; font-weight: 700; color: #1a1a1a; margin: 18px 0 8px; border-bottom: 2px solid #E5E5E5; padding-bottom: 4px; }
    .header { background: #1E3A8A; color: white; padding: 20px; border-radius: 12px; margin-bottom: 20px; }
    .header-sub { font-size: 12px; opacity: 0.75; margin-top: 4px; }
    .kpi-row { display: flex; gap: 12px; margin-bottom: 16px; }
    .kpi { flex: 1; background: #F5F5F5; border-radius: 10px; padding: 14px; text-align: center; }
    .kpi-label { font-size: 10px; font-weight: 700; color: #737373; letter-spacing: 1px; }
    .kpi-val { font-size: 18px; font-weight: 900; margin-top: 4px; }
    .isf-box { border: 2px solid ${isfColor}; border-radius: 10px; padding: 14px; text-align: center; margin-bottom: 16px; }
    .isf-val { font-size: 32px; font-weight: 900; color: ${isfColor}; }
    .isf-label { font-size: 12px; font-weight: 700; color: ${isfColor}; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th { background: #1E3A8A; color: white; padding: 8px 10px; text-align: left; font-size: 11px; }
    td { padding: 7px 10px; border-bottom: 1px solid #E5E5E5; font-size: 12px; }
    tr:nth-child(even) td { background: #F9F9F9; }
    .alert { background: #FFF3CD; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; font-size: 12px; color: #D97706; font-weight: 600; }
    .danger { background: #FEE2E2; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; font-size: 12px; color: #DC2626; font-weight: 600; }
    .pvr-box { background: #DBEAFE; border-radius: 10px; padding: 14px; margin-bottom: 16px; }
    .pvr-title { font-size: 13px; font-weight: 800; color: #1D4ED8; margin-bottom: 8px; }
    .pvr-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px; }
    .footer { text-align: center; margin-top: 24px; font-size: 11px; color: #A3A3A3; border-top: 1px solid #E5E5E5; padding-top: 12px; }
    .charge-list { list-style: none; padding: 0; margin-bottom: 12px; }
    .charge-list li { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #F0F0F0; font-size: 12px; }
  </style>
</head>
<body>
  <!-- Header -->
  <div class="header">
    <div style="font-size:10px;opacity:0.7;letter-spacing:1px;margin-bottom:4px;">RAPPORT MINI F4</div>
    <h1 style="color:white;font-size:22px;">Analyse Financière</h1>
    <div class="header-sub">
      ${store.profile?.nom ? store.profile.nom + ' · ' : ''}
      Période : ${format(debut, 'd MMM yyyy', { locale: fr })} → ${format(fin, 'd MMM yyyy', { locale: fr })}
    </div>
    <div class="header-sub">Généré le ${format(new Date(), 'd MMMM yyyy à HH:mm', { locale: fr })}</div>
  </div>

  <!-- ISF -->
  <div class="isf-box">
    <div class="isf-val">${isf.toFixed(1)}%</div>
    <div class="isf-label">ISF · ${isfLabel}</div>
  </div>

  <!-- KPIs -->
  <div class="kpi-row">
    <div class="kpi">
      <div class="kpi-label">ENTRÉES</div>
      <div class="kpi-val" style="color:#16A34A;">${formatMontant(totalEntrees)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">SORTIES</div>
      <div class="kpi-val" style="color:#DC2626;">${formatMontant(totalSorties)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">SOLDE FINAL</div>
      <div class="kpi-val" style="color:${dernierJour && dernierJour.solde < 0 ? '#DC2626' : '#16A34A'};">
        ${dernierJour ? formatMontant(dernierJour.solde) : 'N/A'}
      </div>
    </div>
  </div>

  ${premierJourNegatif ? `<div class="danger">⚠️ Solde négatif à partir du ${format(parseISO(premierJourNegatif.dateStr), 'd MMM yyyy', { locale: fr })}</div>` : ''}

  ${periodesDifficiles.length > 0 ? `
  <h2>⚠️ Périodes difficiles (${periodesDifficiles.length})</h2>
  ${periodesDifficiles.map((p, i) => `
    <div class="alert">
      ${i + 1}. ${format(parseISO(p.debut), 'd MMM', { locale: fr })} → ${format(parseISO(p.fin), 'd MMM yyyy', { locale: fr })}
      · ${p.jours} jour(s) · manque ${formatMontant(p.montantNecessaire)}
    </div>`).join('')}
  ` : ''}

  <!-- PV/R -->
  ${pvr ? `
  <h2>📊 Prévision vs Réel (PV/R)</h2>
  <div class="pvr-box">
    <div class="pvr-title">Ratio PV/R</div>
    <div class="pvr-row"><span>Montant prévu</span><span style="font-weight:700;">${formatMontant(pvr.prevu)}</span></div>
    <div class="pvr-row"><span>Montant réel dépensé</span><span style="font-weight:700;color:${pvr.reel > pvr.prevu ? '#DC2626' : '#16A34A'};">${formatMontant(pvr.reel)}</span></div>
    <div class="pvr-row" style="border-top:1px solid #BFDBFE;margin-top:6px;padding-top:6px;">
      <span style="font-weight:700;">Ratio PV/R</span>
      <span style="font-weight:900;color:${pvr.ratio <= 1 ? '#16A34A' : '#DC2626'};">
        ${(pvr.ratio * 100).toFixed(1)}%
        ${pvr.ratio <= 1 ? '✅ Dans le budget' : '⚠️ Dépassement'}
      </span>
    </div>
    <div style="font-size:11px;color:#525252;margin-top:8px;">
      PV/R = Dépenses réelles / Dépenses prévues · &lt;100% = économies · &gt;100% = dépassement
    </div>
  </div>
  ` : ''}

  <!-- Fiche de prévision -->
  <h2>📅 Fiche de prévision (${ficheMode})</h2>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Entrées</th>
        <th>Sorties</th>
        <th>Solde</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <!-- Charges -->
  <h2>💸 Charges (${store.charges?.length || 0})</h2>
  <ul class="charge-list">
    ${(store.charges || []).map((c: any) => `
      <li>
        <span>${c.libelle}${c.categorie ? ' · ' + c.categorie : ''} (${c.periode})</span>
        <strong>${formatMontant(c.montant)}</strong>
      </li>`).join('')}
  </ul>

  <!-- Engagements -->
  ${store.engagements?.length > 0 ? `
  <h2>🤝 Engagements (${store.engagements.length})</h2>
  <ul class="charge-list">
    ${store.engagements.map((e: any) => `
      <li>
        <span>${e.libelle}${e.datePrevueRemb ? ' · Remb. ' + format(new Date(e.datePrevueRemb), 'd MMM yyyy', { locale: fr }) : ''}</span>
        <strong>${formatMontant(e.montant)}</strong>
      </li>`).join('')}
  </ul>
  ` : ''}

  <!-- Besoins -->
  ${store.besoins?.length > 0 ? `
  <h2>🛍️ Besoins (${store.besoins.length})</h2>
  <ul class="charge-list">
    ${store.besoins.map((b: any) => `
      <li>
        <span>${b.libelle}${b.datePrevue ? ' · Prévu ' + format(new Date(b.datePrevue), 'd MMM yyyy', { locale: fr }) : ''}</span>
        <strong>${formatMontant(b.montant)}</strong>
      </li>`).join('')}
  </ul>
  ` : ''}

  <!-- Entrées -->
  ${store.entrees?.length > 0 ? `
  <h2>💰 Entrées (${store.entrees.length})</h2>
  <ul class="charge-list">
    ${store.entrees.map((e: any) => `
      <li>
        <span>${e.libelle} (${e.periode})</span>
        <strong style="color:#16A34A;">${formatMontant(e.montant)}</strong>
      </li>`).join('')}
  </ul>
  ` : ''}

  <div class="footer">mini F4 · Dessine ton futur financier</div>
</body>
</html>`;
}

// ════════════════════════════════════════════════════════════
// RAPPORT TEXTE (Share natif)
// ════════════════════════════════════════════════════════════
function generateRapportTexte(
  store: any,
  projection: JourProjection[],
  totalEntrees: number,
  totalSorties: number,
  isf: number,
  debut: Date,
  fin: Date,
  pvr: { prevu: number; reel: number; ratio: number } | null,
): string {
  const periodesDifficiles = detecterPeriodesDifficiles(projection);
  const dernierJour = projection.length > 0 ? projection[projection.length - 1] : null;
  const premierJourNegatif = projection.find(j => j.solde < 0);

  let r = '';
  r += `════════════════════════════\n`;
  r += `        RAPPORT mini F4\n`;
  r += `════════════════════════════\n\n`;
  r += `Nom       : ${store.profile?.nom || 'N/A'}\n`;
  r += `Période   : ${format(debut, 'd MMM yyyy', { locale: fr })} → ${format(fin, 'd MMM yyyy', { locale: fr })}\n`;
  r += `Généré le : ${format(new Date(), 'd MMMM yyyy à HH:mm', { locale: fr })}\n\n`;

  r += `────────────────────────────\n`;
  r += `  INDICATEURS CLÉS\n`;
  r += `────────────────────────────\n`;
  r += `ISF           : ${isf.toFixed(1)}% (${isf >= 20 ? 'BON ✅' : isf >= 0 ? 'FAIBLE ⚠️' : 'INSUFFISANT ❌'})\n`;
  r += `Total entrées : ${formatMontant(totalEntrees)}\n`;
  r += `Total sorties : ${formatMontant(totalSorties)}\n`;
  r += `Solde final   : ${dernierJour ? formatMontant(dernierJour.solde) : 'N/A'}\n`;
  if (premierJourNegatif) {
    r += `⚠️ Solde négatif dès : ${format(parseISO(premierJourNegatif.dateStr), 'd MMM yyyy', { locale: fr })}\n`;
  }
  r += `\n`;

  if (pvr) {
    r += `────────────────────────────\n`;
    r += `  PRÉVISION vs RÉEL (PV/R)\n`;
    r += `────────────────────────────\n`;
    r += `Prévu  : ${formatMontant(pvr.prevu)}\n`;
    r += `Réel   : ${formatMontant(pvr.reel)}\n`;
    r += `Ratio  : ${(pvr.ratio * 100).toFixed(1)}%`;
    r += pvr.ratio <= 1 ? ' ✅ Dans le budget\n' : ' ⚠️ Dépassement\n';
    r += `\n`;
  }

  if (periodesDifficiles.length > 0) {
    r += `────────────────────────────\n`;
    r += `  PÉRIODES DIFFICILES (${periodesDifficiles.length})\n`;
    r += `────────────────────────────\n`;
    periodesDifficiles.forEach((p, i) => {
      r += `${i + 1}. ${format(parseISO(p.debut), 'd MMM', { locale: fr })} → ${format(parseISO(p.fin), 'd MMM yyyy', { locale: fr })}\n`;
      r += `   ${p.jours} jour(s) · manque ${formatMontant(p.montantNecessaire)}\n`;
    });
    r += `\n`;
  }

  r += `────────────────────────────\n`;
  r += `  CHARGES (${store.charges?.length || 0})\n`;
  r += `────────────────────────────\n`;
  (store.charges || []).forEach((c: any) => {
    r += `• ${c.libelle} — ${formatMontant(c.montant)} (${c.periode})\n`;
  });

  r += `\n════════════════════════════\n`;
  r += `  mini F4 — Dessine ton futur financier\n`;
  r += `════════════════════════════\n`;
  return r;
}

// ════════════════════════════════════════════════════════════
// LOADING ANIMATION
// ════════════════════════════════════════════════════════════
function AnalyseAnimation({ onDone }: { onDone: () => void }) {
  const progress = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const [step, setStep] = useState(0);
  const steps = [
    'Collecte des données…',
    'Calcul des projections…',
    'Analyse des flux…',
    'Détection des périodes difficiles…',
    "Calcul de l'ISF…",
  ];

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.08, duration: 600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
    ])).start();

    const interval = setInterval(() => {
      setStep((prev) => {
        if (prev >= steps.length - 1) { clearInterval(interval); return prev; }
        return prev + 1;
      });
    }, 700);

    Animated.timing(progress, { toValue: 1, duration: steps.length * 700, useNativeDriver: false })
      .start(() => setTimeout(onDone, 400));

    return () => clearInterval(interval);
  }, []);

  const widthProgress = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={an.container}>
      <Animated.View style={[an.logo, { transform: [{ scale: pulse }] }]}>
        <Text style={an.logoText}>F4</Text>
      </Animated.View>
      <Text style={an.title}>Analyse en cours</Text>
      <Text style={an.step}>{steps[step]}</Text>
      <View style={an.bar}><Animated.View style={[an.fill, { width: widthProgress }]} /></View>
    </View>
  );
}

// ════════════════════════════════════════════════════════════
// DETAIL MODAL
// ════════════════════════════════════════════════════════════
function DetailModal({ visible, onClose, title, items }: {
  visible: boolean; onClose: () => void;
  title: string; items: { libelle: string; montant: number }[];
}) {
  const total = items.reduce((a, x) => a + x.montant, 0);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={dm.overlay} onPress={onClose} />
      <View style={dm.modal}>
        <View style={dm.handle} />
        <Text style={dm.title}>{title}</Text>
        <Text style={dm.total}>{formatMontant(total)}</Text>
        <Divider />
        <ScrollView style={{ maxHeight: 300 }}>
          {items.map((item, i) => (
            <View key={i} style={dm.row}>
              <Text style={dm.label}>{item.libelle}</Text>
              <Text style={dm.amount}>{formatMontant(item.montant)}</Text>
            </View>
          ))}
        </ScrollView>
        <Button label="Fermer" onPress={onClose} variant="secondary" style={{ marginTop: Spacing.md }} />
      </View>
    </Modal>
  );
}

// ════════════════════════════════════════════════════════════
// DATE RANGE PICKER
// ════════════════════════════════════════════════════════════
function DateRangePicker({
  mode, startDate, onChangeStart,
}: {
  mode: 'jour' | 'semaine';
  startDate: Date;
  onChangeStart: (d: Date) => void;
}) {
  const [show, setShow] = useState(false);
  const endDate = mode === 'jour' ? startDate : addDays(startDate, 6);

  const onPickerChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (selected) onChangeStart(selected);
  };

  return (
    <View style={{ marginBottom: Spacing.sm }}>
      <Text style={{ fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700, marginBottom: 6 }}>
        {mode === 'jour' ? 'Choisir le jour' : 'Choisir le début de semaine'}
      </Text>
      <TouchableOpacity style={dr.btn} onPress={() => setShow(true)}>
        <Text style={dr.btnText}>
          {mode === 'jour'
            ? format(startDate, 'EEEE d MMMM yyyy', { locale: fr })
            : `${format(startDate, 'd MMM', { locale: fr })} → ${format(endDate, 'd MMM yyyy', { locale: fr })}`}
        </Text>
        <Text style={{ fontSize: 18 }}>📅</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPickerChange}
          locale="fr-FR"
        />
      )}
      {show && Platform.OS === 'ios' && (
        <TouchableOpacity
          style={{ alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.gray200 }}
          onPress={() => setShow(false)}
        >
          <Text style={{ color: Colors.blue, fontWeight: '600' }}>Confirmer</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ════════════════════════════════════════════════════════════
// FICHE DÉPENSE — avec regroupement pour semaine/mois
// ════════════════════════════════════════════════════════════

interface GroupedItem {
  libelle: string;
  type: 'entree' | 'charge' | 'engagement';
  totalMontant: number;
  occurrences: { date: Date; montant: number }[];
}

function GroupedRow({
  item,
}: {
  item: GroupedItem;
}) {
  const [expanded, setExpanded] = useState(false);
  const isEntree = item.type === 'entree';

  return (
    <View style={gr.container}>
      <TouchableOpacity style={gr.row} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
        <Text style={gr.libelle}>
          {isEntree ? '↑ ' : '↓ '}{item.libelle}
          {item.occurrences.length > 1 && (
            <Text style={gr.count}> ×{item.occurrences.length}</Text>
          )}
        </Text>
        <View style={gr.right}>
          <Text style={[gr.total, { color: isEntree ? Colors.success : Colors.danger }]}>
            {isEntree ? '+' : '-'}{formatMontant(item.totalMontant)}
          </Text>
          {item.occurrences.length > 1 && (
            <Text style={gr.expandIcon}>{expanded ? '▲' : '▼'}</Text>
          )}
        </View>
      </TouchableOpacity>

      {expanded && item.occurrences.length > 1 && (
        <View style={gr.detail}>
          {item.occurrences.map((occ, i) => (
            <View key={i} style={gr.detailRow}>
              <Text style={gr.detailDate}>{format(occ.date, 'EEE d MMM', { locale: fr })}</Text>
              <Text style={[gr.detailAmount, { color: isEntree ? Colors.success : Colors.danger }]}>
                {isEntree ? '+' : '-'}{formatMontant(occ.montant)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function FicheDepense({ projection, mode }: { projection: JourProjection[]; mode: 'jour' | 'semaine' | 'mois' }) {
  if (projection.length === 0) return null;
  const jours = mode === 'jour' ? projection.slice(0, 1) : mode === 'semaine' ? projection.slice(0, 7) : projection;

  // Pour le mode jour : affichage simple ligne par ligne
  if (mode === 'jour') {
    const jour = jours[0];
    return (
      <Card>
        <Text style={s.cardTitle}>
          Fiche du {format(jour.date, 'EEEE d MMMM', { locale: fr })}
        </Text>
        <View style={s.ficheHeader}>
          <Text style={[s.ficheCol, { flex: 2 }]}>Libellé</Text>
          <Text style={[s.ficheCol, { textAlign: 'right' }]}>Montant</Text>
          <Text style={[s.ficheCol, { textAlign: 'right' }]}>Solde</Text>
        </View>
        {jour.details.map((d, di) => (
          <View key={di} style={s.ficheRow}>
            <Text style={[s.ficheCell, { flex: 2 }]}>
              {d.type === 'entree' ? '↑ ' : '↓ '}{d.libelle}
            </Text>
            <Text style={[s.ficheCell, { textAlign: 'right', color: d.type === 'entree' ? Colors.success : Colors.danger }]}>
              {d.type === 'entree' ? '+' : '-'}{formatMontant(d.montant)}
            </Text>
            <Text style={[s.ficheCell, { textAlign: 'right', fontWeight: '600', color: jour.solde < 0 ? Colors.danger : Colors.black }]}>
              {formatMontant(jour.solde)}
            </Text>
          </View>
        ))}
        {jour.details.length === 0 && (
          <Text style={{ color: Colors.gray400, fontSize: Typography.sm, paddingVertical: 8 }}>Aucun mouvement ce jour</Text>
        )}
        <View style={s.ficheSolde}>
          <Text style={s.ficheSoldeLabel}>Solde du jour</Text>
          <Text style={[s.ficheSoldeVal, { color: jour.solde < 0 ? Colors.danger : Colors.success }]}>
            {formatMontant(jour.solde)}
          </Text>
        </View>
      </Card>
    );
  }

  // Pour semaine/mois : regrouper par libellé
  const grouped: Record<string, GroupedItem> = {};

  jours.forEach(jour => {
    jour.details.forEach(d => {
      const key = `${d.libelle}__${d.type}`;
      if (!grouped[key]) {
        grouped[key] = { libelle: d.libelle, type: d.type, totalMontant: 0, occurrences: [] };
      }
      grouped[key].totalMontant += d.montant;
      grouped[key].occurrences.push({ date: jour.date, montant: d.montant });
    });
  });

  const groupedList = Object.values(grouped).sort((a, b) => b.totalMontant - a.totalMontant);
  const dernierJour = jours[jours.length - 1];
  const totalEntreesP = jours.reduce((a, j) => a + j.entrees, 0);
  const totalSortiesP = jours.reduce((a, j) => a + j.sorties, 0);

  return (
    <Card>
      <Text style={s.cardTitle}>
        {mode === 'semaine'
          ? `Semaine du ${format(jours[0].date, 'd MMM', { locale: fr })} au ${format(jours[jours.length - 1].date, 'd MMM yyyy', { locale: fr })}`
          : `Mois de ${format(jours[0].date, 'MMMM yyyy', { locale: fr })}`}
      </Text>

      {/* Résumé période */}
      <View style={gr.summaryRow}>
        <View style={gr.summaryItem}>
          <Text style={gr.summaryLabel}>Entrées</Text>
          <Text style={[gr.summaryVal, { color: Colors.success }]}>+{formatMontant(totalEntreesP)}</Text>
        </View>
        <View style={gr.summaryItem}>
          <Text style={gr.summaryLabel}>Sorties</Text>
          <Text style={[gr.summaryVal, { color: Colors.danger }]}>-{formatMontant(totalSortiesP)}</Text>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: Colors.gray200, marginVertical: Spacing.sm }} />

      <Text style={gr.groupTitle}>Détail par rubrique</Text>
      <Text style={gr.groupHint}>Touchez une ligne pour voir le détail par jour</Text>

      {groupedList.length === 0 ? (
        <Text style={{ color: Colors.gray400, fontSize: Typography.sm, paddingVertical: 8 }}>Aucun mouvement sur cette période</Text>
      ) : (
        groupedList.map((item, i) => (
          <GroupedRow key={i} item={item} />
        ))
      )}

      <View style={s.ficheSolde}>
        <Text style={s.ficheSoldeLabel}>Solde final</Text>
        <Text style={[s.ficheSoldeVal, { color: dernierJour.solde < 0 ? Colors.danger : Colors.success }]}>
          {formatMontant(dernierJour.solde)}
        </Text>
      </View>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════
// PV/R CARD — Prévision vs Réel
// ════════════════════════════════════════════════════════════
function PVRCard({ pvr }: { pvr: { prevu: number; reel: number; ratio: number } }) {
  const ratioColor = pvr.ratio <= 1 ? Colors.success : Colors.danger;
  const ratioLabel = pvr.ratio <= 1
    ? `✅ Dans le budget (économies : ${formatMontant(pvr.prevu - pvr.reel)})`
    : `⚠️ Dépassement : ${formatMontant(pvr.reel - pvr.prevu)}`;

  return (
    <Card style={{ borderColor: Colors.blue, borderWidth: 1.5, marginBottom: Spacing.sm }}>
      <Text style={[s.cardTitle, { color: Colors.blue }]}>📊 Prévision vs Réel (PV/R)</Text>
      <View style={pvrs.row}>
        <Text style={pvrs.label}>Dépenses prévues</Text>
        <Text style={pvrs.val}>{formatMontant(pvr.prevu)}</Text>
      </View>
      <View style={pvrs.row}>
        <Text style={pvrs.label}>Dépenses réelles enregistrées</Text>
        <Text style={[pvrs.val, { color: pvr.reel > pvr.prevu ? Colors.danger : Colors.success }]}>
          {formatMontant(pvr.reel)}
        </Text>
      </View>
      <View style={[pvrs.row, pvrs.totalRow]}>
        <Text style={pvrs.totalLabel}>Ratio PV/R</Text>
        <Text style={[pvrs.totalVal, { color: ratioColor }]}>
          {(pvr.ratio * 100).toFixed(1)}%
        </Text>
      </View>
      <Text style={[pvrs.hint, { color: ratioColor }]}>{ratioLabel}</Text>
      <Text style={pvrs.sub}>
        Un ratio &lt; 100% signifie que vous dépensez moins que prévu (économies).{'\n'}
        Un ratio &gt; 100% indique un dépassement budgétaire.
      </Text>
    </Card>
  );
}

// ════════════════════════════════════════════════════════════
// MAIN SCREEN
// ════════════════════════════════════════════════════════════
export default function AnalyseScreen({ onRetour, onAjustement, onSuivi }: {
  onRetour: () => void;
  onAjustement: () => void;
  onSuivi: () => void;
}) {
  const store = useAppStore();
  const [phase, setPhase] = useState<'config' | 'loading' | 'results' | 'projection'>('config');
  const [periodeMode, setPeriodeMode] = useState<'preset' | 'jour' | 'semaine'>('preset');
  const [periodeVal, setPeriodeVal] = useState('1');
  const [periodeUnite, setPeriodeUnite] = useState<'mois' | 'jours' | 'ans'>('mois');
  const [customStartDate, setCustomStartDate] = useState<Date>(new Date());
  const [ficheMode, setFicheMode] = useState<'jour' | 'semaine' | 'mois'>('jour');
  const [modalDetail, setModalDetail] = useState<null | 'entrees' | 'sorties'>(null);
  const [projection, setProjection] = useState<JourProjection[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMode, setExportMode] = useState<'pdf' | 'txt' | null>(null);

  const getPreviewDates = (): { debut: Date; fin: Date } | null => {
    try {
      if (periodeMode === 'preset') {
        return getDatesForPeriode(parseInt(periodeVal) || 1, periodeUnite);
      } else if (periodeMode === 'jour') {
        const d = new Date(customStartDate);
        d.setHours(0, 0, 0, 0);
        return { debut: d, fin: d };
      } else {
        const d = new Date(customStartDate);
        d.setHours(0, 0, 0, 0);
        return { debut: d, fin: addDays(d, 6) };
      }
    } catch { return null; }
  };

  const previewDates = getPreviewDates();

  const lancer = () => {
    if (periodeMode === 'preset') {
      store.setPeriodeAnalyse({ valeur: parseInt(periodeVal) || 1, unite: periodeUnite });
    }
    setPhase('loading');
  };

  const onDoneLoading = () => {
    let debut: Date, fin: Date;
    if (periodeMode === 'preset') {
      const dates = getDatesForPeriode(parseInt(periodeVal) || 1, periodeUnite);
      debut = dates.debut; fin = dates.fin;
    } else if (periodeMode === 'jour') {
      debut = new Date(customStartDate); debut.setHours(0, 0, 0, 0); fin = new Date(debut);
    } else {
      debut = new Date(customStartDate); debut.setHours(0, 0, 0, 0); fin = addDays(debut, 6);
    }
    const proj = genererProjection(debut, fin, store.soldeActuel, store.charges, store.entrees, store.engagements, undefined, undefined, store.programmes,store);
    setProjection(proj);
    store.setAnalyseEffectuee(true);
    setPhase('projection');
  };

  // ── Calcul PV/R ───────────────────────────────────────────
  const calculerPVR = (debut: Date, fin: Date): { prevu: number; reel: number; ratio: number } | null => {
    const validationsInRange = store.validations.filter(v => {
      return v.date >= format(debut, 'yyyy-MM-dd') && v.date <= format(fin, 'yyyy-MM-dd');
    });
    if (validationsInRange.length === 0) return null;

    const prevu = store.charges.reduce((a, c) => a + montantChargePeriode(c, debut, fin,store), 0) +
      store.engagements.reduce((a, e) => a + e.montant, 0) +
      store.besoins.reduce((a, b) => a + b.montant, 0);

    const reel = validationsInRange.reduce((a, v) => a + v.montantReel, 0);
    const ratio = prevu > 0 ? reel / prevu : 0;
    return { prevu, reel, ratio };
  };

  // ── Export PDF ────────────────────────────────────────────
  const handleExportPDF = async (debut: Date, fin: Date, totalEntrees: number, totalSorties: number, isf: number) => {
    setIsExporting(true);
    setExportMode('pdf');
    try {
      const pvr = calculerPVR(debut, fin);
      const html = buildPdfHtml({
        store, projection, totalEntrees, totalSorties, isf, debut, fin, ficheMode, pvr,
      });

      if (Print && Sharing) {
        const { uri } = await Print.printToFileAsync({ html, base64: false });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: `Rapport mini F4 — ${format(new Date(), 'd MMM yyyy', { locale: fr })}`,
            UTI: 'com.adobe.pdf',
          });
        } else {
          Alert.alert('Partage non disponible', 'Le partage de fichiers n\'est pas disponible sur cet appareil.');
        }
      } else {
        const pvr2 = calculerPVR(debut, fin);
        const rapport = generateRapportTexte(store, projection, totalEntrees, totalSorties, isf, debut, fin, pvr2);
        await Share.share({
          message: rapport,
          title: `Rapport mini F4 — ${format(new Date(), 'd MMM yyyy', { locale: fr })}`,
        });
        Alert.alert(
          'Conseil',
          'Pour exporter en PDF, installez expo-print et expo-sharing : expo install expo-print expo-sharing',
        );
      }
    } catch (err) {
      Alert.alert('Erreur', 'Impossible d\'exporter le rapport.');
    } finally {
      setIsExporting(false);
      setExportMode(null);
    }
  };

  // ── Export texte ──────────────────────────────────────────
  const handleShareText = async (debut: Date, fin: Date, totalEntrees: number, totalSorties: number, isf: number) => {
    setIsExporting(true);
    setExportMode('txt');
    try {
      const pvr = calculerPVR(debut, fin);
      const rapport = generateRapportTexte(store, projection, totalEntrees, totalSorties, isf, debut, fin, pvr);
      await Share.share({
        message: rapport,
        title: `Rapport mini F4 — ${format(new Date(), 'd MMM yyyy', { locale: fr })}`,
      });
    } catch {
      Alert.alert('Erreur', 'Impossible de partager le rapport.');
    } finally {
      setIsExporting(false);
      setExportMode(null);
    }
  };

  // ── Affichage ProjectionNavigator ──────────────────────────
  if (phase === 'projection') {
    const { debut, fin } = getDatesForPeriode(store.periodeAnalyse.valeur, store.periodeAnalyse.unite);
    const totalEntreesPeriode = store.soldeActuel + store.entrees.reduce((a, e) => a + montantEntreePeriode(e, debut, fin), 0);
    const totalSortiesPeriode = store.charges.reduce((a, c) => a + montantChargePeriode(c, debut, fin,store), 0) +
      store.engagements.reduce((a, e) => a + e.montant, 0) +
      store.besoins.reduce((a, b) => a + b.montant, 0);
    const isf = calculerISF(totalEntreesPeriode, totalSortiesPeriode);

    return (
      <ProjectionNavigator
        isf={isf}
        totalEntrees={totalEntreesPeriode}
        totalSorties={totalSortiesPeriode}
        projection={projection}
        debut={debut}
        fin={fin}
        store={store}
        onClose={() => {
          setPhase('config');
          onRetour();
        }}
      />
    );
  }

  if (phase === 'loading') return <AnalyseAnimation onDone={onDoneLoading} />;

  // ── Config screen ─────────────────────────────────────────
  if (phase === 'config') {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.card }}>
        <View style={s.header}>
          <TouchableOpacity onPress={onRetour} style={s.backBtn}>
            <Text style={s.backBtnText}>← Consultation</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Analyse</Text>
          <Text style={s.headerSub}>Choisis une période de référence pour visualiser tes finances.</Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: Spacing.md }}>
          <Card>
            <Text style={s.cardTitle}>Mode de période</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(['preset', 'jour', 'semaine'] as const).map(m => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setPeriodeMode(m)}
                  style={[mds.btn, periodeMode === m && mds.btnActive]}
                >
                  <Text style={[mds.btnText, periodeMode === m && mds.btnTextActive]}>
                    {m === 'preset' ? '📆 Durée libre' : m === 'jour' ? '📅 1 Jour' : '🗓️ 1 Semaine'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {periodeMode === 'preset' && (
            <Card>
              <Text style={s.cardTitle}>Durée de la période</Text>
              <SelectPill options={['1', '3', '6', '12']} value={periodeVal} onChange={setPeriodeVal} />
              <Text style={[s.cardTitle, { marginTop: Spacing.md }]}>Unité</Text>
              <SelectPill options={['jours', 'mois', 'ans']} value={periodeUnite} onChange={(v) => setPeriodeUnite(v as any)} />
            </Card>
          )}

          {periodeMode === 'jour' && (
            <Card>
              <DateRangePicker mode="jour" startDate={customStartDate} onChangeStart={setCustomStartDate} />
            </Card>
          )}

          {periodeMode === 'semaine' && (
            <Card>
              <DateRangePicker mode="semaine" startDate={customStartDate} onChangeStart={setCustomStartDate} />
            </Card>
          )}

          {previewDates && (
            <View style={s.previewBox}>
              <Text style={s.previewText}>📅 Période sélectionnée</Text>
              <Text style={[s.previewText, { fontSize: Typography.sm, marginTop: 4 }]}>
                Du{' '}
                <Text style={{ fontWeight: '600' }}>{format(previewDates.debut, 'd MMMM yyyy', { locale: fr })}</Text>
                {' '}au{' '}
                <Text style={{ fontWeight: '600' }}>{format(previewDates.fin, 'd MMMM yyyy', { locale: fr })}</Text>
              </Text>
            </View>
          )}

          <Button label="Lancer l'analyse →" onPress={lancer} variant="blue" size="lg" style={{ marginTop: Spacing.lg }} />
        </ScrollView>
      </View>
    );
  }

  // ── Results (fallback - gardé pour compatibilité) ──────────────────
  const { debut, fin } = getDatesForPeriode(store.periodeAnalyse.valeur, store.periodeAnalyse.unite);
  const totalEntreesPeriode = store.soldeActuel + store.entrees.reduce((a, e) => a + montantEntreePeriode(e, debut, fin), 0);
  const totalSortiesPeriode = store.charges.reduce((a, c) => a + montantChargePeriode(c, debut, fin,store), 0) +
    store.engagements.reduce((a, e) => a + e.montant, 0) +
    store.besoins.reduce((a, b) => a + b.montant, 0);
  const isf = calculerISF(totalEntreesPeriode, totalSortiesPeriode);
  const periodesDifficiles = detecterPeriodesDifficiles(projection);
  const dernierJour = projection.length > 0 ? projection[projection.length - 1] : null;
  const premierJourNegatif = projection.find(j => j.solde < 0);
  const pvr = calculerPVR(debut, fin);

  const entreeItems = [
    { libelle: 'Solde actuel', montant: store.soldeActuel },
    ...store.entrees.map(e => ({ libelle: e.libelle, montant: montantEntreePeriode(e, debut, fin) })),
  ].filter(x => x.montant > 0);

  const sortieItems = [
    ...store.charges.map(c => ({ libelle: c.libelle, montant: montantChargePeriode(c, debut, fin,store) })),
    ...store.engagements.map(e => ({ libelle: e.libelle + ' (dette)', montant: e.montant })),
    ...store.besoins.map(b => ({ libelle: b.libelle + ' (besoin)', montant: b.montant })),
  ].filter(x => x.montant > 0);

  if (phase === 'results') {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.card }}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => setPhase('config')} style={s.backBtn}>
            <Text style={s.backBtnText}>← Reconfigurer</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Résultats</Text>
          <Text style={s.headerSub}>
            {format(debut, 'd MMM', { locale: fr })} – {format(fin, 'd MMM yyyy', { locale: fr })} · {store.periodeAnalyse.valeur} {store.periodeAnalyse.unite}
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: Spacing.md, paddingBottom: 140 }}>
          <ISFIndicator isf={isf} />

          {/* Entrées / Sorties */}
          <View style={s.flowRow}>
            <TouchableOpacity style={s.flowCard} onPress={() => setModalDetail('entrees')}>
              <Text style={s.flowLabel}>ENTRÉES</Text>
              <Text style={[s.flowVal, { color: Colors.success }]}>{formatMontant(totalEntreesPeriode)}</Text>
              <Text style={s.flowHint}>Toucher pour détail</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.flowCard} onPress={() => setModalDetail('sorties')}>
              <Text style={s.flowLabel}>SORTIES</Text>
              <Text style={[s.flowVal, { color: Colors.danger }]}>{formatMontant(totalSortiesPeriode)}</Text>
              <Text style={s.flowHint}>Toucher pour détail</Text>
            </TouchableOpacity>
          </View>

          {/* Indicateurs */}
          <Card>
            <Text style={s.cardTitle}>Indicateurs clés</Text>
            {premierJourNegatif ? (
              <View style={s.indicRow}>
                <Text style={s.indicLabel}>⚠️ Solde négatif à partir du</Text>
                <Text style={[s.indicVal, { color: Colors.danger }]}>
                  {format(parseISO(premierJourNegatif.dateStr), 'd MMM yyyy', { locale: fr })}
                </Text>
              </View>
            ) : (
              <View style={s.indicRow}>
                <Text style={s.indicLabel}>✅ Solde positif sur toute la période</Text>
              </View>
            )}
            {dernierJour && (
              <View style={s.indicRow}>
                <Text style={s.indicLabel}>Solde final</Text>
                <Text style={[s.indicVal, { color: dernierJour.solde < 0 ? Colors.danger : Colors.success }]}>
                  {formatMontant(dernierJour.solde)}
                </Text>
              </View>
            )}
            {isf < 0 && (
              <View style={s.indicRow}>
                <Text style={s.indicLabel}>💡 Montant à trouver pour ISF=0</Text>
                <Text style={[s.indicVal, { color: Colors.warning }]}>
                  {formatMontant(Math.abs(totalEntreesPeriode - totalSortiesPeriode))}
                </Text>
              </View>
            )}
          </Card>

          {/* PV/R */}
          {pvr && <PVRCard pvr={pvr} />}
          {!pvr && (
            <Card style={{ backgroundColor: Colors.gray100 }}>
              <Text style={{ fontSize: Typography.sm, color: Colors.gray500, textAlign: 'center' }}>
                📊 Le ratio PV/R sera affiché dès que des validations (Suivi) auront été enregistrées sur cette période.
              </Text>
            </Card>
          )}

          {/* Périodes difficiles */}
          {periodesDifficiles.length > 0 && (
            <Card style={{ borderColor: Colors.danger, borderWidth: 1.5 }}>
              <Text style={[s.cardTitle, { color: Colors.danger }]}>
                ⚠️ {periodesDifficiles.length} période(s) difficile(s)
              </Text>
              {periodesDifficiles.map((p, i) => (
                <View key={i} style={s.diffRow}>
                  <Text style={s.diffNum}>{i + 1}.</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.diffDates}>
                      {format(parseISO(p.debut), 'd MMM', { locale: fr })} – {format(parseISO(p.fin), 'd MMM yyyy', { locale: fr })}
                    </Text>
                    <Text style={s.diffDetail}>
                      {p.jours} jours · manque {formatMontant(p.montantNecessaire)}
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          )}

          {/* Fiche de prévision */}
          <View style={{ marginTop: Spacing.md, marginBottom: Spacing.sm }}>
            <Text style={s.cardTitle}>Fiche de prévision</Text>
            <SelectPill options={['jour', 'semaine', 'mois']} value={ficheMode} onChange={(v) => setFicheMode(v as any)} />
          </View>
          <FicheDepense projection={projection} mode={ficheMode} />

          {/* ── Boutons d'export ── */}
          <View style={{ gap: Spacing.sm, marginTop: Spacing.md }}>
            <TouchableOpacity
              style={[dl.btn, { backgroundColor: Colors.accentSoft }, isExporting && { opacity: 0.6 }]}
              onPress={() => handleExportPDF(debut, fin, totalEntreesPeriode, totalSortiesPeriode, isf)}
              disabled={isExporting}
              activeOpacity={0.8}
            >
              {isExporting && exportMode === 'pdf'
                ? <ActivityIndicator color={Colors.white} style={{ marginRight: 8 }} />
                : <Text style={dl.icon}>📄</Text>}
              <View>
                <Text style={dl.label}>{isExporting && exportMode === 'pdf' ? 'Génération PDF…' : 'Télécharger en PDF'}</Text>
                <Text style={dl.sub}>Rapport complet avec PV/R · Format PDF</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[dl.btn, { backgroundColor: Colors.darkSoft }, isExporting && { opacity: 0.6 }]}
              onPress={() => handleShareText(debut, fin, totalEntreesPeriode, totalSortiesPeriode, isf)}
              disabled={isExporting}
              activeOpacity={0.8}
            >
              {isExporting && exportMode === 'txt'
                ? <ActivityIndicator color={Colors.white} style={{ marginRight: 8 }} />
                : <Text style={dl.icon}>📥</Text>}
              <View>
                <Text style={dl.label}>{isExporting && exportMode === 'txt' ? 'Préparation…' : 'Partager (texte)'}</Text>
                <Text style={dl.sub}>Format texte · WhatsApp, Email…</Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Footer */}
        <View style={s.footer}>
          <Button label="Ajuster →" onPress={onAjustement} variant="blue" style={{ flex: 1 }} />
          <Button label="Suivi →" onPress={onSuivi} variant="secondary" style={{ flex: 1 }} />
        </View>

        <DetailModal visible={modalDetail === 'entrees'} onClose={() => setModalDetail(null)} title="Détail des entrées" items={entreeItems} />
        <DetailModal visible={modalDetail === 'sorties'} onClose={() => setModalDetail(null)} title="Détail des sorties" items={sortieItems} />
      </View>
    );
  }

  return null;
}

// ════════════════════════════════════════════════════════════
// STYLES
// ════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.card,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    paddingTop: Spacing.lg,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: Typography.xl,
    color: Colors.white,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: Typography.lg,
    fontWeight: '600',
    color: Colors.white,
    flex: 1,
    textAlign: 'center',
  },
  indicators: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'flex-end',
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  indicatorActive: {
    backgroundColor: Colors.card,
  },
  screenContainer: {
    flex: 1,
    flexDirection: 'row',
    width: width * 3,
  },
  screen: {
    flex: 1,
    width,
  },
  scrollView: {
    flex: 1,
    padding: Spacing.md,
  },
  navFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.gray200,
    backgroundColor: Colors.card,
  },
  navBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
  },
  navBtnDisabled: {
    backgroundColor: Colors.gray300,
  },
  navBtnText: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.white,
  },
  navDots: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gray300,
  },
  dotActive: {
    backgroundColor: Colors.accentSoft,
  },
});

// ─ Projection Financière Styles ─
const pfs = StyleSheet.create({
  isfContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    marginBottom: Spacing.md,
  },
  isfLabel: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray600,
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  isfCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: Colors.hairline,
    marginBottom: Spacing.md,
  },
  isfValue: {
    fontSize: 48,
    fontWeight: '600',
    color: Colors.accent,
  },
  isfStatus: {
    fontSize: Typography.base,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  isfHint: {
    fontSize: Typography.sm,
    color: Colors.gray600,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray200,
    marginVertical: Spacing.md,
  },
  cardTitle: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.black,
    marginBottom: Spacing.sm,
  },
  periodText: {
    fontSize: Typography.sm,
    color: Colors.gray600,
    marginBottom: Spacing.md,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  summaryItem: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: Typography.xs,
    color: Colors.gray600,
    fontWeight: '600',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: Typography.base,
    fontWeight: '600',
  },
  flowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  flowItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  flowIcon: {
    fontSize: 24,
    marginBottom: Spacing.sm,
  },
  flowLabel: {
    fontSize: Typography.xs,
    color: Colors.gray600,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  flowAmount: {
    fontSize: Typography.base,
    fontWeight: '600',
  },
  flowDividerV: {
    width: 1,
    height: 60,
    backgroundColor: Colors.gray200,
  },
  chargeRow: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  chargeLabel: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.black,
  },
  chargeCategory: {
    fontSize: Typography.xs,
    color: Colors.gray500,
    marginTop: 2,
  },
  chargeAmount: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.danger,
  },
  moreText: {
    fontSize: Typography.xs,
    color: Colors.gray400,
    fontStyle: 'italic',
    marginTop: Spacing.sm,
  },
  alertBox: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  alertIcon: {
    fontSize: 24,
  },
  alertTitle: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.danger,
  },
  alertText: {
    fontSize: Typography.sm,
    color: Colors.danger,
    marginTop: 4,
  },
  interpretationText: {
    fontSize: Typography.sm,
    color: Colors.gray700,
    lineHeight: 22,
  },
});

// ─ Jours Difficiles Styles ─
const jds = StyleSheet.create({
  cardTitle: {
    fontSize: Typography.base,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: Typography.lg,
    fontWeight: '600',
    color: Colors.black,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: Typography.sm,
    color: Colors.gray600,
    textAlign: 'center',
  },
  summaryBox: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  summaryLabel: {
    fontSize: Typography.xs,
    color: Colors.gray700,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  summaryDate: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.danger,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  statValue: {
    fontSize: Typography.xl,
    fontWeight: '600',
    color: Colors.danger,
  },
  statLabel: {
    fontSize: Typography.xs,
    color: Colors.gray700,
    marginTop: 4,
  },
  periodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  periodNumber: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray600,
  },
  periodDates: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.black,
    marginTop: 4,
  },
  periodAmount: {
    fontSize: Typography.lg,
    fontWeight: '600',
  },
  periodDetailRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  periodDetailItem: {
    flex: 1,
    backgroundColor: Colors.gray100,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  periodDetailLabel: {
    fontSize: Typography.xs,
    color: Colors.gray600,
    fontWeight: '600',
  },
  periodDetailValue: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.black,
    marginTop: 4,
  },
  adviceBox: {
    flexDirection: 'row',
    backgroundColor: Colors.cautionSoft,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  adviceIcon: {
    fontSize: 20,
  },
  adviceTitle: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.caution,
  },
  adviceText: {
    fontSize: Typography.xs,
    color: Colors.caution,
    marginTop: 4,
    lineHeight: 18,
  },
  recommendationList: {
    gap: Spacing.sm,
  },
  recommendationItem: {
    fontSize: Typography.sm,
    color: Colors.gray700,
    lineHeight: 22,
  },
});

// ─ Indice Sécurité Styles ─
const iss = StyleSheet.create({
  gaugeContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  gaugeLabel: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.black,
    marginBottom: Spacing.sm,
  },
  gaugeHint: {
    fontSize: Typography.sm,
    color: Colors.gray600,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  gaugeWrapper: {
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  gaugeBase: {
    width: 200,
    height: 100,
    borderTopLeftRadius: 100,
    borderTopRightRadius: 100,
    backgroundColor: Colors.card,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  gaugeNeedle: {
    position: 'absolute',
    width: 3,
    height: 80,
    backgroundColor: Colors.darkSoft,
    transformOrigin: '50% 0%',
    bottom: 8,
    marginLeft: -1.5,
  },
  gaugeValue: {
    fontSize: 42,
    fontWeight: '600',
    marginBottom: 4,
  },
  gaugeStatus: {
    fontSize: Typography.base,
    fontWeight: '600',
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 200,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  scaleLabel: {
    fontSize: Typography.xs,
    color: Colors.gray500,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.black,
    marginBottom: Spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  detailBox: {
    flex: 1,
    backgroundColor: Colors.gray100,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
  },
  detailIcon: {
    fontSize: 24,
    marginBottom: Spacing.sm,
  },
  detailLabel: {
    fontSize: Typography.xs,
    color: Colors.gray600,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: Typography.base,
    fontWeight: '600',
  },
  interpretationTitle: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.black,
    marginBottom: Spacing.sm,
  },
  interpretationText: {
    fontSize: Typography.sm,
    color: Colors.gray700,
    lineHeight: 22,
    marginBottom: Spacing.sm,
  },
  interpretationSubtext: {
    fontSize: Typography.xs,
    color: Colors.gray600,
    fontStyle: 'italic',
  },
  scaleContainer: {
    gap: Spacing.sm,
  },
  scaleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderLeftWidth: 4,
  },
  scaleItemLabel: {
    fontSize: Typography.sm,
    fontWeight: '600',
  },
  scaleItemRange: {
    fontSize: Typography.xs,
    color: Colors.gray600,
    marginTop: 2,
  },
  currentMarker: {
    fontSize: 16,
  },
  adviceList: {
    gap: Spacing.sm,
  },
  adviceItem: {
    fontSize: Typography.sm,
    color: Colors.gray700,
    lineHeight: 20,
  },
});

// Styles Screen Principale
const s = StyleSheet.create({
  header: {
    backgroundColor: Colors.accentSoft,
    paddingTop: 16, paddingBottom: 20, paddingHorizontal: Spacing.md,
  },
  backBtn: { marginBottom: 8 },
  backBtnText: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.75)', fontWeight: '500' },
  headerTitle: { fontSize: Typography['2xl'], fontWeight: '600', color: Colors.white, letterSpacing: -0.5, marginBottom: 4 },
  headerSub: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.65)' },
  cardTitle: { fontSize: Typography.base, fontWeight: '600', color: Colors.black, marginBottom: Spacing.sm },
  previewBox: { backgroundColor: Colors.blueLight, borderRadius: Radius.md, padding: Spacing.md, marginTop: Spacing.md },
  previewText: { fontSize: Typography.base, color: Colors.blue, textAlign: 'center' },
  flowRow: { flexDirection: 'row', gap: Spacing.sm, marginVertical: Spacing.sm },
  flowCard: { flex: 1, backgroundColor: Colors.gray100, borderRadius: Radius.lg, padding: Spacing.md, alignItems: 'center' },
  flowLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.gray500, letterSpacing: 1.5, marginBottom: 4 },
  flowVal: { fontSize: Typography.base, fontWeight: '600', marginBottom: 2 },
  flowHint: { fontSize: Typography.xs, color: Colors.gray400 },
  indicRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  indicLabel: { fontSize: Typography.sm, color: Colors.gray600, flex: 1 },
  indicVal: { fontSize: Typography.sm, fontWeight: '600' },
  diffRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.gray100, gap: 8 },
  diffNum: { fontSize: Typography.base, fontWeight: '600', color: Colors.danger },
  diffDates: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  diffDetail: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 2 },
  ficheHeader: { flexDirection: 'row', paddingBottom: 6, borderBottomWidth: 2, borderBottomColor: Colors.black, marginBottom: 4 },
  ficheCol: { fontSize: Typography.xs, fontWeight: '600', color: Colors.gray500, letterSpacing: 0.5, flex: 1 },
  ficheRow: { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  ficheCell: { fontSize: Typography.sm, color: Colors.black, flex: 1 },
  ficheSolde: {
    flexDirection: 'row', justifyContent: 'space-between', paddingTop: Spacing.sm,
    marginTop: Spacing.sm, borderTopWidth: 2, borderTopColor: Colors.black,
  },
  ficheSoldeLabel: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  ficheSoldeVal: { fontSize: Typography.base, fontWeight: '600' },
  footer: {
    flexDirection: 'row', gap: Spacing.sm,
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: Spacing.md, backgroundColor: Colors.card,
    borderTopWidth: 1, borderTopColor: Colors.gray200,
  },
});

const an = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.accentSoft, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  logo: { width: 80, height: 80, backgroundColor: Colors.card, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl },
  logoText: { fontSize: Typography['2xl'], fontWeight: '600', color: Colors.accent },
  title: { fontSize: Typography['2xl'], fontWeight: '600', color: Colors.white, marginBottom: Spacing.sm },
  step: { fontSize: Typography.base, color: 'rgba(255,255,255,0.7)', marginBottom: Spacing.xl, textAlign: 'center' },
  bar: { width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: Colors.card, borderRadius: 2 },
});

const dm = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  modal: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing.lg, paddingBottom: 40,
  },
  handle: { width: 40, height: 4, backgroundColor: Colors.gray300, borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.md },
  title: { fontSize: Typography.xl, fontWeight: '600', color: Colors.black, marginBottom: 4 },
  total: { fontSize: Typography['2xl'], fontWeight: '600', color: Colors.black, marginBottom: Spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  label: { fontSize: Typography.base, color: Colors.gray700, flex: 1 },
  amount: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
});

const mds = StyleSheet.create({
  btn: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.md,
    backgroundColor: Colors.gray100, borderWidth: 1.5, borderColor: Colors.gray200,
  },
  btnActive: { backgroundColor: Colors.blueLight, borderColor: Colors.blue },
  btnText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray600 },
  btnTextActive: { color: Colors.blue, fontWeight: '600' },
});

const dr = StyleSheet.create({
  btn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.gray200, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 13, backgroundColor: Colors.card,
  },
  btnText: { fontSize: Typography.base, color: Colors.black, flex: 1, fontWeight: '500' },
});

const dl = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: Radius.lg, padding: Spacing.md,
  },
  icon: { fontSize: 28 },
  label: { fontSize: Typography.base, fontWeight: '600', color: Colors.white },
  sub: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
});

const pvrs = StyleSheet.create({
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  label: { fontSize: Typography.sm, color: Colors.gray600, flex: 1 },
  val: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  totalRow: {
    marginTop: 6, paddingTop: 8, borderTopWidth: 2, borderTopColor: Colors.blue,
    borderBottomWidth: 0,
  },
  totalLabel: { fontSize: Typography.base, fontWeight: '600', color: Colors.black, flex: 1 },
  totalVal: { fontSize: Typography.lg, fontWeight: '600' },
  hint: { fontSize: Typography.sm, fontWeight: '600', marginTop: 8 },
  sub: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 4, lineHeight: 18 },
});

const gr = StyleSheet.create({
  container: {
    borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4,
  },
  libelle: { fontSize: Typography.sm, color: Colors.black, flex: 1 },
  count: { fontSize: Typography.xs, color: Colors.gray400 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  total: { fontSize: Typography.sm, fontWeight: '600' },
  expandIcon: { fontSize: 12, color: Colors.gray400 },
  detail: { backgroundColor: Colors.gray100, borderRadius: Radius.sm, marginBottom: 8, padding: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  detailDate: { fontSize: Typography.xs, color: Colors.gray600 },
  detailAmount: { fontSize: Typography.xs, fontWeight: '600' },
  summaryRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.sm },
  summaryItem: { flex: 1, backgroundColor: Colors.gray100, borderRadius: Radius.md, padding: 10, alignItems: 'center' },
  summaryLabel: { fontSize: Typography.xs, color: Colors.gray500, fontWeight: '600', letterSpacing: 0.5 },
  summaryVal: { fontSize: Typography.base, fontWeight: '600', marginTop: 2 },
  groupTitle: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black, marginBottom: 2 },
  groupHint: { fontSize: Typography.xs, color: Colors.gray400, fontStyle: 'italic', marginBottom: Spacing.sm },
});