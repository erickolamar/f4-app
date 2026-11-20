import {useWindowDimensions} from 'react-native';
import {expenseList,ExpenseSurface} from '../shared/ExpenseList';
import EspaceExplication from './EspaceExplication';
import type {CibleAjustement} from '../domain/exploration';
import RestesEngagements,{restesPaiements} from './RestesEngagements';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import FicheInfo from './FicheInfo';
import {LienFiche} from './NavigationFiche';
import EntreesReelles from './EntreesReelles';
import {useProgrammesNavigation} from '../programmes/navigation';
import {programmePourSource,jourISO,dateLocale} from '../programmes/finance';
import Modal from '../jyo/FinancialModal';
import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, TextInput, Pressable, KeyboardAvoidingView, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  useAppStore, Charge, Engagement, Besoin, EntreeFinanciere,
  Echeance, TrancheHebdo, PeriodeException, PeriodeExclusion,
  Investissement, TypeInvestissement,
  getMontantChargePourDate, chargeEstApplicableLeJour, calculerTotalMensuelCharge, // ← nouveau
} from '../store/useAppStore';
import { Button, Input, Card, BottomSheet, SelectPill, Divider, EmptyState, Badge, FAB, Toggle } from '../shared/UI';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { formatMontant } from '../utils/finance';
import { construireDiagnostic } from '../domain/diagnostic';
import ComposerRapide from './ComposerRapide';
import { Icone, type NomIcone } from './Icone';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const PERIODES = ['Lun-Ven', 'Sam-Dim', 'Tous les jours', 'Mensuel', 'Ponctuel'];
const PERIODES_ENTREE = ['Mensuel', 'Ponctuel', 'N/A'];
const CATEGORIES_CHARGE = ['Alimentation', 'Transport', 'Logement', 'Santé', 'Éducation', 'Loisirs', 'Autre'];
const JOURS_TRANCHE = ['Lun-Ven', 'Sam-Dim', 'Tous les jours', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const FREQ_INVEST = ['Hebdomadaire', 'Mensuel', 'Trimestriel', 'Annuel'];

const HEADER_COLOR = '#1A1A2E';

type MainTab = 'ENTREES' | 'SORTIES';
type ActiveTab = 'TOUTES' | 'CHARGES' | 'ENGAGEMENT' | 'BESOINS' | 'EPARGNE' | 'INVESTISSEMENT';

const uidLocal = () => Math.random().toString(36).slice(2, 10);

// ===================================================================
//  SAISIE RAPIDE (façon "Rappels") — pour booster l'enregistrement
//  des sorties : on tape "Libellé Montant" (ex: "Loyer 100000"),
//  on valide, et l'élément est créé instantanément avec des valeurs
//  par défaut raisonnables. Les détails avancés (fréquence, tranches,
//  échéances, exceptions…) se règlent ensuite en ouvrant l'élément
//  (✏️ modifier), exactement comme on complète un rappel après coup
//  (date d'échéance, répétition, note…).
// ===================================================================

// Parse "Loyer 100000" / "Loyer 100 000" / "Loyer 100.000" → { libelle, montant }
function parseQuickInput(raw: string): { libelle: string; montant: number } | null {
  const txt = raw.trim();
  if (!txt) return null;

  // On cherche le DERNIER nombre présent dans la saisie (espaces/points comme séparateurs de milliers tolérés)
  const match = txt.match(/(-?\d[\d\s.,]*\d|\d)(?!.*\d)/);
  if (!match) return null;

  const montantStr = match[0].replace(/[\s.]/g, '').replace(',', '.');
  const montant = parseFloat(montantStr);
  if (isNaN(montant) || montant <= 0) return null;

  const libelle = (txt.slice(0, match.index) + txt.slice((match.index || 0) + match[0].length))
    .replace(/\s+/g, ' ')
    .trim();

  if (!libelle) return null;
  return { libelle, montant };
}

function QuickAddBar({
  placeholder,
  onAdd,
  accentColor = Colors.blue,
}: {
  placeholder: string;
  onAdd: (libelle: string, montant: number) => void;
  accentColor?: string;
}) {
  const [text, setText] = useState('');
  const inputRef = useRef<TextInput>(null);

  const submit = () => {
    const parsed = parseQuickInput(text);
    if (!parsed) {
      Alert.alert(
        'Format non reconnu',
        "Tapez le nom suivi du montant, par exemple : « Loyer 100000 ».",
      );
      return;
    }
    onAdd(parsed.libelle, parsed.montant);
    setText('');
    // On garde le focus pour permettre une saisie en rafale, comme dans Rappels
    inputRef.current?.focus();
  };

  return (
    <View testID="f4-quick-add" style={qa.wrap}>
      <View style={[qa.bullet, { borderColor: accentColor }]} />
      <TextInput
        ref={inputRef}
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={Colors.gray400}
        style={qa.input}
        returnKeyType="done"
        onSubmitEditing={submit}
        blurOnSubmit={false}
      />
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter une ligne"
        onPress={submit}
        disabled={!text.trim()}
        style={[qa.addBtn, { backgroundColor: text.trim() ? accentColor : Colors.gray200 }]}
      >
        <Text testID="f4-quick-add-glyph" style={qa.addBtnText}>＋</Text>
      </TouchableOpacity>
    </View>
  );
}

// ===================================================================
//  WIZARD HELPERS (multi-étapes + récapitulatif)
// ===================================================================

// ---- Barre de progression / étapes ----
function StepHeader({ steps, current }: { steps: string[]; current: number }) {
  return (
    <View style={wiz.headerWrap}>
      <View style={wiz.dotsRow}>
        {steps.map((label, i) => (
          <React.Fragment key={i}>
            <View style={wiz.dotCol}>
              <View style={[
                wiz.dot,
                i === current && wiz.dotActive,
                i < current && wiz.dotDone,
              ]}>
                <Text style={[wiz.dotText, (i <= current) && wiz.dotTextActive]}>
                  {i < current ? '✓' : i + 1}
                </Text>
              </View>
              <Text style={[wiz.dotLabel, i === current && wiz.dotLabelActive]} numberOfLines={1}>
                {label}
              </Text>
            </View>
            {i < steps.length - 1 && (
              <View style={[wiz.connector, i < current && wiz.connectorDone]} />
            )}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

// ---- Barre de navigation bas de formulaire (Retour / Suivant) ----
function WizardNav({
  onBack,
  onNext,
  backLabel = 'Retour',
  nextLabel = 'Suivant',
  nextDisabled = false,
  isFirst = false,
}: {
  onBack: () => void;
  onNext: () => void;
  backLabel?: string;
  nextLabel?: string;
  nextDisabled?: boolean;
  isFirst?: boolean;
}) {
  return (
    <View style={wiz.navRow}>
      {!isFirst && (
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={wiz.backBtn}>
          <Text style={wiz.backBtnText}>‹ {backLabel}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        onPress={nextDisabled ? undefined : onNext}
        activeOpacity={0.85}
        disabled={nextDisabled}
        style={[
          wiz.nextBtn,
          isFirst && { flex: undefined, width: '100%' },
          nextDisabled && wiz.nextBtnDisabled,
        ]}
      >
        <Text style={[wiz.nextBtnText, nextDisabled && wiz.nextBtnTextDisabled]}>
          {nextLabel}
        </Text>
        {!nextDisabled && <Text style={wiz.nextBtnIcon}>→</Text>}
      </TouchableOpacity>
    </View>
  );
}

// ---- Ligne de récapitulatif (clé / valeur) ----
function RecapRow({ label, value, highlight, sub }: { label: string; value: string; highlight?: boolean; sub?: string }) {
  if (!value) return null;
  return (
    <View style={wiz.recapRow}>
      <Text style={wiz.recapLabel}>{label}</Text>
      <View style={{ alignItems: 'flex-end', flexShrink: 1 }}>
        <Text style={[wiz.recapValue, highlight && wiz.recapValueHighlight]}>{value}</Text>
        {sub ? <Text style={wiz.recapSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

// ---- Section de récapitulatif (titre + carte) ----
function RecapSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={wiz.recapSection}>
      <Text style={wiz.recapSectionTitle}>{title}</Text>
      <View style={wiz.recapCard}>{children}</View>
    </View>
  );
}

// ---- En-tête générique de récapitulatif ----
function RecapHeader({ icone, montant, sousTitre }: { icone: NomIcone; montant: number; sousTitre: string }) {
  return (
    <View style={wiz.recapHeaderWrap}>
      <View style={wiz.recapHeaderEmoji}><Icone nom={icone} taille={30} couleur={Colors.ink} /></View>
      <Text style={wiz.recapHeaderMontant}>{formatMontant(montant)}</Text>
      <Text style={wiz.recapHeaderSub}>{sousTitre}</Text>
      <View style={wiz.recapBanner}>
        <Text style={wiz.recapBannerText}>✓ Vérifiez les informations avant de valider</Text>
      </View>
    </View>
  );
}

// ---- DatePickerField ----
function DatePickerField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label?: string;
  value: string;
  onChange: (date: string) => void;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  const date = value ? new Date(value) : new Date();

  const onPickerChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (selected) onChange(format(selected, 'yyyy-MM-dd'));
  };

  if (Platform.OS === 'web') {
    return (
      <View style={{ marginBottom: Spacing.sm }}>
        {label && <Text style={dpf.label}>{label}</Text>}
        <DateTimePicker value={date} mode="date" onChange={onPickerChange} />
      </View>
    );
  }

  return (
    <View style={{ marginBottom: Spacing.sm }}>
      {label && <Text style={dpf.label}>{label}</Text>}
      <TouchableOpacity style={dpf.btn} onPress={() => setShow(true)}>
        <Text style={[dpf.btnText, !value && { color: Colors.gray400 }]}>
          {value
            ? format(new Date(value), 'EEEE d MMMM yyyy', { locale: fr })
            : placeholder || 'Choisir une date'}
        </Text>
        <Text style={dpf.icon}>📅</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPickerChange}
          locale="fr-FR"
        />
      )}
      {show && Platform.OS === 'ios' && (
        <TouchableOpacity style={dpf.iosConfirm} onPress={() => setShow(false)}>
          <Text style={{ color: Colors.blue, fontWeight: '600' }}>Confirmer</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ---- WeekPreview ----
function WeekPreview({ periode }: { periode: string }) {
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });
  const isActive = (dayIndex: number) => {
    if (periode === 'Lun-Ven') return dayIndex < 5;
    if (periode === 'Sam-Dim') return dayIndex >= 5;
    if (periode === 'Tous les jours') return true;
    return false;
  };
  const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  return (
    <View style={wpv.row}>
      {days.map((d, i) => (
        <View key={i} style={[wpv.day, isActive(i) && wpv.dayActive]}>
          <Text style={[wpv.dayLabel, isActive(i) && wpv.dayLabelActive]}>{labels[i]}</Text>
          <Text style={[wpv.dayNum, isActive(i) && wpv.dayNumActive]}>{d.getDate()}</Text>
        </View>
      ))}
    </View>
  );
}

// ---- FormHeader ----
function FormHeader({ icone, title, subtitle }: { icone: NomIcone; title: string; subtitle: string }) {
  return (
    <View style={fh.container}>
      <Icone nom={icone} taille={30} couleur={Colors.ink} />
      <Text style={fh.title}>{title}</Text>
      <Text style={fh.subtitle}>{subtitle}</Text>
    </View>
  );
}

// ---- Petit panneau d'impact (fenêtre d'impact avant validation, simplifiée) ----
function ImpactBanner({ ancien, nouveau, label }: { ancien: number; nouveau: number; label: string }) {
  const diff = nouveau - ancien;
  if (ancien === nouveau) return null;
  return (
    <View style={imp.box}>
      <Text style={imp.title}>Impact de la modification</Text>
      <Text style={imp.line}>{label} : {formatMontant(ancien)} → {formatMontant(nouveau)}</Text>
      <Text style={[imp.diff, { color: diff < 0 ? Colors.positive : Colors.negative }]}>
        {diff < 0 ? 'Économie estimée ' : 'Surcoût estimé '} {formatMontant(Math.abs(diff))}
      </Text>
    </View>
  );
}

// ===================================================================
//  GESTION DES ÉCHÉANCES (paiement échelonné) — réutilisable
// ===================================================================
function EcheancesEditor({
  total,
  echeances,
  onAdd,
  onRemove,
}: {
  total: number;
  echeances: Echeance[];
  onAdd: (e: Omit<Echeance, 'id'>) => void;
  onRemove: (id: string) => void;
}) {
  const [date, setDate] = useState('');
  const [montant, setMontant] = useState('');
  const somme = echeances.reduce((a, e) => a + e.montant, 0);
  const reste = total - somme;

  const add = () => {
    if (!date || !montant) return Alert.alert('Champs requis', 'Date et montant sont obligatoires.');
    onAdd({ date, montant: parseFloat(montant) });
    setDate('');
    setMontant('');
  };

  return (
    <View style={ech.wrap}>
      <Text style={sf.fieldLabel}>Paiements partiels</Text>
      {echeances.map((e) => (
        <View key={e.id} style={ech.row}>
          <Text style={ech.rowDate}>{format(new Date(e.date), 'd MMM yyyy', { locale: fr })}</Text>
          <Text style={ech.rowMontant}>{formatMontant(e.montant)}</Text>
          <TouchableOpacity onPress={() => onRemove(e.id)}>
            <Text style={{ fontSize: 15 }}>🗑️</Text>
          </TouchableOpacity>
        </View>
      ))}
      <View style={ech.addRow}>
        <DatePickerField value={date} onChange={setDate} placeholder="Date" />
        <TextInput
          value={montant}
          onChangeText={setMontant}
          placeholder="Montant"
          keyboardType="numeric"
          placeholderTextColor={Colors.gray400}
          style={[sf.input, { marginBottom: Spacing.sm }]}
        />
        <Button label="+ Ajouter ce paiement" onPress={add} variant="outline" />
      </View>
      <Text style={[ech.resume, reste !== 0 && { color: Colors.negative }]}>
        Total réparti : {formatMontant(somme)} / {formatMontant(total)}
        {reste !== 0 ? `  (reste ${formatMontant(reste)})` : '  ✓ complet'}
      </Text>
    </View>
  );
}

// ===================================================================
//  GESTION DES TRANCHES HEBDOMADAIRES (par défaut / exception)
// ===================================================================
function TranchesEditor({ tranches, onChange }: { tranches: TrancheHebdo[]; onChange: (t: TrancheHebdo[]) => void }) {
  const [jours, setJours] = useState('Lun-Ven');
  const [montant, setMontant] = useState('');

  const add = () => {
    if (!montant) return;
    onChange([...tranches, { id: uidLocal(), jours: jours as any, montant: parseFloat(montant) }]);
    setMontant('');
  };
  const remove = (id: string) => onChange(tranches.filter(t => t.id !== id));

  // Détection de chevauchement : deux tranches qui couvrent le même jour
  // additionneraient leurs montants — la spec impose des tranches disjointes.
  const joursCouverts = (label: string): number[] => {
    if (label === 'Tous les jours') return [0, 1, 2, 3, 4, 5, 6];
    if (label === 'Lun-Ven') return [1, 2, 3, 4, 5];
    if (label === 'Sam-Dim') return [0, 6];
    const index = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'].indexOf(label);
    return index >= 0 ? [index] : [];
  };
  const chevauchement = (() => {
    const vus = new Set<number>();
    for (const tranche of tranches) {
      for (const jour of joursCouverts(String(tranche.jours))) {
        if (vus.has(jour)) return true;
        vus.add(jour);
      }
    }
    return false;
  })();

  return (
    <View style={ech.wrap}>
      {tranches.map(t => (
        <View key={t.id} style={ech.row}>
          <Text style={ech.rowDate}>{t.jours}</Text>
          <Text style={ech.rowMontant}>{formatMontant(t.montant)}</Text>
          <TouchableOpacity onPress={() => remove(t.id)}>
            <Text style={{ fontSize: 15 }}>🗑️</Text>
          </TouchableOpacity>
        </View>
      ))}
      {chevauchement && (
        <Text style={{ fontSize: 12, color: Colors.caution, marginBottom: 6 }}>
          ⚠ Deux tranches couvrent les mêmes jours : leurs montants s'additionneraient.
        </Text>
      )}
      <SelectPill options={JOURS_TRANCHE} value={jours} onChange={setJours} />
      <TextInput
        value={montant}
        onChangeText={setMontant}
        placeholder="Montant pour ces jours"
        keyboardType="numeric"
        placeholderTextColor={Colors.gray400}
        style={[sf.input, { marginTop: Spacing.sm, marginBottom: Spacing.sm }]}
      />
      <Button label="+ Ajouter la tranche" onPress={add} variant="outline" />
    </View>
  );
}

// ===================================================================
//  GESTION DES PÉRIODES D'EXCEPTION / EXCLUSION
// ===================================================================
function PeriodesExceptionEditor({
  periodes, onAdd, onRemove,
}: {
  periodes: PeriodeException[];
  onAdd: (p: Omit<PeriodeException, 'id'>) => void;
  onRemove: (id: string) => void;
}) {
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [recurrent, setRecurrent] = useState(false);
  const [tranches, setTranches] = useState<TrancheHebdo[]>([]);

  const add = () => {
    if (!dateDebut || !dateFin || tranches.length === 0) {
      return Alert.alert('Champs requis', 'Dates et au moins une tranche sont nécessaires.');
    }
    onAdd({ dateDebut, dateFin, recurrentAnnuel: recurrent, tranches });
    setDateDebut(''); setDateFin(''); setRecurrent(false); setTranches([]);
  };

  return (
    <View style={ech.wrap}>
      <Text style={sf.fieldLabel}>Périodes d'exception (priment sur la config par défaut)</Text>
      {periodes.map(p => (
        <View key={p.id} style={pex.card}>
          <Text style={pex.cardTitle}>
            {format(new Date(p.dateDebut), 'd MMM', { locale: fr })} → {format(new Date(p.dateFin), 'd MMM', { locale: fr })}
            {p.recurrentAnnuel ? ' (chaque année)' : ''}
          </Text>
          {p.tranches.map(t => (
            <Text key={t.id} style={pex.cardLine}>{t.jours} : {formatMontant(t.montant)}</Text>
          ))}
          <TouchableOpacity onPress={() => onRemove(p.id)} style={{ marginTop: 4 }}>
            <Text style={{ color: Colors.negative, fontSize: 13, fontWeight: '600' }}>Supprimer cette exception</Text>
          </TouchableOpacity>
        </View>
      ))}

      <DatePickerField label="Début" value={dateDebut} onChange={setDateDebut} />
      <DatePickerField label="Fin" value={dateFin} onChange={setDateFin} />
      <Toggle options={['Ponctuelle', 'Récurrente / an']} value={recurrent ? 'Récurrente / an' : 'Ponctuelle'} onChange={(v) => setRecurrent(v === 'Récurrente / an')} />
      <Text style={[sf.fieldLabel, { marginTop: Spacing.sm }]}>Tranches pendant cette période</Text>
      <TranchesEditor tranches={tranches} onChange={setTranches} />
      <Button label="+ Ajouter cette période d'exception" onPress={add} variant="blue" style={{ marginTop: Spacing.sm }} />
    </View>
  );
}

function PeriodesExclusionEditor({
  periodes, onAdd, onRemove,
}: {
  periodes: PeriodeExclusion[];
  onAdd: (p: Omit<PeriodeExclusion, 'id'>) => void;
  onRemove: (id: string) => void;
}) {
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [recurrent, setRecurrent] = useState(false);

  const add = () => {
    if (!dateDebut || !dateFin) return Alert.alert('Champs requis', 'Dates de début et de fin obligatoires.');
    onAdd({ dateDebut, dateFin, recurrentAnnuel: recurrent });
    setDateDebut(''); setDateFin(''); setRecurrent(false);
  };

  return (
    <View style={ech.wrap}>
      <Text style={sf.fieldLabel}>Périodes d'exclusion (désactive totalement cette rubrique)</Text>
      {periodes.map(p => (
        <View key={p.id} style={pex.card}>
          <Text style={pex.cardTitle}>
            {format(new Date(p.dateDebut), 'd MMM', { locale: fr })} → {format(new Date(p.dateFin), 'd MMM', { locale: fr })}
            {p.recurrentAnnuel ? ' (chaque année)' : ''}
          </Text>
          <TouchableOpacity onPress={() => onRemove(p.id)} style={{ marginTop: 4 }}>
            <Text style={{ color: Colors.negative, fontSize: 13, fontWeight: '600' }}>Supprimer cette exclusion</Text>
          </TouchableOpacity>
        </View>
      ))}
      <DatePickerField label="Début" value={dateDebut} onChange={setDateDebut} />
      <DatePickerField label="Fin" value={dateFin} onChange={setDateFin} />
      <Toggle options={['Ponctuelle', 'Récurrente / an']} value={recurrent ? 'Récurrente / an' : 'Ponctuelle'} onChange={(v) => setRecurrent(v === 'Récurrente / an')} />
      <Button label="+ Ajouter cette exclusion" onPress={add} variant="outline" style={{ marginTop: Spacing.sm }} />
    </View>
  );
}

// ===================================================================
//  CHARGE FORM — Wizard multi-étapes avec récapitulatif final
// ===================================================================
const CHARGE_STEPS = ['Infos', 'Fréquence', 'Avancé', 'Résumé'];

export function ChargeForm({ initial, onSave, onClose }: {
  initial?: Partial<Charge>;
  onSave: (c: Omit<Charge, 'id'>) => void;
  onClose: () => void;
}) {
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [categorie, setCategorie] = useState(initial?.categorie || '');
  const [montant, setMontant] = useState(initial?.montant?.toString() || '');
  const [type, setType] = useState<'Fixe' | 'Variable'>(initial?.type || 'Fixe');
  const [periode, setPeriode] = useState<string>(initial?.periode || 'Mensuel');
  const [jourDuMois, setJourDuMois] = useState(initial?.jourDuMois?.toString() || '');
  const [dateSpecifique, setDateSpecifique] = useState(initial?.dateSpecifique || '');
  const [dateDebut, setDateDebut] = useState(initial?.dateDebut || '');
  const [dateEffet, setDateEffet] = useState(initial?.dateEffet || '');
  const [showCats, setShowCats] = useState(false);

  // Flexibilité avancée
  const [echelonne, setEchelonne] = useState(!!initial?.echelonne);
  const [echeances, setEcheances] = useState<Echeance[]>(initial?.echeances || []);
  const [tranchesHebdo, setTranchesHebdo] = useState<TrancheHebdo[]>(initial?.tranchesHebdo || []);
  const [periodesException, setPeriodesException] = useState<PeriodeException[]>(initial?.periodesException || []);
  const [periodesExclusion, setPeriodesExclusion] = useState<PeriodeExclusion[]>(initial?.periodesExclusion || []);
  const [showAvance, setShowAvance] = useState(false);

  const periodique = periode === 'Lun-Ven' || periode === 'Sam-Dim' || periode === 'Tous les jours';

  // Étape "Avancé" n'est pertinente que pour les charges périodiques ; on la saute sinon
  const steps = periodique ? CHARGE_STEPS : CHARGE_STEPS.filter(s => s !== 'Avancé');
  const [stepIndex, setStepIndex] = useState(0);
  const isLast = stepIndex === steps.length - 1;
  const isFirst = stepIndex === 0;

  const validateStep1 = () => {
    if (!libelle.trim() || !montant.trim()) {
      Alert.alert('Champs requis', 'Libellé et montant sont obligatoires.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (periode === 'Ponctuel' && !dateSpecifique) {
      Alert.alert('Champ requis', 'La date de la dépense est obligatoire.');
      return false;
    }
    if (periode === 'Ponctuel' && echelonne) {
      const somme = echeances.reduce((a, e) => a + e.montant, 0);
      if (Math.round(somme) !== Math.round(parseFloat(montant) || 0)) {
        Alert.alert(
          'Vérification',
          `La somme des paiements (${formatMontant(somme)}) ne correspond pas au total (${formatMontant(parseFloat(montant) || 0)}). Vous pourrez ajuster avant de valider.`,
        );
      }
    }
    return true;
  };

  const goNext = () => {
    const label = steps[stepIndex];
    if (label === 'Infos' && !validateStep1()) return;
    if (label === 'Fréquence' && !validateStep2()) return;
    if (isLast) {
      doSave();
      return;
    }
    setStepIndex(stepIndex + 1);
  };

  const goBack = () => {
    if (isFirst) return;
    setStepIndex(stepIndex - 1);
  };

  const doSave = () => {
    onSave({
      libelle: libelle.trim(),
      categorie: categorie || undefined,
      montant: parseFloat(montant),
      type,
      periode,
      jourDuMois: periode === 'Mensuel' ? (parseInt(jourDuMois) || undefined) : undefined,
      dateSpecifique: periode === 'Ponctuel' ? dateSpecifique : undefined,
      dateDebut: dateDebut || undefined,
      dateEffet: dateEffet || new Date().toISOString(),
      echelonne: periode === 'Ponctuel' ? echelonne : false,
      echeances: periode === 'Ponctuel' && echelonne ? echeances : undefined,
      tranchesHebdo: periodique && type === 'Variable' ? tranchesHebdo : undefined,
      periodesException: periodique ? periodesException : undefined,
      periodesExclusion: periodique ? periodesExclusion : undefined,
    });
    onClose();
  };

  const currentLabel = steps[stepIndex];
  const montantNum = parseFloat(montant) || 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepHeader steps={steps} current={stepIndex} />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ padding: Spacing.sm }}>

          {/* ÉTAPE 1 — Infos de base */}
          {currentLabel === 'Infos' && (
            <>
              <FormHeader icone="depense" title="Dépense / Charge" subtitle="Renseignez les détails de votre charge" />

              {initial && <ImpactBanner ancien={initial.montant || 0} nouveau={montantNum} label={libelle || 'Montant'} />}

              <Text style={sf.fieldLabel}>Nom de la dépense *</Text>
              <TextInput
                value={libelle}
                onChangeText={setLibelle}
                placeholder="Ex: Loyer, Carburant, Internet…"
                placeholderTextColor={Colors.gray400}
                style={sf.input}
                autoFocus
              />

              <Text style={sf.fieldLabel}>Catégorie</Text>
              <TouchableOpacity style={sf.catBtn} onPress={() => setShowCats(!showCats)}>
                <Text style={[sf.catBtnText, categorie ? { color: Colors.black } : { color: Colors.gray400 }]}>
                  {categorie || 'Sélectionner une catégorie…'}
                </Text>
                <Text style={{ color: Colors.gray400 }}>▾</Text>
              </TouchableOpacity>
              {showCats && (
                <View style={sf.catList}>
                  {CATEGORIES_CHARGE.map(c => (
                    <TouchableOpacity key={c} onPress={() => { setCategorie(c); setShowCats(false); }} style={sf.catItem}>
                      <Text style={sf.catItemText}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={sf.fieldLabel}>Montant {periode === 'Ponctuel' ? 'total ' : ''}(FCFA) *</Text>
              <TextInput
                value={montant}
                onChangeText={setMontant}
                placeholder="0"
                placeholderTextColor={Colors.gray400}
                keyboardType="numeric"
                style={[sf.input, sf.bigMontant]}
              />

              <Text style={sf.fieldLabel}>Type de dépense</Text>
              <Toggle
                options={['Fixe', 'Variable']}
                value={type}
                onChange={(v) => setType(v as 'Fixe' | 'Variable')}
              />

              <DatePickerField
                label="Date de début (optionnel)"
                value={dateDebut}
                onChange={setDateDebut}
                placeholder="Choisir la date de début"
              />
            </>
          )}

          {/* ÉTAPE 2 — Fréquence / Dates */}
          {currentLabel === 'Fréquence' && (
            <>
              <FormHeader icone="calendrier" title="Fréquence" subtitle="Quand cette dépense intervient-elle ?" />

              <Text style={sf.fieldLabel}>Fréquence *</Text>
              <SelectPill options={PERIODES} value={periode} onChange={setPeriode} />

              {periodique && (
                <View style={{ marginTop: Spacing.sm, marginBottom: Spacing.sm }}>
                  <Text style={[sf.fieldLabel, { marginBottom: 8 }]}>Jours d'application (semaine en cours)</Text>
                  <WeekPreview periode={periode} />
                </View>
              )}

              {periode === 'Mensuel' && (
                <Input
                  label="Jour du mois (1-31)"
                  value={jourDuMois}
                  onChangeText={setJourDuMois}
                  keyboardType="numeric"
                  placeholder="Ex: 25"
                />
              )}
              {periode === 'Ponctuel' && (
                <>
                  <DatePickerField
                    label="Date de la dépense *"
                    value={dateSpecifique}
                    onChange={setDateSpecifique}
                    placeholder="Choisir la date"
                  />
                  <View style={{ marginTop: Spacing.sm }}>
                    <Text style={sf.fieldLabel}>Paiement échelonné</Text>
                    <Toggle
                      options={['Paiement unique', 'Plusieurs paiements']}
                      value={echelonne ? 'Plusieurs paiements' : 'Paiement unique'}
                      onChange={(v) => setEchelonne(v === 'Plusieurs paiements')}
                    />
                  </View>
                  {echelonne && (
                    <EcheancesEditor
                      total={montantNum}
                      echeances={echeances}
                      onAdd={(e) => setEcheances([...echeances, { ...e, id: uidLocal() }])}
                      onRemove={(id) => setEcheances(echeances.filter(e => e.id !== id))}
                    />
                  )}
                </>
              )}

              <DatePickerField
                label="Date de prise d'effet de cette config (non-rétroactif)"
                value={dateEffet}
                onChange={setDateEffet}
                placeholder="Par défaut : aujourd'hui"
              />
            </>
          )}

          {/* ÉTAPE 3 — Configuration avancée (seulement si périodique) */}
          {currentLabel === 'Avancé' && (
            <>
              <FormHeader icone="reglage" title="Configuration avancée" subtitle="Tranches, exceptions et exclusions (optionnel)" />

              {type === 'Variable' && (
                <>
                  <Text style={[sf.fieldLabel, { marginTop: Spacing.sm }]}>Tranches par défaut (ex: Lun-Ven 1000, Sam 500, Dim 200)</Text>
                  <TranchesEditor tranches={tranchesHebdo} onChange={setTranchesHebdo} />
                  <Divider />
                </>
              )}
              <View style={{ marginTop: Spacing.sm }}>
                <PeriodesExceptionEditor
                  periodes={periodesException}
                  onAdd={(p) => setPeriodesException([...periodesException, { ...p, id: uidLocal() }])}
                  onRemove={(id) => setPeriodesException(periodesException.filter(p => p.id !== id))}
                />
              </View>
              <Divider />
              <View style={{ marginTop: Spacing.sm }}>
                <PeriodesExclusionEditor
                  periodes={periodesExclusion}
                  onAdd={(p) => setPeriodesExclusion([...periodesExclusion, { ...p, id: uidLocal() }])}
                  onRemove={(id) => setPeriodesExclusion(periodesExclusion.filter(p => p.id !== id))}
                />
              </View>
            </>
          )}

          {/* ÉTAPE FINALE — Récapitulatif */}
          {currentLabel === 'Résumé' && (
            <>
              <RecapHeader icone="depense" montant={montantNum} sousTitre={libelle || 'Dépense'} />

              <RecapSection title="Informations générales">
                <RecapRow label="Nom" value={libelle} />
                <RecapRow label="Catégorie" value={categorie || '—'} />
                <RecapRow label="Type" value={type} />
                <RecapRow label="Montant" value={formatMontant(montantNum)} highlight />
                {dateDebut && <RecapRow label="Date de début" value={formatDateDisplay(dateDebut) || ''} />}
              </RecapSection>

              <RecapSection title="Fréquence">
                <RecapRow label="Fréquence" value={periode} />
                {periode === 'Mensuel' && jourDuMois && <RecapRow label="Jour du mois" value={jourDuMois} />}
                {periode === 'Ponctuel' && dateSpecifique && (
                  <RecapRow label="Date prévue" value={formatDateDisplay(dateSpecifique) || ''} />
                )}
                {periode === 'Ponctuel' && (
                  <RecapRow label="Paiement" value={echelonne ? `Échelonné (${echeances.length} paiement(s))` : 'Unique'} />
                )}
                <RecapRow label="Prise d'effet" value={formatDateDisplay(dateEffet) || "Aujourd'hui"} />
              </RecapSection>

              {periodique && (tranchesHebdo.length > 0 || periodesException.length > 0 || periodesExclusion.length > 0) && (
                <RecapSection title="Configuration avancée">
                  {tranchesHebdo.length > 0 && (
                    <RecapRow label="Tranches par défaut" value={`${tranchesHebdo.length} configurée(s)`} />
                  )}
                  {periodesException.length > 0 && (
                    <RecapRow label="Périodes d'exception" value={`${periodesException.length} configurée(s)`} />
                  )}
                  {periodesExclusion.length > 0 && (
                    <RecapRow label="Périodes d'exclusion" value={`${periodesExclusion.length} configurée(s)`} />
                  )}
                </RecapSection>
              )}

              {periode === 'Ponctuel' && echelonne && echeances.length > 0 && (
                <RecapSection title="Détail des paiements">
                  {echeances.map(e => (
                    <RecapRow key={e.id} label={formatDateDisplay(e.date) || ''} value={formatMontant(e.montant)} />
                  ))}
                </RecapSection>
              )}
            </>
          )}

          <WizardNav
            isFirst={isFirst}
            onBack={goBack}
            onNext={goNext}
            nextLabel={isLast ? (initial ? 'Modifier' : 'Confirmer et ajouter') : 'Suivant'}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ===================================================================
//  ENGAGEMENT FORM — Wizard 2 étapes (Infos → Résumé)
// ===================================================================
const ENGAGEMENT_STEPS = ['Infos', 'Résumé'];

export function EngagementForm({ initial, onSave, onClose }: {
  initial?: Partial<Engagement>;
  onSave: (e: Omit<Engagement, 'id'>) => void;
  onClose: () => void;
}) {
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [montant, setMontant] = useState(initial?.montant?.toString() || '');
  const [date, setDate] = useState(initial?.datePrevueRemb || '');
  const [echelonne, setEchelonne] = useState(!!initial?.echelonne);
  const [echeances, setEcheances] = useState<Echeance[]>(initial?.echeances || []);

  const [stepIndex, setStepIndex] = useState(0);
  const isLast = stepIndex === ENGAGEMENT_STEPS.length - 1;
  const isFirst = stepIndex === 0;
  const montantNum = parseFloat(montant) || 0;

  const validateStep1 = () => {
    if (!libelle.trim() || !montant.trim()) {
      Alert.alert('Champs requis', 'Libellé et montant sont obligatoires.');
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (stepIndex === 0 && !validateStep1()) return;
    if (isLast) { doSave(); return; }
    setStepIndex(stepIndex + 1);
  };
  const goBack = () => { if (!isFirst) setStepIndex(stepIndex - 1); };

  const doSave = () => {
    onSave({
      libelle: libelle.trim(),
      montant: montantNum,
      datePrevueRemb: date || undefined,
      echelonne,
      echeances: echelonne ? echeances : undefined,
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepHeader steps={ENGAGEMENT_STEPS} current={stepIndex} />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ padding: Spacing.sm }}>

          {stepIndex === 0 && (
            <>
              <FormHeader icone="plan" title="Engagement / Dette" subtitle="Montant que vous devez rembourser" />

              <Text style={sf.fieldLabel}>Libellé *</Text>
              <TextInput
                value={libelle}
                onChangeText={setLibelle}
                placeholder="Ex: Remboursement Jean, Crédit banque…"
                placeholderTextColor={Colors.gray400}
                style={sf.input}
                autoFocus
              />

              <Text style={sf.fieldLabel}>Montant (FCFA) *</Text>
              <TextInput
                value={montant}
                onChangeText={setMontant}
                placeholder="0"
                placeholderTextColor={Colors.gray400}
                keyboardType="numeric"
                style={[sf.input, sf.bigMontant]}
              />

              <DatePickerField
                label="Date prévue de remboursement"
                value={date}
                onChange={setDate}
                placeholder="Choisir la date"
              />

              <Text style={sf.fieldLabel}>Remboursement échelonné</Text>
              <Toggle
                options={['Paiement unique', 'Plusieurs paiements']}
                value={echelonne ? 'Plusieurs paiements' : 'Paiement unique'}
                onChange={(v) => setEchelonne(v === 'Plusieurs paiements')}
              />
              {echelonne && (
                <EcheancesEditor
                  total={montantNum}
                  echeances={echeances}
                  onAdd={(e) => setEcheances([...echeances, { ...e, id: uidLocal() }])}
                  onRemove={(id) => setEcheances(echeances.filter(e => e.id !== id))}
                />
              )}
            </>
          )}

          {stepIndex === 1 && (
            <>
              <RecapHeader icone="plan" montant={montantNum} sousTitre={libelle || 'Engagement'} />
              <RecapSection title="Détails de l'engagement">
                <RecapRow label="Libellé" value={libelle} />
                <RecapRow label="Montant" value={formatMontant(montantNum)} highlight />
                {date && <RecapRow label="Remboursement prévu" value={formatDateDisplay(date) || ''} />}
                <RecapRow label="Paiement" value={echelonne ? `Échelonné (${echeances.length} paiement(s))` : 'Unique'} />
              </RecapSection>
              {echelonne && echeances.length > 0 && (
                <RecapSection title="Détail des paiements">
                  {echeances.map(e => (
                    <RecapRow key={e.id} label={formatDateDisplay(e.date) || ''} value={formatMontant(e.montant)} />
                  ))}
                </RecapSection>
              )}
            </>
          )}

          <WizardNav
            isFirst={isFirst}
            onBack={goBack}
            onNext={goNext}
            nextLabel={isLast ? (initial ? 'Modifier' : "Confirmer l'engagement") : 'Suivant'}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---- Besoin Form (court — reste en une seule étape) ----
export function BesoinForm({ initial, onSave, onClose }: {
  initial?: Partial<Besoin>;
  onSave: (b: Omit<Besoin, 'id'>) => void;
  onClose: () => void;
}) {
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [montant, setMontant] = useState(initial?.montant?.toString() || '');
  const [date, setDate] = useState(initial?.datePrevue || '');

  const save = () => {
    if (!libelle.trim() || !montant.trim()) return Alert.alert('Champs requis', 'Libellé et montant sont obligatoires.');
    onSave({ libelle: libelle.trim(), montant: parseFloat(montant), datePrevue: date || undefined });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ padding: Spacing.sm }}>
          <FormHeader icone="economie" title="Besoin / Achat planifié" subtitle="Ce que vous souhaitez acquérir" />

          <Text style={sf.fieldLabel}>Libellé *</Text>
          <TextInput
            value={libelle}
            onChangeText={setLibelle}
            placeholder="Ex: Nouveau frigo, Téléphone…"
            placeholderTextColor={Colors.gray400}
            style={sf.input}
            autoFocus
          />

          <Text style={sf.fieldLabel}>Montant estimé (FCFA) *</Text>
          <TextInput
            value={montant}
            onChangeText={setMontant}
            placeholder="0"
            placeholderTextColor={Colors.gray400}
            keyboardType="numeric"
            style={[sf.input, sf.bigMontant]}
          />

          <DatePickerField
            label="Date souhaitée d'acquisition (optionnel)"
            value={date}
            onChange={setDate}
            placeholder="Choisir la date souhaitée"
          />

          <Button label={initial ? 'Modifier' : 'Ajouter le besoin'} onPress={save} variant="blue" size="lg" style={{ marginTop: Spacing.md }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---- Entrée Form (court — reste en une seule étape) ----
export function EntreeForm({ initial, onSave, onClose }: {
  initial?: Partial<EntreeFinanciere>;
  onSave: (e: Omit<EntreeFinanciere, 'id'>) => void;
  onClose: () => void;
}) {
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [montant, setMontant] = useState(initial?.montant?.toString() || '');
  const [periode, setPeriode] = useState<string>(initial?.periode || 'Mensuel');
  const [jourDuMois, setJourDuMois] = useState(initial?.jourDuMois?.toString() || '');
  const [dateSpecifique, setDateSpecifique] = useState(initial?.dateSpecifique || '');

  const save = () => {
    if (!libelle.trim() || !montant.trim()) return Alert.alert('Champs requis', 'Libellé et montant sont obligatoires.');
    onSave({
      libelle: libelle.trim(),
      amount: parseFloat(montant),
      montant: parseFloat(montant),
      periode,
      jourDuMois: periode === 'Mensuel' ? parseInt(jourDuMois) : undefined,
      dateSpecifique: periode === 'Ponctuel' ? dateSpecifique : undefined,
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ padding: Spacing.sm }}>
          <FormHeader icone="revenu" title="Entrée d'argent" subtitle="Revenus et ressources financières" />

          <Text style={sf.fieldLabel}>Libellé *</Text>
          <TextInput
            value={libelle}
            onChangeText={setLibelle}
            placeholder="Ex: Salaire, Freelance, Loyer reçu…"
            placeholderTextColor={Colors.gray400}
            style={sf.input}
            autoFocus
          />

          <Text style={sf.fieldLabel}>Montant (FCFA) *</Text>
          <TextInput
            value={montant}
            onChangeText={setMontant}
            placeholder="0"
            placeholderTextColor={Colors.gray400}
            keyboardType="numeric"
            style={[sf.input, sf.bigMontant]}
          />

          <Text style={sf.fieldLabel}>Fréquence *</Text>
          <SelectPill options={PERIODES_ENTREE} value={periode} onChange={setPeriode} />

          {periode === 'Mensuel' && (
            <Input
              label="Jour du mois (ex: 25)"
              value={jourDuMois}
              onChangeText={setJourDuMois}
              keyboardType="numeric"
              placeholder="Ex: 25"
            />
          )}
          {periode === 'Ponctuel' && (
            <DatePickerField
              label="Date de l'entrée *"
              value={dateSpecifique}
              onChange={setDateSpecifique}
              placeholder="Choisir la date"
            />
          )}

          <Button label={initial ? 'Modifier' : 'Ajouter l\'entrée'} onPress={save} variant="blue" size="lg" style={{ marginTop: Spacing.md }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---- Épargne : formulaire de transfert (court — reste en une seule étape) ----
export function EpargneTransfertForm({ sens, soldeDisponible, soldeEpargne, onSave, onClose }: {
  sens: 'vers_epargne' | 'vers_solde';
  soldeDisponible: number;
  soldeEpargne: number;
  onSave: (montant: number, type: 'epargne_pure' | 'investissement', commentaire?: string) => void;
  onClose: () => void;
}) {
  const [montant, setMontant] = useState('');
  const [type, setType] = useState<'epargne_pure' | 'investissement'>('epargne_pure');
  const [commentaire, setCommentaire] = useState('');
  const plafond = sens === 'vers_epargne' ? soldeDisponible : soldeEpargne;

  const save = () => {
    const m = parseFloat(montant);
    if (!m || m <= 0) return Alert.alert('Montant invalide');
    if (m > plafond) return Alert.alert('Montant trop élevé', `Maximum disponible : ${formatMontant(plafond)}`);
    onSave(m, type, commentaire || undefined);
    onClose();
  };

  return (
    <View style={{ padding: Spacing.sm }}>
      <FormHeader
        icone="epargne"
        title={sens === 'vers_epargne' ? 'Solde → Épargne' : 'Épargne → Solde'}
        subtitle={`Disponible : ${formatMontant(plafond)}`}
      />
      <Text style={sf.fieldLabel}>Montant (FCFA) *</Text>
      <TextInput
        value={montant}
        onChangeText={setMontant}
        placeholder="0"
        placeholderTextColor={Colors.gray400}
        keyboardType="numeric"
        style={[sf.input, sf.bigMontant]}
        autoFocus
      />
      {sens === 'vers_epargne' && (
        <>
          <Text style={[sf.fieldLabel, { marginTop: Spacing.sm }]}>Type</Text>
          <Toggle options={['epargne_pure', 'investissement']} value={type} onChange={(v) => setType(v as any)} />
        </>
      )}
      <Text style={[sf.fieldLabel, { marginTop: Spacing.sm }]}>Commentaire (optionnel)</Text>
      <TextInput
        value={commentaire}
        onChangeText={setCommentaire}
        placeholder="Justification du transfert…"
        placeholderTextColor={Colors.gray400}
        style={sf.input}
      />
      <Button label="Confirmer le transfert" onPress={save} variant="blue" size="lg" style={{ marginTop: Spacing.md }} />
    </View>
  );
}

// ===================================================================
//  INVESTISSEMENT FORM — Wizard 3 étapes (Infos → Planning → Résumé)
// ===================================================================
const INVEST_STEPS = ['Infos', 'Planning', 'Résumé'];

export function InvestissementForm({ initial, onSave, onClose }: {
  initial?: Partial<Investissement>;
  onSave: (i: Omit<Investissement, 'id'>) => void;
  onClose: () => void;
}) {
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [type, setType] = useState<TypeInvestissement>(initial?.type || 'cotisation');
  const [montantPeriodique, setMontantPeriodique] = useState(initial?.montantPeriodique?.toString() || '');
  const [frequence, setFrequence] = useState(initial?.frequence || 'Mensuel');
  const [dateDebut, setDateDebut] = useState(initial?.dateDebut || '');
  const [dateFin, setDateFin] = useState(initial?.dateFin || '');
  const [retourMontant, setRetourMontant] = useState(initial?.retourMontant?.toString() || '');
  const [retourDate, setRetourDate] = useState(initial?.retourDate || '');
  const [commentaire, setCommentaire] = useState(initial?.commentaire || '');

  const [stepIndex, setStepIndex] = useState(0);
  const isLast = stepIndex === INVEST_STEPS.length - 1;
  const isFirst = stepIndex === 0;
  const montantNum = parseFloat(montantPeriodique) || 0;
  const retourNum = parseFloat(retourMontant) || 0;

  const validateStep1 = () => {
    if (!libelle.trim() || !montantPeriodique) {
      Alert.alert('Champs requis', 'Libellé et montant périodique sont obligatoires.');
      return false;
    }
    return true;
  };
  const validateStep2 = () => {
    if (!dateDebut) {
      Alert.alert('Champ requis', 'La date de début est obligatoire.');
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (stepIndex === 0 && !validateStep1()) return;
    if (stepIndex === 1 && !validateStep2()) return;
    if (isLast) { doSave(); return; }
    setStepIndex(stepIndex + 1);
  };
  const goBack = () => { if (!isFirst) setStepIndex(stepIndex - 1); };

  const doSave = () => {
    onSave({
      libelle: libelle.trim(),
      type,
      montantPeriodique: montantNum,
      frequence,
      dateDebut,
      dateFin: dateFin || undefined,
      retourMontant: type === 'cotisation' ? retourNum || undefined : undefined,
      retourDate: type === 'cotisation' ? (retourDate || undefined) : undefined,
      statut: 'actif',
      commentaire: commentaire || undefined,
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepHeader steps={INVEST_STEPS} current={stepIndex} />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ padding: Spacing.sm }}>

          {/* ÉTAPE 1 — Infos de base */}
          {stepIndex === 0 && (
            <>
              <FormHeader icone="investissement" title="Dépense d'investissement" subtitle="Sortie en attente d'un retour" />

              <Text style={sf.fieldLabel}>Libellé *</Text>
              <TextInput
                value={libelle}
                onChangeText={setLibelle}
                placeholder="Ex: Tontine, Plan épargne…"
                placeholderTextColor={Colors.gray400}
                style={sf.input}
                autoFocus
              />

              <Text style={sf.fieldLabel}>Type d'investissement *</Text>
              <Toggle
                options={['cotisation', 'epargne_programmee']}
                value={type}
                onChange={(v) => setType(v as TypeInvestissement)}
              />
              <Text style={s.itemSub}>
                {type === 'cotisation'
                  ? 'Sorties périodiques avec un retour global attendu à une date donnée.'
                  : "Sorties récurrentes vers l'épargne, sans retour promis."}
              </Text>

              <Text style={[sf.fieldLabel, { marginTop: Spacing.sm }]}>Montant périodique (FCFA) *</Text>
              <TextInput
                value={montantPeriodique}
                onChangeText={setMontantPeriodique}
                placeholder="0"
                placeholderTextColor={Colors.gray400}
                keyboardType="numeric"
                style={[sf.input, sf.bigMontant]}
              />

              <Text style={sf.fieldLabel}>Fréquence *</Text>
              <SelectPill options={FREQ_INVEST} value={frequence} onChange={setFrequence} />
            </>
          )}

          {/* ÉTAPE 2 — Planning / Retour attendu */}
          {stepIndex === 1 && (
            <>
              <FormHeader icone="calendrier" title="Planning" subtitle="Dates et retour attendu" />

              <DatePickerField label="Date de début *" value={dateDebut} onChange={setDateDebut} />
              <DatePickerField label="Date de fin (optionnel)" value={dateFin} onChange={setDateFin} />

              {type === 'cotisation' && (
                <>
                  <Divider />
                  <Text style={[sf.fieldLabel, { marginTop: Spacing.sm }]}>Retour attendu</Text>
                  <TextInput
                    value={retourMontant}
                    onChangeText={setRetourMontant}
                    placeholder="Montant global du retour"
                    placeholderTextColor={Colors.gray400}
                    keyboardType="numeric"
                    style={sf.input}
                  />
                  <DatePickerField label="Date de réception prévue" value={retourDate} onChange={setRetourDate} />
                </>
              )}

              <Text style={[sf.fieldLabel, { marginTop: Spacing.sm }]}>Commentaire</Text>
              <TextInput
                value={commentaire}
                onChangeText={setCommentaire}
                placeholder="Optionnel"
                placeholderTextColor={Colors.gray400}
                style={sf.input}
              />
            </>
          )}

          {/* ÉTAPE FINALE — Récapitulatif */}
          {stepIndex === 2 && (
            <>
              <RecapHeader icone="investissement" montant={montantNum} sousTitre={libelle || 'Investissement'} />

              <RecapSection title="Détails">
                <RecapRow label="Libellé" value={libelle} />
                <RecapRow label="Type" value={type === 'cotisation' ? 'Cotisation' : 'Épargne programmée'} />
                <RecapRow label="Montant périodique" value={formatMontant(montantNum)} highlight />
                <RecapRow label="Fréquence" value={frequence} />
              </RecapSection>

              <RecapSection title="Planning">
                <RecapRow label="Date de début" value={formatDateDisplay(dateDebut) || ''} />
                {dateFin && <RecapRow label="Date de fin" value={formatDateDisplay(dateFin) || ''} />}
                {type === 'cotisation' && retourNum > 0 && (
                  <RecapRow label="Retour attendu" value={formatMontant(retourNum)} />
                )}
                {type === 'cotisation' && retourDate && (
                  <RecapRow label="Date de réception" value={formatDateDisplay(retourDate) || ''} />
                )}
              </RecapSection>

              {commentaire && (
                <RecapSection title="Commentaire">
                  <RecapRow label="Note" value={commentaire} />
                </RecapSection>
              )}
            </>
          )}

          <WizardNav
            isFirst={isFirst}
            onBack={goBack}
            onNext={goNext}
            nextLabel={isLast ? (initial ? 'Modifier' : "Confirmer l'investissement") : 'Suivant'}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---- Item Row ----
function ItemRow({ title, subtitle, date, amount, tag, onEdit, onDelete, onProgramme,programmeLie,cible }: {
  title: string;
  subtitle?: string;
  date?: string;
  amount: number;
  tag?: string;
  onEdit: () => void;
  onDelete: () => void;
  onProgramme?: () => void;
  programmeLie?:boolean;
  cible?:CibleAjustement;
}) {
  const [ouvert,setOuvert]=useState(false),[plus,setPlus]=useState(false),[poste,setPoste]=useState(false);
  const carteDepense=useWindowDimensions().width<=480&&!!cible&&['charge','besoin','engagement'].includes(cible.type);
  return <View style={{paddingVertical:carteDepense?4:8,borderBottomWidth:carteDepense?0:1,borderColor:Colors.hairline}}>
   <TouchableOpacity accessibilityRole="button" testID={carteDepense?'f4-expense-card':undefined} accessibilityLabel={'Consulter '+title} onPress={()=>{setPlus(false);setOuvert(true);}} style={[{minHeight:64,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:8},carteDepense&&expenseList.card]}>{carteDepense?<ExpenseSurface/>:null}<View style={{flex:1,minWidth:0}}><Text style={s.itemTitle}>{title}</Text>{subtitle?<Text style={s.itemSub}>{subtitle}</Text>:null}{date?<Text style={s.itemSub}>{date}</Text>:null}</View><Text style={[s.itemAmount,{marginRight:0,flexShrink:1},carteDepense&&expenseList.amount]}>{formatMontant(amount)} ›</Text></TouchableOpacity>
   {programmeLie&&onProgramme?<LienFiche label="Détails de la Mini-F4" onPress={onProgramme}/>:null}
   {poste&&cible?<EspaceExplication mode="poste" cible={cible} onClose={()=>setPoste(false)} onPlanification={()=>{setPoste(false);onEdit();}} onOptionsPoste={()=>{setPoste(false);setPlus(true);setOuvert(true);}}/>:null}
   <FicheInfo visible={ouvert} titre={title} valeur={formatMontant(amount)} unite="" explication="Montant de référence déclaré." onClose={()=>setOuvert(false)} contenuAvant={subtitle||date?<Text style={{color:Colors.inkSoft,fontSize:14,lineHeight:21}}>{[subtitle,date,tag].filter(Boolean).join(' · ')}</Text>:undefined} contenuApres={<View style={{gap:12}}><Button label="Modifier ce poste" onPress={()=>{setOuvert(false);onEdit();}}/><LienFiche label="Plus d’actions sur ce poste" onPress={()=>setPlus(!plus)}/>{plus?<>{cible?<LienFiche label="Comprendre et ajuster ce poste" onPress={()=>{setOuvert(false);setPoste(true);}}/>:null}{onProgramme?<LienFiche label={programmeLie?'Ouvrir la Mini-F4 liée':'Suivre comme Mini-F4'} accessibilityLabel={'Suivre '+title+' comme programme'} onPress={()=>{setOuvert(false);onProgramme();}}/>:null}<LienFiche label="Supprimer ce poste" onPress={()=>{setOuvert(false);onDelete();}}/></>:null}</View>}/>
  </View>;
}

// ---- Helpers for date display ----
function formatDateDisplay(dateStr?: string): string | undefined {
  if (!dateStr) return undefined;
  try {
    return format(new Date(dateStr), 'd MMMM yyyy', { locale: fr });
  } catch {
    return dateStr;
  }
}

function getChargeSubtitle(c: Charge): string {
  let sub = `${c.periode}`;
  if (c.jourDuMois) sub += ` · le ${c.jourDuMois} du mois`;
  sub += ` · ${c.type}`;
  if (c.echelonne) sub += ' · échelonné';
  if (c.tranchesHebdo && c.tranchesHebdo.length > 0) sub += ` · ${c.tranchesHebdo.length} tranche(s)`;
  if (c.periodesException && c.periodesException.length > 0) sub += ` · ${c.periodesException.length} exception(s)`;
  if (c.periodesExclusion && c.periodesExclusion.length > 0) sub += ` · ${c.periodesExclusion.length} exclusion(s)`;
  return sub;
}

function getChargeDate(c: Charge): string | undefined {
  if (c.periode === 'Ponctuel' && c.dateSpecifique) return formatDateDisplay(c.dateSpecifique);
  if (c.dateDebut) return `Début : ${formatDateDisplay(c.dateDebut)}`;
  return undefined;
}

// ---- Main Component ----
export default function ConsultationScreen({
  onTerminer,
  parcours = false,
  initialTab = 'SORTIES', initialRubrique='TOUTES', ciblee=false,
}: {
  onTerminer: () => void;
  /** Mode parcours guidé : bandeau compact + deux phases (sorties puis entrées). */
  parcours?: boolean;
  initialTab?: MainTab; initialRubrique?:ActiveTab; ciblee?:boolean;
}) {
  const store = useAppStore();
  const navProgrammes=useProgrammesNavigation();
  const resultatPartiels=useResultatsFinanciers(),partiels=restesPaiements(resultatPartiels.plan.echeances);
  const sourceLiee=(type:string,id:string)=>!!programmePourSource(store.programmes,type,id);
  const ouvrirProgramme=(type:'charge'|'besoin'|'engagement',item:any)=>{
    let date=item.dateSpecifique?.slice(0,10)||item.datePrevue?.slice(0,10)||item.datePrevueRemb?.slice(0,10)||'';
    if(type==='charge'&&!date){for(let i=0;i<370;i++){const d=new Date();d.setDate(d.getDate()+i);if(chargeEstApplicableLeJour(item,d)){date=jourISO(d);break;}}}
    const lie=programmePourSource(store.programmes,type,item.id,date||undefined);
    if(lie)navProgrammes.ouvrir(lie.id);else navProgrammes.creer({titre:item.libelle,budget:item.montant,dateISO:date||undefined,source:{type,id:item.id,dateISO:date}});
  };
  const mini=!!store.contexteMini;
  const [mainTab, setMainTab] = useState<MainTab>(initialTab);
  const [activeTab, setActiveTab] = useState<ActiveTab>(parcours?'CHARGES':initialRubrique);
  const [activeSheet, setActiveSheet] = useState<null | 'charge' | 'engagement' | 'besoin' | 'entree' | 'epargne_in' | 'epargne_out' | 'investissement'>(null);
  const [editItem, setEditItem] = useState<any>(null);

  const openAdd = (type: typeof activeSheet) => { setEditItem(null); setActiveSheet(type); };
  const openEdit = (type: typeof activeSheet, item: any) => { setEditItem(item); setActiveSheet(type); };
  const closeSheet = () => { setActiveSheet(null); setEditItem(null); };

  // ── Saisie rapide (façon Rappels) : crée directement l'élément avec
  // des valeurs par défaut sensées. Les détails fins (fréquence,
  // tranches, échéances, exceptions…) se complètent ensuite via ✏️.
  const quickAddCharge = (libelle: string, montant: number) => {
    store.addCharge({
      libelle,
      montant,
      type: 'Fixe',
      periode: mini?'Ponctuel':'Mensuel',
      dateSpecifique:mini?jourISO():undefined,
      dateEffet: new Date().toISOString(),
    });
  };
  const quickAddEngagement = (libelle: string, montant: number) => {
    store.addEngagement({
      libelle,
      montant,
      echelonne: false,
    });
  };
  const quickAddBesoin = (libelle: string, montant: number) => {
    store.addBesoin({
      libelle,
      montant,
    });
  };

  // Total Calculations — déléguées au moteur unique (mois en cours)
  const periodeCourante = new Date();
  const debutMoisCourant = new Date(periodeCourante.getFullYear(), periodeCourante.getMonth(), 1);
  const finMoisCourant = new Date(periodeCourante.getFullYear(), periodeCourante.getMonth() + 1, 0);

  const baseDiagnostic = {
    soldeInitial: store.soldeActuel,
  };

  const diagnosticCharges = construireDiagnostic(
    { ...baseDiagnostic, charges: store.charges, entrees: [], engagements: [], besoins: [] , programmes: store.programmes },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticEngagements = construireDiagnostic(
    { ...baseDiagnostic, charges: [], entrees: [], engagements: store.engagements, besoins: [] },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticBesoins = construireDiagnostic(
    { ...baseDiagnostic, charges: [], entrees: [], engagements: [], besoins: store.besoins },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticEntrees = construireDiagnostic(
    { ...baseDiagnostic, charges: [], entrees: store.entrees, engagements: [], besoins: [] },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticInvestissements = construireDiagnostic(
    {
      ...baseDiagnostic,
      charges: [],
      entrees: [],
      engagements: [],
      besoins: [],
      investissements: store.investissements,
    },
    debutMoisCourant,
    finMoisCourant,
  );

  const totalEntrees = diagnosticEntrees.totalEntrees;
  const totalCharges = diagnosticCharges.totalSorties;
  const totalEngagements = diagnosticEngagements.totalSorties;
  const totalBesoins = diagnosticBesoins.totalSorties;
  const totalSorties = totalCharges + totalEngagements + totalBesoins;

  const totalInvestiPeriodique = diagnosticInvestissements.totalPlacements;

  const getSubTabTotal = () => {
    switch (activeTab) {
      case 'CHARGES': return { label: 'Total charges', amount: totalCharges };
      case 'ENGAGEMENT': return { label: 'Total engagements', amount: totalEngagements };
      case 'BESOINS': return { label: 'Total besoins', amount: totalBesoins };
      case 'EPARGNE': return { label: "Solde d'épargne", amount: store.epargne.solde };
      case 'INVESTISSEMENT': return { label: 'Sorties périodiques investies', amount: totalInvestiPeriodique };
      default: return { label: 'Total des sorties', amount: totalSorties };
    }
  };

  const currentDisplayAmount = mainTab === 'ENTREES' ? (totalEntrees + store.soldeActuel) : getSubTabTotal().amount;
  const currentDisplayLabel = mainTab === 'ENTREES' ? 'Total des entrées (avec solde)' : getSubTabTotal().label;

  // ✅ Totaux issus du moteur unique (tranches, exceptions, exclusions, échéances)
  const chargesMensuelles = diagnosticCharges.totalSorties;
  const ponctuelChargesCeMois = 0;

  const totalMoisGlobal = totalSorties;

  // Stats dynamiques selon l'onglet actif
  const getStatsMois = (): number => {
    switch (activeTab) {
      case 'CHARGES': return chargesMensuelles + ponctuelChargesCeMois;
      case 'ENGAGEMENT': return totalEngagements;
      case 'BESOINS': return totalBesoins;
      case 'EPARGNE': return store.epargne.solde;
      case 'INVESTISSEMENT': return totalInvestiPeriodique;
      default: return totalMoisGlobal;
    }
  };

  const getStatsLabel = (): string => {
    switch (activeTab) {
      case 'CHARGES': return 'Mois (Charges)';
      case 'ENGAGEMENT': return 'Mois (Engagements)';
      case 'BESOINS': return 'Mois (Besoins)';
      case 'EPARGNE': return 'Épargne actuelle';
      case 'INVESTISSEMENT': return 'Mois (Investissements)';
      default: return 'Mois (Total Sorties)';
    }
  };

  const statsMois = getStatsMois();

  // Le financement (épargne, placements) vit désormais dans les Réglages :
  // ce n'est pas une dépense de gestion quotidienne.
  const subTabs: ActiveTab[] = ['TOUTES', 'CHARGES', 'ENGAGEMENT', 'BESOINS'];
  const canContinue = store.entrees.length > 0 || store.soldeActuel > 0 || store.charges.length > 0;
  const ordi = useBreakpoint() === 'ordi';

  const getSheetTitle = () => {
    if (activeSheet === 'charge') return editItem ? 'Modifier la charge' : 'Ajouter une charge';
    if (activeSheet === 'engagement') return editItem ? "Modifier l'engagement" : 'Nouvel engagement';
    if (activeSheet === 'besoin') return editItem ? 'Modifier le besoin' : 'Nouveau besoin';
    if (activeSheet === 'entree') return editItem ? "Modifier l'entrée" : 'Nouvelle entrée';
    if (activeSheet === 'epargne_in') return 'Solde → Épargne';
    if (activeSheet === 'epargne_out') return 'Épargne → Solde';
    if (activeSheet === 'investissement') return editItem ? "Modifier l'investissement" : 'Nouvel investissement';
    return '';
  };

  const getFabAction = () => {
    if (mainTab === 'ENTREES') return () => openAdd('entree');
    if (activeTab === 'CHARGES') return () => openAdd('charge');
    if (activeTab === 'ENGAGEMENT') return () => openAdd('engagement');
    if (activeTab === 'BESOINS') return () => openAdd('besoin');
    if (activeTab === 'EPARGNE') return () => openAdd('epargne_in');
    if (activeTab === 'INVESTISSEMENT') return () => openAdd('investissement');
    return () => openAdd('charge');
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Bandeau discret en mode parcours : la place est laissée aux données */}
      {parcours||ciblee ? (
        <View style={s.bandeau}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.bandeauEtape}>{parcours?'PHASE '+(mainTab==='SORTIES'?'1':'2')+' / 2':'MES INFORMATIONS'}</Text>
            <Text style={[s.bandeauMontant,{fontSize:22,lineHeight:29}]}>{mainTab==='ENTREES'?'Mes entrées financières':ciblee?({TOUTES:'Mes sorties',CHARGES:'Mes dépenses habituelles',ENGAGEMENT:'Mes dettes et engagements',BESOINS:'Mes besoins et projets',EPARGNE:'Mon épargne',INVESTISSEMENT:'Mes investissements'}[activeTab]):'Mes dépenses à prévoir'}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button" onPress={() => (parcours&&mainTab === 'SORTIES' ? setMainTab('ENTREES') : onTerminer())}
            style={s.bandeauAction}
          >
            <Text style={s.bandeauActionTexte}>
              {!parcours?'Retour':mainTab === 'SORTIES' ? 'Entrées ›' : mini?'Lancer le diagnostic':'Terminer'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
      <View style={s.header}>
        <View style={s.headerTop}>
          <Text style={s.headerTitle}>
            {mainTab === 'ENTREES' ? 'Entrées financières' : 'Sorties financières'}
          </Text>
          <TouchableOpacity
            onPress={onTerminer}
            disabled={!canContinue}
            style={[s.terminerBtn, !canContinue && { opacity: 0.4 }]}
          >
            <Text style={s.terminerText}>Terminer</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.headerSub}>
          {mainTab === 'ENTREES'
            ? 'Suivez vos différents canaux de revenus et ressources financières'
            : 'Recensez vos charges, engagements, besoins, épargne et investissements'}
        </Text>

        <Text style={s.tabAmountLabel}>{currentDisplayLabel}</Text>
        <Text style={[s.totalAmount, mainTab === 'ENTREES' && { color: Colors.positive }]}>
          {currentDisplayAmount.toLocaleString('fr-FR')}
        </Text>
        <Text style={s.totalCurrency}>FCFA</Text>

        {/* Stats Section */}
        {mainTab === 'SORTIES' && (
          <View style={s.statsRow}>
            <View style={s.statItem}>
              <Text style={s.statVal}>{statsMois.toLocaleString('fr-FR')} FCFA</Text>
              <Text style={s.statLabel}>{getStatsLabel()}</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.statItem}>
              <Text style={s.statVal}>{(statsMois * 12).toLocaleString('fr-FR')} FCFA</Text>
              <Text style={s.statLabel}>Année</Text>
            </View>
          </View>
        )}

        {mainTab === 'ENTREES' && (
          <View style={s.statsRow}>
            <View style={s.statItem}>
              <Text style={s.statVal}>{store.soldeActuel.toLocaleString('fr-FR')} FCFA</Text>
              <Text style={s.statLabel}>Solde disponible</Text>
            </View>
          </View>
        )}
      </View>
      )}

      {/* Main Double Tabs System (Entrées / Sorties) — masqué en mode parcours */}
      {parcours||ciblee ? null : (
      <View style={s.mainTabBar}>
        <TouchableOpacity
          onPress={() => setMainTab('ENTREES')}
          style={[s.mainTabItem, mainTab === 'ENTREES' && s.mainTabItemActive]}
        >
          <Text style={[s.mainTabText, mainTab === 'ENTREES' && s.mainTabTextActive]}>📥 ENTRÉES</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMainTab('SORTIES')}
          style={[s.mainTabItem, mainTab === 'SORTIES' && s.mainTabItemActive]}
        >
          <Text style={[s.mainTabText, mainTab === 'SORTIES' && s.mainTabTextActive]}>📤 SORTIES</Text>
        </TouchableOpacity>
      </View>
      )}

      {/* Sub-Tabs System (Only visible inside SORTIES tab) */}
      {mainTab === 'SORTIES' && !ciblee && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabBar} contentContainerStyle={{ alignItems: 'center' }}>
          {subTabs.map(tab => (
            <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={s.tabItem}>
              <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
                {{TOUTES:'Tout',CHARGES:'Dépenses',ENGAGEMENT:'Engagements',BESOINS:'Besoins',EPARGNE:'Épargne',INVESTISSEMENT:'Placements'}[tab]}
              </Text>
              {activeTab === tab && <View style={s.tabIndicator} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Lists Rendering */}
      <View style={ordi ? s.zoneDeuxPanneaux : { flex: 1 }}>
      <ScrollView style={{ flex: 1, backgroundColor: Colors.card }} contentContainerStyle={{ paddingBottom: ordi ? 24 : 120 }}>

        {mainTab==='ENTREES'&&!mini&&<View style={{padding:16}}><EntreesReelles/></View>}
        {mainTab==='ENTREES'&&mini&&<View style={{padding:16,gap:4}}><Text style={s.groupLabel}>SOLDE DISPONIBLE DU PROJET</Text><Text style={s.itemAmount}>{formatMontant(store.soldeActuel)}</Text><Text style={s.itemSub}>Sommes réellement reçues. Les entrées attendues ci-dessous restent des prévisions.</Text><TouchableOpacity accessibilityRole="button" onPress={store.gererFondsMini} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:Colors.accent,fontSize:14}}>Disponibilité et autres fonds ›</Text></TouchableOpacity></View>}
        {/* RENDER ENTRIES TAB */}
        {mainTab === 'ENTREES' && (
          <View style={{ paddingHorizontal: Spacing.md, paddingTop: Spacing.sm }}>
            {store.entrees.length === 0 ? (
              <View style={s.emptyWrap}>
                <Text style={s.emptyIcon}>💰</Text>
                <Text style={s.emptyText}>Pas d'entrée d'argent enregistrée pour l'instant</Text>
              </View>
            ) : (
              store.entrees.map(e => (
                <ItemRow
                  key={e.id}
                  title={e.libelle}
                  subtitle={`${e.periode}${e.jourDuMois ? ` · le ${e.jourDuMois}` : ''}`}
                  date={e.dateSpecifique ? formatDateDisplay(e.dateSpecifique) : undefined}
                  amount={e.montant}
                  onEdit={() => e.origineProgramme?Alert.alert('Entrée reçue','Ce retour est tracé dans l’historique du projet. Son montant est déjà inclus dans le solde F4.'):openEdit('entree', e)}
                  onDelete={() => e.origineProgramme?Alert.alert('Entrée reçue','Le retour reste conservé pour la traçabilité.'):sourceLiee('engagement',e.id) ? Alert.alert('Programme lié','Cette source est conservée pour la traçabilité. Ajustez ou clôturez son programme.') : Alert.alert('Supprimer ?', e.libelle, [
                    { text: 'Annuler' },
                    { text: 'Supprimer', onPress: () => store.deleteEntree(e.id), style: 'destructive' },
                  ])}
                />
              ))
            )}
          </View>
        )}

        {/* RENDER OUTPUTS / SORTIES TABS */}
        {mainTab === 'SORTIES' && (
          <>
            {/* CHARGES Sub-section */}
            {(activeTab === 'TOUTES' || activeTab === 'CHARGES') && (
              <View style={{ paddingHorizontal: Spacing.md }}>
                {activeTab === 'TOUTES' && store.charges.length > 0 && <Text style={s.groupLabel}>CHARGES</Text>}

                {/* Saisie rapide façon "Rappels" : "Loyer 100000" + Entrée → ajouté instantanément */}
                {activeTab === 'CHARGES' && (
                  <QuickAddBar
                    placeholder="Ajoutez une charge (ex: Loyer 100000)"
                    onAdd={quickAddCharge}
                    accentColor={Colors.blue}
                  />
                )}

                {store.charges.length === 0 && activeTab !== 'TOUTES' ? (
                  <View style={s.emptyWrap}>
                    <Icone nom="finances" taille={30} couleur={Colors.gray300} />
                    <Text style={s.emptyText}>Pas de charge enregistrée pour l'instant</Text>
                  </View>
                ) : (
                  store.charges.map(c => {
                    // Pour une charge Variable avec tranches, le montant "brut" n'a plus de sens :
                    // on affiche le montant réellement calculé pour aujourd'hui.
                    const aDesTranches = c.type === 'Variable' && (c.tranchesHebdo?.length ?? 0) > 0;
                    const montantAffiche = aDesTranches
                      ? getMontantChargePourDate(c, new Date())
                      : c.montant;

                    return (
                      <ItemRow
                        key={c.id}
                        title={c.libelle}
                        subtitle={getChargeSubtitle(c) + (aDesTranches ? ' · montant du jour' : '')}
                        date={getChargeDate(c)}
                        amount={montantAffiche}
                        tag={c.categorie}
                        cible={{type:'charge',id:c.id}} onEdit={() => openEdit('charge', c)}
                        programmeLie={sourceLiee('charge',c.id)} onProgramme={parcours||mini?undefined:()=>ouvrirProgramme('charge',c)}
                        onDelete={() => sourceLiee('charge',c.id) ? Alert.alert('Programme lié','Cette source est conservée pour la traçabilité. Ajustez ou clôturez son programme.') : Alert.alert('Supprimer ?', c.libelle, [
                          { text: 'Annuler' },
                          { text: 'Supprimer', onPress: () => store.deleteCharge(c.id), style: 'destructive' },
                        ])}
                      />
                    );
                  })
                )}
              </View>
            )}

            {/* ENGAGEMENTS Sub-section */}
            {(activeTab === 'TOUTES' || activeTab === 'ENGAGEMENT') && (
              <View style={{ paddingHorizontal: Spacing.md }}>
                {activeTab === 'TOUTES' && store.engagements.length > 0 && <Text style={s.groupLabel}>ENGAGEMENTS</Text>}

                {activeTab === 'ENGAGEMENT' && (
                  <QuickAddBar
                    placeholder="Ajoutez un engagement (ex: Remb. Jean 50000)"
                    onAdd={quickAddEngagement}
                    accentColor={Colors.blue}
                  />
                )}

                {store.engagements.length === 0 && !partiels.length && activeTab !== 'TOUTES' ? (
                  <View style={s.emptyWrap}>
                    <Icone nom="plan" taille={30} couleur={Colors.gray300} />
                    <Text style={s.emptyText}>Pas d'engagement enregistré pour l'instant</Text>
                  </View>
                ) : (
                  store.engagements.map(e => (
                    <ItemRow
                      key={e.id}
                      title={e.libelle}
                      subtitle={`Engagement · Remboursement${e.echelonne ? ' · échelonné' : ''}`}
                      date={e.datePrevueRemb ? `Remb. le ${formatDateDisplay(e.datePrevueRemb)}` : undefined}
                      amount={e.montant}
                      cible={{type:'engagement',id:e.id}} onEdit={() => openEdit('engagement', e)}
                      programmeLie={sourceLiee('engagement',e.id)} onProgramme={parcours||mini?undefined:()=>ouvrirProgramme('engagement',e)}
                      onDelete={() => Alert.alert('Supprimer ?', e.libelle, [
                        { text: 'Annuler' },
                        { text: 'Supprimer', onPress: () => store.deleteEngagement(e.id), style: 'destructive' },
                      ])}
                    />
                  ))
                )}
              </View>
            )}

            {(activeTab==='ENGAGEMENT'||activeTab==='TOUTES')?<RestesEngagements echeances={resultatPartiels.plan.echeances}/>:null}
            {/* BESOINS Sub-section */}
            {(activeTab === 'TOUTES' || activeTab === 'BESOINS') && (
              <View style={{ paddingHorizontal: Spacing.md }}>
                {activeTab === 'TOUTES' && store.besoins.length > 0 && <Text style={s.groupLabel}>BESOINS</Text>}

                {activeTab === 'BESOINS' && (
                  <QuickAddBar
                    placeholder="Ajoutez un besoin (ex: Frigo 150000)"
                    onAdd={quickAddBesoin}
                    accentColor={Colors.blue}
                  />
                )}

                {store.besoins.length === 0 && activeTab !== 'TOUTES' ? (
                  <View style={s.emptyWrap}>
                    <Icone nom="depense" taille={30} couleur={Colors.gray300} />
                    <Text style={s.emptyText}>Pas de besoin enregistré pour l'instant</Text>
                  </View>
                ) : (
                  store.besoins.map(b => (
                    <ItemRow
                      key={b.id}
                      title={b.libelle}
                      subtitle="Besoin / Achat planifié"
                      date={b.datePrevue ? `Prévu le ${formatDateDisplay(b.datePrevue)}` : undefined}
                      amount={b.montant}
                      cible={{type:'besoin',id:b.id}} onEdit={() => openEdit('besoin', b)}
                      programmeLie={sourceLiee('besoin',b.id)} onProgramme={parcours||mini?undefined:()=>ouvrirProgramme('besoin',b)}
                      onDelete={() => sourceLiee('besoin',b.id) ? Alert.alert('Programme lié','Cette source est conservée pour la traçabilité. Ajustez ou clôturez son programme.') : Alert.alert('Supprimer ?', b.libelle, [
                        { text: 'Annuler' },
                        { text: 'Supprimer', onPress: () => store.deleteBesoin(b.id), style: 'destructive' },
                      ])}
                    />
                  ))
                )}
              </View>
            )}

            {/* ÉPARGNE Sub-section */}
            {activeTab === 'EPARGNE' && (
              <View style={{ paddingHorizontal: Spacing.md, paddingTop: Spacing.sm }}>
                <View style={epa.dashboard}>
                  <View style={epa.dashItem}>
                    <Text style={epa.dashVal}>{formatMontant(store.epargne.solde)}</Text>
                    <Text style={epa.dashLabel}>Solde épargne</Text>
                  </View>
                  <View style={epa.dashItem}>
                    <Text style={epa.dashVal}>
                      {totalEntrees > 0 ? `${((store.epargne.solde / totalEntrees) * 100).toFixed(1)}%` : '—'}
                    </Text>
                    <Text style={epa.dashLabel}>Taux d'épargne</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 8, marginBottom: Spacing.sm }}>
                  <Button label="↗ Vers l'épargne" onPress={() => openAdd('epargne_in')} variant="blue" style={{ flex: 1 }} />
                  <Button label="↙ Vers le solde" onPress={() => openAdd('epargne_out')} variant="outline" style={{ flex: 1 }} />
                </View>

                <Text style={s.groupLabel}>HISTORIQUE DES TRANSFERTS</Text>
                {store.epargne.transferts.length === 0 ? (
                  <View style={s.emptyWrap}>
                    <Text style={s.emptyIcon}>🏦</Text>
                    <Text style={s.emptyText}>Aucun transfert pour l'instant</Text>
                  </View>
                ) : (
                  [...store.epargne.transferts].reverse().map(t => (
                    <View key={t.id} style={s.itemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.itemTitle}>
                          {t.sens === 'vers_epargne' ? '↗ Vers épargne' : '↙ Vers disponible'}
                          {t.sens === 'vers_epargne' && t.type === 'investissement' ? ' (investissement)' : ''}
                        </Text>
                        <Text style={s.itemSub}>{formatDateDisplay(t.date)}{t.commentaire ? ` · ${t.commentaire}` : ''}</Text>
                      </View>
                      <Text style={[s.itemAmount, { color: t.sens === 'vers_epargne' ? Colors.positive : Colors.negative }]}>
                        {t.sens === 'vers_epargne' ? '+' : '-'}{formatMontant(t.montant)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* INVESTISSEMENT Sub-section */}
            {activeTab === 'INVESTISSEMENT' && (
              <View style={{ paddingHorizontal: Spacing.md, paddingTop: Spacing.sm }}>
                {store.investissements.length === 0 ? (
                  <View style={s.emptyWrap}>
                    <Text style={s.emptyIcon}>📈</Text>
                    <Text style={s.emptyText}>Pas d'investissement enregistré pour l'instant</Text>
                  </View>
                ) : (
                  store.investissements.map(inv => {
                    const totalSorties = inv.totalSorties ?? inv.montantPeriodique; // estimation simple
                    const plusValue = inv.retourMontant ? inv.retourMontant - totalSorties : undefined;
                    return (
                      <View key={inv.id} style={inva.card}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={s.itemTitle}>{inv.libelle}</Text>
                          <Badge label={inv.type === 'cotisation' ? 'Cotisation' : 'Épargne prog.'} />
                        </View>
                        <Text style={s.itemSub}>
                          {formatMontant(inv.montantPeriodique)} · {inv.frequence} · {inv.statut}
                        </Text>
                        {inv.type === 'cotisation' && inv.retourMontant && (
                          <Text style={[s.itemSub, { marginTop: 4 }]}>
                            Retour attendu : {formatMontant(inv.retourMontant)}
                            {inv.retourDate ? ` le ${formatDateDisplay(inv.retourDate)}` : ''}
                            {plusValue !== undefined ? `  ·  Plus-value est. : ${formatMontant(plusValue)}` : ''}
                          </Text>
                        )}
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                          {inv.type === 'cotisation' && inv.statut === 'actif' && inv.retourMontant && (
                            <TouchableOpacity
                              onPress={() => Alert.alert(
                                'Encaisser le retour',
                                `Confirmer la réception de ${formatMontant(inv.retourMontant!)} ?`,
                                [
                                  { text: 'Annuler' },
                                  { text: 'Vers le solde', onPress: () => store.encaisserRetourInvestissement(inv.id, false) },
                                  { text: "Vers l'épargne", onPress: () => store.encaisserRetourInvestissement(inv.id, true) },
                                ]
                              )}
                            >
                              <Text style={{ color: Colors.blue, fontWeight: '600', fontSize: 13 }}>✓ Encaisser le retour</Text>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity onPress={() => openEdit('investissement', inv)}>
                            <Text style={{ fontSize: 13, color: Colors.gray500 }}>✏️ Modifier</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => Alert.alert('Supprimer ?', inv.libelle, [
                            { text: 'Annuler' },
                            { text: 'Supprimer', onPress: () => store.deleteInvestissement(inv.id), style: 'destructive' },
                          ])}>
                            <Text style={{ fontSize: 13, color: Colors.negative }}>🗑️ Supprimer</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {activeTab === 'TOUTES' && store.charges.length === 0 && store.engagements.length === 0 && store.besoins.length === 0 && (
              <View style={s.emptyWrap}>
                <Icone nom="finances" taille={30} couleur={Colors.gray300} />
                <Text style={s.emptyText}>Pas de sortie financière enregistrée.</Text>
                <Text style={[s.emptyText, { fontSize: Typography.sm, marginTop: 4 }]}>Utilisez le + pour ajouter</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Panneau de droite (ordinateur) : résumé + saisie rapide */}
      {ordi ? (
        <View style={s.panneauDroit}>
          <View style={s.resumeCarte}>
            <Text style={s.resumeTitre}>RÉSUMÉ</Text>
            <View style={s.resumeLigne}>
              <Text style={s.resumeLabel}>Sorties du mois</Text>
              <Text style={[s.resumeValeur, { color: Colors.negative }]}>
                {Math.round(totalSorties).toLocaleString('fr-FR')}
              </Text>
            </View>
            <View style={s.resumeLigne}>
              <Text style={s.resumeLabel}>Entrées du mois</Text>
              <Text style={[s.resumeValeur, { color: Colors.positive }]}>
                {Math.round(totalEntrees).toLocaleString('fr-FR')}
              </Text>
            </View>
            <View style={s.resumeLigne}>
              <Text style={s.resumeLabel}>Solde disponible</Text>
              <Text style={s.resumeValeur}>
                {Math.round(store.soldeActuel).toLocaleString('fr-FR')}
              </Text>
            </View>
          </View>

          <ComposerRapide mode={mainTab === 'ENTREES' ? 'entree' : 'sortie'} />
        </View>
      ) : null}
      </View>

      {/* Saisie rapide ancrée en bas (téléphone / tablette) */}
      {!ordi && (mainTab === 'ENTREES' || activeTab === 'TOUTES') ? (
        <ComposerRapide mode={mainTab === 'ENTREES' ? 'entree' : 'sortie'} />
      ) : null}

      {/* Bouton d'ajout — masqué quand la saisie rapide est visible (elle le remplace) */}
      {mainTab === 'ENTREES' || activeTab === 'TOUTES' ? null : (
        <View style={s.fabWrap}>
          <FAB onPress={getFabAction()} />
        </View>
      )}

      {/* Bottom Sheet Modal Management — plein écran pour un confort de saisie maximal */}
      <BottomSheet
        visible={activeSheet !== null}
        onClose={closeSheet}
        title={getSheetTitle()}
        fullScreen
      >
        {activeSheet === 'charge' && (
          <ChargeForm initial={editItem} onSave={editItem ? (c) => store.updateCharge(editItem.id, c) : store.addCharge} onClose={closeSheet} />
        )}
        {activeSheet === 'engagement' && (
          <EngagementForm initial={editItem} onSave={editItem ? (e) => store.updateEngagement(editItem.id, e) : store.addEngagement} onClose={closeSheet} />
        )}
        {activeSheet === 'besoin' && (
          <BesoinForm initial={editItem} onSave={editItem ? (b) => store.updateBesoin(editItem.id, b) : store.addBesoin} onClose={closeSheet} />
        )}
        {activeSheet === 'entree' && (
          <EntreeForm initial={editItem} onSave={editItem ? (e) => store.updateEntree(editItem.id, e) : store.addEntree} onClose={closeSheet} />
        )}
        {activeSheet === 'epargne_in' && (
          <EpargneTransfertForm
            sens="vers_epargne"
            soldeDisponible={store.soldeActuel}
            soldeEpargne={store.epargne.solde}
            onSave={(montant, type, commentaire) => store.transfererVersEpargne(montant, type, commentaire)}
            onClose={closeSheet}
          />
        )}
        {activeSheet === 'epargne_out' && (
          <EpargneTransfertForm
            sens="vers_solde"
            soldeDisponible={store.soldeActuel}
            soldeEpargne={store.epargne.solde}
            onSave={(montant, _type, commentaire) => store.transfererVersDisponible(montant, commentaire)}
            onClose={closeSheet}
          />
        )}
        {activeSheet === 'investissement' && (
          <InvestissementForm
            initial={editItem}
            onSave={editItem ? (i) => store.updateInvestissement(editItem.id, i) : store.addInvestissement}
            onClose={closeSheet}
          />
        )}
      </BottomSheet>
    </View>
  );
}

// ---- Styles Configurations ----
const s = StyleSheet.create({
  header: {
    backgroundColor: Colors.darkSoft,
    paddingHorizontal: Spacing.md,
    paddingTop: 40,
    paddingBottom: 20,
  },
  zoneDeuxPanneaux: { flex: 1, flexDirection: 'row' },
  panneauDroit: {
    width: 360,
    borderLeftWidth: 1,
    borderLeftColor: Colors.hairline,
    backgroundColor: Colors.canvas,
    justifyContent: 'flex-start',
    paddingTop: Spacing.md,
  },
  resumeCarte: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 8,
  },
  resumeTitre: { fontSize: 12, letterSpacing: 1.2, fontWeight: '600', color: Colors.inkMuted },
  resumeLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resumeLabel: { fontSize: Typography.xs, color: Colors.inkSoft },
  resumeValeur: { fontSize: Typography.sm, fontWeight: '600', color: Colors.ink },

  bandeau: {    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  bandeauEtape: { fontSize: 12, letterSpacing: 1.2, fontWeight: '600', color: Colors.inkMuted },
  bandeauMontant: { fontSize: Typography.lg, fontWeight: '600', color: Colors.ink, marginTop: 1 },
  bandeauAction: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentSoft,
  },
  bandeauActionTexte: { fontSize: Typography.sm, fontWeight: '600', color: Colors.accent },
  headerTop: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4,
  },
  headerTitle: {
    fontSize: Typography['2xl'], fontWeight: '600', color: Colors.white, letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: Typography.sm, color: 'rgba(255,255,255,0.6)', marginTop: 4, lineHeight: 18,
  },
  terminerBtn: {
    backgroundColor: Colors.darkSoft, paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.full,
  },
  terminerText: { color: Colors.white, fontWeight: '600', fontSize: Typography.sm },
  tabAmountLabel: {
    fontSize: Typography.xs, color: 'rgba(255,255,255,0.5)', textAlign: 'center', letterSpacing: 1.5, fontWeight: '600', marginTop: 12,
  },
  totalAmount: {
    fontSize: 40, fontWeight: '600', color: Colors.white, textAlign: 'center', letterSpacing: -1, lineHeight: 46, marginTop: 2,
  },
  totalCurrency: {
    fontSize: Typography.base, color: 'rgba(255,255,255,0.6)', textAlign: 'center', marginBottom: 12, fontWeight: '600',
  },
  statsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: Spacing.xl },
  statItem: { alignItems: 'center' },
  statVal: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.55)', fontWeight: '600' },
  statLabel: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.15)' },
  mainTabBar: {
    flexDirection: 'row', backgroundColor: Colors.gray100, borderBottomWidth: 1, borderBottomColor: Colors.gray300,
  },
  mainTabItem: {
    flex: 1, alignItems: 'center', paddingVertical: 14, backgroundColor: Colors.card,
  },
  mainTabItemActive: {
    backgroundColor: Colors.card, borderBottomWidth: 3, borderBottomColor: Colors.blue,
  },
  mainTabText: {
    fontSize: 13, fontWeight: '600', color: Colors.gray500, letterSpacing: 0.5,
  },
  mainTabTextActive: {
    color: Colors.blue,
  },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.gray200,
    flexGrow: 0, height: 44,
  },
  tabItem: { alignItems: 'center', justifyContent: 'center', height: 44, paddingHorizontal: 14, position: 'relative' },
  tabText: { fontSize: 12, fontWeight: '600', color: Colors.gray400, letterSpacing: 0.3 },
  tabTextActive: { color: Colors.blue, fontWeight: '600' },
  tabIndicator: {
    position: 'absolute', bottom: 0, left: '20%', right: '20%', height: 2, backgroundColor: Colors.darkSoft,
  },
  groupLabel: {
    fontSize: 12, fontWeight: '600', color: Colors.gray400, marginTop: 16, marginBottom: 4, letterSpacing: 1,
  },
  itemRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  itemTitle: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  itemSub: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
  itemAmount: { fontSize: Typography.base, fontWeight: '600', color: Colors.black, marginRight: 12 },
  itemActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 4, backgroundColor: Colors.gray100, borderRadius: Radius.sm },
  emptyWrap: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 32, marginBottom: 8 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray400, textAlign: 'center' },
  dateBadge: {
    alignSelf: 'flex-start', backgroundColor: Colors.gray100, paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.sm, marginTop: 4,
  },
  dateBadgeText: { fontSize: 12, color: Colors.gray500, fontWeight: '500' },
  fabWrap: { position: 'absolute', bottom: 24, right: 24, zIndex: 99 },
});

const dpf = StyleSheet.create({
  label: { fontSize: Typography.sm, color: Colors.gray500, marginBottom: 4, fontWeight: '500' },
  btn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.gray100, padding: 12, borderRadius: Radius.md,
  },
  btnText: { fontSize: Typography.base, color: Colors.black },
  icon: { fontSize: 16 },
  iosConfirm: { alignItems: 'flex-end', paddingVertical: 8 },
});

const wpv = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  day: { alignItems: 'center', padding: 6, borderRadius: Radius.sm, backgroundColor: Colors.gray100, flex: 1, marginHorizontal: 2 },
  dayActive: { backgroundColor: Colors.card },
  dayLabel: { fontSize: 12, color: Colors.gray400 },
  dayLabelActive: { color: Colors.blue, fontWeight: '600' },
  dayNum: { fontSize: Typography.sm, color: Colors.gray500, marginTop: 2 },
  dayNumActive: { color: Colors.blue, fontWeight: '600' },
});

const fh = StyleSheet.create({
  container: { alignItems: 'center', marginBottom: Spacing.md },
  emoji: { fontSize: 36, marginBottom: 4 },
  title: { fontSize: Typography.lg, fontWeight: '600', color: Colors.black },
  subtitle: { fontSize: Typography.xs, color: Colors.gray400, textAlign: 'center', marginTop: 2 },
});

const sf = StyleSheet.create({
  fieldLabel: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black, marginBottom: 6, marginTop: Spacing.sm },
  input: { backgroundColor: Colors.gray100, padding: 12, borderRadius: Radius.md, fontSize: Typography.base, color: Colors.black },
  bigMontant: { fontSize: Typography.xl, fontWeight: '600' },
  catBtn: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: Colors.gray100, padding: 12, borderRadius: Radius.md },
  catBtnText: { fontSize: Typography.base },
  catList: { backgroundColor: Colors.gray50, borderRadius: Radius.md, marginTop: 4, padding: 4, borderWidth: 1, borderColor: Colors.gray200 },
  catItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  catItemText: { fontSize: Typography.sm, color: Colors.black },
});

const ech = StyleSheet.create({
  wrap: { marginTop: Spacing.sm, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.gray100, gap: 10 },
  rowDate: { flex: 1, fontSize: Typography.sm, color: Colors.black },
  rowMontant: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  addRow: { marginTop: Spacing.sm },
  resume: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 6, fontWeight: '600' },
});

const pex = StyleSheet.create({
  card: { backgroundColor: Colors.gray50, borderRadius: Radius.md, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: Colors.gray200 },
  cardTitle: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  cardLine: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 2 },
});

const advance = StyleSheet.create({
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.card, padding: 12, borderRadius: Radius.md },
  toggleText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.blue },
  toggleIcon: { color: Colors.blue, fontWeight: '600' },
});

const imp = StyleSheet.create({
  box: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: 10, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.cautionSoft },
  title: { fontSize: 12, fontWeight: '600', color: Colors.caution, marginBottom: 2 },
  line: { fontSize: Typography.xs, color: Colors.caution },
  diff: { fontSize: Typography.xs, fontWeight: '600', marginTop: 2 },
});

const epa = StyleSheet.create({
  dashboard: { flexDirection: 'row', backgroundColor: Colors.gray50, borderRadius: Radius.md, padding: 14, marginBottom: Spacing.sm, justifyContent: 'space-around' },
  dashItem: { alignItems: 'center' },
  dashVal: { fontSize: Typography.lg, fontWeight: '600', color: Colors.black },
  dashLabel: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
});

const inva = StyleSheet.create({
  card: { backgroundColor: Colors.gray50, borderRadius: Radius.md, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: Colors.gray200 },
});

// ---- Styles QuickAddBar (façon "Rappels") ----
const qa = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.gray50, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.gray200,
    paddingHorizontal: 12, paddingVertical: 4,
    marginTop: Spacing.sm, marginBottom: Spacing.sm,
  },
  bullet: {
    width: 18, height: 18, borderRadius: 9,
    borderWidth: 2, backgroundColor: 'transparent',
  },
  input: {
    flex: 1, fontSize: Typography.base, color: Colors.black,
    paddingVertical: 10,
  },
  addBtn: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center',
  },
  addBtnText: { color: Colors.white, fontSize: 16, fontWeight: '600', lineHeight: 18 },
});

// ---- Wizard styles ----
const wiz = StyleSheet.create({
  headerWrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    backgroundColor: Colors.card,
  },
  dotsRow: { flexDirection: 'row', alignItems: 'flex-start' },
  dotCol: { alignItems: 'center', width: 56 },
  dot: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: Colors.gray100,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: Colors.gray200,
  },
  dotActive: {
    backgroundColor: Colors.darkSoft, borderColor: Colors.blue,
  },
  dotDone: {
    backgroundColor: Colors.accentSoft, borderColor: Colors.blue,
  },
  dotText: { fontSize: 12, fontWeight: '600', color: Colors.gray400 },
  dotTextActive: { color: Colors.blue },
  dotLabel: {
    fontSize: 12, color: Colors.gray400, marginTop: 4, textAlign: 'center', fontWeight: '600',
  },
  dotLabelActive: { color: Colors.blue },
  connector: {
    flex: 1, height: 1.5, backgroundColor: Colors.gray200, marginTop: 13, marginHorizontal: -4,
  },
  connectorDone: { backgroundColor: Colors.darkSoft },

  // ---- Navigation bas de formulaire (Retour / Suivant) ----
  navRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    alignItems: 'stretch',
  },

  backBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.gray500,
  },

  // ---- Bouton "Suivant" — version stylisée ----
  nextBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: Colors.hairline,
    overflow: 'hidden',
    shadowColor: Colors.accentSoft,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 9,
  },
  nextBtnInnerGlow: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: '55%',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  nextBtnDisabled: {
    backgroundColor: Colors.gray200,
    borderColor: Colors.gray200,
    shadowOpacity: 0,
    elevation: 0,
  },
  nextBtnText: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.white,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  nextBtnTextDisabled: {
    color: Colors.gray400,
  },
  nextBtnIcon: {
    fontSize: Typography.lg,
    fontWeight: '600',
    color: Colors.white,
  },

  recapHeaderWrap: { alignItems: 'center', marginBottom: Spacing.md },
  recapHeaderEmoji: { fontSize: 36, marginBottom: 4 },
  recapHeaderMontant: { fontSize: 32, fontWeight: '600', color: Colors.black, letterSpacing: -0.5 },
  recapHeaderSub: { fontSize: Typography.sm, color: Colors.gray400, marginTop: 2, textAlign: 'center' },
  recapBanner: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.positiveSoft,
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6, marginTop: 10,
  },
  recapBannerText: { fontSize: 12, fontWeight: '600', color: Colors.positive },

  recapSection: { marginBottom: Spacing.sm },
  recapSectionTitle: {
    fontSize: 12, fontWeight: '600', color: Colors.gray400, letterSpacing: 1, marginBottom: 6, marginLeft: 2,
  },
  recapCard: {
    backgroundColor: Colors.gray50, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.gray200,
    paddingHorizontal: 12,
  },
  recapRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  recapLabel: { fontSize: Typography.sm, color: Colors.gray500, flexShrink: 1, marginRight: 8 },
  recapValue: { fontSize: Typography.sm, color: Colors.black, fontWeight: '600', textAlign: 'right' },
  recapValueHighlight: { fontSize: Typography.base, fontWeight: '600', color: Colors.blue },
  recapSub: { fontSize: 12, color: Colors.gray400, marginTop: 1 },
});