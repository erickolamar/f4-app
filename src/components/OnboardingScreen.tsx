import Modal from '../jyo/FinancialModal';
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  KeyboardAvoidingView, Platform, ScrollView, StatusBar,
  Pressable, Animated, Easing,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';
import { format, addMonths } from 'date-fns';
import { fr } from 'date-fns/locale';

// ─── Palette exacte de la vidéo ───────────────────────────
const BG_PROFIL  = '#1A1A2E';   // fond violet/nuit — step 0
const BG_SOLDE   = '#F5F5F5';   // fond gris clair — step 1
const GREEN_BTN  = '#16A34A';   // bouton "PÉRIODE À DESSINER"
const GREEN_TEXT = '#16A34A';   // "Suivant >" et accents

// ─── Types ────────────────────────────────────────────────
type PeriodeType = 'Fixe' | 'Mobile';

interface Props { onDone: () => void; }

// ─── Animation de chargement (chat animé — step 0 vidéo) ──
function LoadingCat({ visible }: { visible: boolean }) {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 1200, easing: Easing.linear, useNativeDriver: true })
    ).start();
  }, [visible]);
  if (!visible) return null;
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View style={lc.wrap}>
      <Animated.View style={[lc.ring, { transform: [{ rotate }] }]} />
      <Text style={lc.emoji}>🐱</Text>
      <Text style={lc.text}>LOADING...</Text>
    </View>
  );
}

// ─── STEP 0 : Profil ──────────────────────────────────────
// Fond violet sombre plein écran, inputs blancs arrondis,
// texte blanc, footer blanc "Suivant >"
function StepProfil({
  nom, setNom, telephone, setTelephone, loading,
}: {
  nom: string; setNom: (v: string) => void;
  telephone: string; setTelephone: (v: string) => void;
  loading: boolean;
}) {
  return (
    <View style={p0.container}>
      <StatusBar barStyle="light-content" backgroundColor={BG_PROFIL} />

      <LoadingCat visible={loading} />

      <View style={p0.content}>
        {/* Titre en haut — pas de header séparé dans la vidéo */}
        <Text style={p0.title}>
          Nous allons prendre en charge vos finances
        </Text>
        <Text style={p0.sub}>Veuillez entrer votre prénom</Text>

        {/* Input Nom */}
        <View style={p0.inputBox}>
          <TextInput
            value={nom}
            onChangeText={setNom}
            placeholder="Ex : Juan"
            placeholderTextColor="rgba(255,255,255,0.35)"
            style={p0.input}
            autoFocus
          />
        </View>

        {/* Input Téléphone */}
        <View style={p0.inputBox}>
          <TextInput
            value={telephone}
            onChangeText={setTelephone}
            placeholder="Ex : 658696563"
            placeholderTextColor="rgba(255,255,255,0.35)"
            keyboardType="phone-pad"
            style={p0.input}
          />
        </View>
      </View>
    </View>
  );
}

// ─── STEP 1 : Solde + Période ─────────────────────────────
// Fond blanc/gris, solde en grand, bouton vert "PÉRIODE À DESSINER",
// modal radio Fixe/Mobile, date picker calendrier, "Nombre de mois"
function StepSolde({
  soldeStr, setSoldeStr,
  periodeType, setPeriodeType,
  dateDebut, setDateDebut,
  nbMois, setNbMois,
}: {
  soldeStr: string; setSoldeStr: (v: string) => void;
  periodeType: PeriodeType; setPeriodeType: (v: PeriodeType) => void;
  dateDebut: Date; setDateDebut: (v: Date) => void;
  nbMois: string; setNbMois: (v: string) => void;
}) {
  const [showPeriodeModal, setShowPeriodeModal] = useState(false);
  const [showDatePicker,   setShowDatePicker]   = useState(false);
  const [showMoisModal,    setShowMoisModal]     = useState(false);
  const [moisInput,        setMoisInput]         = useState(nbMois);

  const dateFin = addMonths(dateDebut, parseInt(nbMois) || 5);

  const handlePeriodeSelect = (v: PeriodeType) => {
    setPeriodeType(v);
    setShowPeriodeModal(false);
    // Après choix du type, on enchaîne sur le calendrier
    setTimeout(() => setShowDatePicker(true), 300);
  };

  const handleDateChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selected) {
      setDateDebut(selected);
      // Puis on demande le nombre de mois
      setTimeout(() => setShowMoisModal(true), Platform.OS === 'ios' ? 0 : 300);
    }
  };

  const confirmMois = () => {
    setNbMois(moisInput || '5');
    setShowMoisModal(false);
  };

  return (
    <View style={p1.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG_SOLDE} />

      <Text style={p1.title}>Pour commencer précisez vos bases</Text>

      {/* Input solde — grand texte */}
      <View style={p1.soldeBox}>
        <TextInput
          value={soldeStr}
          onChangeText={setSoldeStr}
          placeholder="20000"
          placeholderTextColor={Colors.gray400}
          keyboardType="numeric"
          style={p1.soldeInput}
          autoFocus
        />
      </View>

      {/* Bouton vert "PÉRIODE À DESSINER" */}
      <TouchableOpacity
        style={p1.periodeBtn}
        onPress={() => setShowPeriodeModal(true)}
        activeOpacity={0.85}
      >
        <Text style={p1.periodeBtnText}>PÉRIODE À DESSINER</Text>
      </TouchableOpacity>

      {/* Date affichée en bas */}
      <Text style={p1.dateRange}>
        Du {format(dateDebut, 'dd-MM-yyyy')}  au {format(dateFin, 'dd-MM-yyyy')}
      </Text>

      {/* ── Modal radio Fixe / Mobile ── */}
      <Modal visible={showPeriodeModal} transparent animationType="slide">
        <Pressable style={m.overlay} onPress={() => setShowPeriodeModal(false)} />
        <View style={m.sheet}>
          <Text style={m.title}>Période à dessiner</Text>
          {(['Fixe', 'Mobile'] as PeriodeType[]).map(opt => (
            <TouchableOpacity
              key={opt}
              style={m.option}
              onPress={() => handlePeriodeSelect(opt)}
            >
              <View style={[m.radio, periodeType === opt && m.radioActive]}>
                {periodeType === opt && <View style={m.radioDot} />}
              </View>
              <Text style={m.optionLabel}>{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      {/* ── Date picker calendrier ── */}
      {showDatePicker && (
        <DateTimePicker
          value={dateDebut}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
          locale="fr-FR"
        />
      )}
      {showDatePicker && Platform.OS === 'ios' && (
        <TouchableOpacity style={m.iosBtn} onPress={() => setShowDatePicker(false)}>
          <Text style={{ color: Colors.positive, fontWeight: '700' }}>OK</Text>
        </TouchableOpacity>
      )}

      {/* ── Modal "Nombre de mois" ── */}
      <Modal visible={showMoisModal} transparent animationType="fade">
        <Pressable style={m.overlay} onPress={() => setShowMoisModal(false)} />
        <View style={m.dialog}>
          <Text style={m.dialogTitle}>Nombre de mois</Text>
          <TextInput
            value={moisInput}
            onChangeText={setMoisInput}
            placeholder="Ex : 5"
            placeholderTextColor={Colors.gray400}
            keyboardType="numeric"
            style={m.dialogInput}
            autoFocus
          />
          <TouchableOpacity onPress={confirmMois} style={m.dialogBtn}>
            <Text style={m.dialogBtnText}>VALIDER</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

// ─── STEP 2 : Résumé ──────────────────────────────────────
// Header bleu + texte exhaustif + cards Sorties / Entrées
function StepResume({
  nom, solde, dateDebut, dateFin,
}: {
  nom: string; solde: number; dateDebut: Date; dateFin: Date;
}) {
  return (
    <View style={{ flex: 1 }}>
      {/* Header bleu — identique à la vidéo (frame 14) */}
      <View style={p2.header}>
        <Text style={p2.headerText}>
          Cette étape consiste à rentrer de façon exhaustive toutes vos informations financières.
        </Text>
        <Text style={p2.headerDates}>
          Du {format(dateDebut, 'dd-MM-yyyy')} au {format(dateFin, 'dd-MM-yyyy')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={p2.content}>
        {/* Card Sorties */}
        <TouchableOpacity style={p2.card}>
          <View style={p2.cardIcon}><Text style={{ fontSize: 22 }}>🤝</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={p2.cardLabel}>Sorties</Text>
            <Text style={p2.cardSub}>0 transaction(s)</Text>
          </View>
          <Text style={p2.cardAmount}>0 FCFA</Text>
          <Text style={p2.arrow}>›</Text>
        </TouchableOpacity>

        {/* Card Entrées (grisée) */}
        <View style={[p2.card, { opacity: 0.45 }]}>
          <View style={p2.cardIcon}><Text style={{ fontSize: 22 }}>💰</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={p2.cardLabel}>Entrées</Text>
            <Text style={p2.cardSub}>0 transaction(s)</Text>
          </View>
          <Text style={[p2.cardAmount, { color: Colors.blue }]}>
            {solde.toLocaleString('fr-FR')} FCFA
          </Text>
          <Text style={p2.arrow}>›</Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── ÉCRAN PRINCIPAL ──────────────────────────────────────
export default function OnboardingScreen({ onDone }: Props) {
  const store = useAppStore();
  const [step,        setStep]        = useState(0);
  const [nom,         setNom]         = useState(store.profile.nom || '');
  const [telephone,   setTelephone]   = useState(store.profile.telephone || '');
  const [soldeStr,    setSoldeStr]    = useState(store.soldeActuel > 0 ? store.soldeActuel.toString() : '');
  const [periodeType, setPeriodeType] = useState<PeriodeType>('Fixe');
  const [dateDebut,   setDateDebut]   = useState(new Date());
  const [nbMois,      setNbMois]      = useState('5');
  const [loading,     setLoading]     = useState(false);

  const dateFin = addMonths(dateDebut, parseInt(nbMois) || 5);

  const canNext =
    step === 0 ? nom.trim().length > 0 :
    step === 1 ? parseFloat(soldeStr) > 0 :
    true;

  const goNext = () => {
    if (step === 0) {
      // Simule le loading animé visible dans la vidéo
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        store.setProfile({ nom: nom.trim(), telephone: telephone.trim() });
        setStep(1);
      }, 1200);
    } else if (step === 1) {
      store.setSoldeActuel(parseFloat(soldeStr) || 0);
      setStep(2);
    } else {
      store.setOnboardingDone(true);
      onDone();
    }
  };

  const goPrev = () => { if (step > 0) setStep(step - 1); };

  // Couleur du fond selon l'étape
  const bgColor =
    step === 0 ? BG_PROFIL :
    step === 2 ? Colors.white :
    BG_SOLDE;

  return (
    <KeyboardAvoidingView
      style={[root.flex, { backgroundColor: bgColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* ── Contenu ── */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 && (
          <StepProfil
            nom={nom} setNom={setNom}
            telephone={telephone} setTelephone={setTelephone}
            loading={loading}
          />
        )}
        {step === 1 && (
          <StepSolde
            soldeStr={soldeStr} setSoldeStr={setSoldeStr}
            periodeType={periodeType} setPeriodeType={setPeriodeType}
            dateDebut={dateDebut} setDateDebut={setDateDebut}
            nbMois={nbMois} setNbMois={setNbMois}
          />
        )}
        {step === 2 && (
          <StepResume
            nom={nom}
            solde={parseFloat(soldeStr) || 0}
            dateDebut={dateDebut}
            dateFin={dateFin}
          />
        )}
      </ScrollView>

      {/* ── Footer navigation ── */}
      <View style={[root.footer, step === 0 && root.footerDark]}>
        {step > 0 ? (
          <TouchableOpacity onPress={goPrev} style={root.backBtn}>
            <Text style={root.backText}>{'< Précédent'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flex: 1 }} />
        )}

        <TouchableOpacity
          onPress={goNext}
          disabled={!canNext || loading}
          style={[root.nextBtn, (!canNext || loading) && { opacity: 0.4 }]}
        >
          <Text style={root.nextText}>
            {step === 2 ? 'Commencer →' : 'Suivant >'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ═══════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════

// Root
const root = StyleSheet.create({
  flex: { flex: 1 },
  footer: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    backgroundColor: Colors.card,
    borderTopWidth: 1, borderTopColor: Colors.gray200,
  },
  footerDark: {
    backgroundColor: Colors.darkSoft,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  backBtn: { padding: Spacing.sm },
  backText: { fontSize: Typography.base, color: Colors.gray500, fontWeight: '500' },
  nextBtn:  { paddingHorizontal: Spacing.lg, paddingVertical: 12 },
  nextText: { fontSize: Typography.base, color: Colors.positive, fontWeight: '700' },
});

// Step 0 — fond violet sombre
const p0 = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: Colors.darkSoft,
    justifyContent: 'center',
    minHeight: 500,
  },
  content: { paddingHorizontal: Spacing.md, paddingTop: Spacing.xl },
  title: {
    fontSize: Typography.base, color: 'rgba(255,255,255,0.75)',
    textAlign: 'center', lineHeight: 22, marginBottom: Spacing.sm,
  },
  sub: {
    fontSize: Typography.sm, color: 'rgba(255,255,255,0.5)',
    textAlign: 'center', marginBottom: Spacing.xl,
  },
  inputBox: {
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: Radius.md, paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md, backgroundColor: 'rgba(255,255,255,0.05)',
  },
  input: {
    fontSize: Typography.base, color: Colors.white,
    paddingVertical: 14,
  },
});

// Step 1 — fond gris clair
const p1 = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: Colors.card,
    paddingHorizontal: Spacing.md, paddingTop: 200,
    minHeight: 500,
  },
  title: {
    fontSize: Typography.base, color: Colors.gray600,
    textAlign: 'center', marginBottom: Spacing.xl, lineHeight: 22,
  },
  soldeBox: {
    backgroundColor: Colors.card, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, marginBottom: 20,
    borderWidth: 1, borderColor: Colors.gray200,
  },
  soldeInput: {
    fontSize: Typography['3xl'], fontWeight: '800', color: Colors.black,
    paddingVertical: Spacing.md, textAlign: 'left',
  },
  periodeBtn: {
    backgroundColor: Colors.positiveSoft, borderRadius: Radius.md,
    paddingVertical: 16, alignItems: 'center',
    marginBottom: Spacing.md,
  },
  periodeBtnText: {
    color: Colors.white, fontWeight: '800',
    fontSize: Typography.base, letterSpacing: 1,
  },
  dateRange: {
    fontSize: Typography.sm, color: Colors.gray500,
    textAlign: 'center', marginTop: Spacing.sm,
  },
});

// Step 2 — header bleu + cards
const p2 = StyleSheet.create({
  header: {
    backgroundColor: Colors.darkSoft,
    paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, paddingBottom: Spacing.lg,
  },
  headerText: {
    fontSize: Typography.sm, color: 'rgba(255,255,255,0.85)',
    textAlign: 'center', lineHeight: 20, marginBottom: 6,
  },
  headerDates: {
    fontSize: Typography.xs, color: 'rgba(255,255,255,0.65)',
    textAlign: 'center', fontWeight: '700',
  },
  content: { padding: Spacing.md, gap: Spacing.sm },
  card: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.gray200, borderRadius: Radius.lg,
    padding: Spacing.md, backgroundColor: Colors.card, gap: 12,
  },
  cardIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.gray100, alignItems: 'center', justifyContent: 'center',
  },
  cardLabel: { fontSize: Typography.base, fontWeight: '700', color: Colors.black },
  cardSub:   { fontSize: Typography.xs,  color: Colors.gray400, marginTop: 2 },
  cardAmount:{ fontSize: Typography.base, fontWeight: '700', color: Colors.black },
  arrow:     { fontSize: 22, color: Colors.gray400 },
});

// Loading cat
const lc = StyleSheet.create({
  wrap: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.darkSoft, zIndex: 99,
  },
  ring: {
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.2)',
    borderTopColor: Colors.white,
    marginBottom: 12,
  },
  emoji: { fontSize: 40, position: 'absolute', top: '37%' },
  text: {
    color: 'rgba(255,255,255,0.7)', fontSize: Typography.sm,
    fontWeight: '700', letterSpacing: 3, marginTop: 52,
  },
});

// Modals partagés
const m = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  // Sheet radio (Fixe / Mobile)
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: Spacing.lg, paddingBottom: 40,
  },
  title: {
    fontSize: Typography.lg, fontWeight: '800', color: Colors.black,
    marginBottom: Spacing.md,
  },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  radio: {
    width: 24, height: 24, borderRadius: 12,
    borderWidth: 2, borderColor: Colors.gray300,
    alignItems: 'center', justifyContent: 'center',
  },
  radioActive: { borderColor: Colors.positiveSoft },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.positiveSoft },
  optionLabel: { fontSize: Typography.lg, color: Colors.black },
  iosBtn: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: Spacing.md, alignItems: 'center',
    backgroundColor: Colors.card, borderTopWidth: 1, borderTopColor: Colors.gray200,
  },
  // Dialog "Nombre de mois"
  dialog: {
    position: 'absolute', top: '30%', left: Spacing.xl, right: Spacing.xl,
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    padding: Spacing.lg, elevation: 10,
    shadowColor: Colors.darkSoft, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12,
  },
  dialogTitle: {
    fontSize: Typography.lg, fontWeight: '800', color: Colors.black, marginBottom: Spacing.md,
  },
  dialogInput: {
    borderBottomWidth: 2, borderBottomColor: Colors.positiveSoft,
    fontSize: Typography.xl, color: Colors.black,
    paddingVertical: 8, marginBottom: Spacing.md,
  },
  dialogBtn: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 4 },
  dialogBtnText: { color: Colors.positive, fontWeight: '800', fontSize: Typography.base, letterSpacing: 1 },
});
