import Modal from '../jyo/FinancialModal';
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Animated,
  Dimensions, FlatList, Pressable, Platform,
} from 'react-native';
import { parseISO, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Card, Button, Divider } from '../shared/UI';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import {
  detecterPeriodesDifficiles, formatMontant, JourProjection,
} from '../utils/finance';

const { width } = Dimensions.get('window');
const HEADER_COLOR = '#1565C0';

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
function JoursDifficlesScreen({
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
  isf, totalEntrees, totalSorties, projection,
}: {
  isf: number;
  totalEntrees: number;
  totalSorties: number;
  projection: JourProjection[];
}) {
  const marge = totalEntrees - totalSorties;
  const marginePourcent = totalEntrees > 0 ? (marge / totalEntrees) * 100 : 0;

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
// MAIN PROJECTION NAVIGATOR
// ════════════════════════════════════════════════════════════
export function ProjectionNavigator({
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
        <JoursDifficlesScreen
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