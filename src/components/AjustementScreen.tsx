import Modal from '../jyo/FinancialModal';
import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Alert, Pressable, TextInput } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useConsommationStore as useAppStore} from '../store/useConsommationStore';
import type {Charge, EntreeFinanciere} from '../store/useAppStore';
import { Button, Card, ISFIndicator, SelectPill, Input, Divider, BottomSheet } from '../shared/UI';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import {
  genererProjection, calculerISF, getDatesForPeriode,
  formatMontant, montantChargePeriode, montantEntreePeriode,
  detecterPeriodesDifficiles, JourProjection,
} from '../utils/finance';
import { format, parseISO, addDays, addWeeks, addMonths, addYears } from 'date-fns';
import { fr } from 'date-fns/locale';

const HEADER_COLOR = '#1A1A2E';

// ─── Indicateur train de vie ─────────────────────────────────
function TrainDeVieIndicator({ charges, entrees }: {
  charges: Charge[]; entrees: EntreeFinanciere[];
}) {
  const chargesReg = charges.filter(c => ['Mensuel', 'Lun-Ven', 'Sam-Dim', 'Tous les jours', 'Variable'].includes(c.periode));
  const entreesReg = entrees.filter(e => e.periode === 'Mensuel');
  const totalChargesReg = chargesReg.reduce((a, c) => a + c.montant, 0);
  const totalEntreesReg = entreesReg.reduce((a, e) => a + e.montant, 0);
  const ratio = totalEntreesReg > 0 ? (totalChargesReg / totalEntreesReg) * 100 : 0;
  const color = ratio <= 50 ? Colors.success : ratio <= 80 ? Colors.warning : Colors.danger;
  const label = ratio <= 50 ? '✅ Bon train de vie' : ratio <= 80 ? '⚠️ Train de vie élevé' : '❌ Surchargé';

  return (
    <Card style={{ borderWidth: 1.5, borderColor: color, marginBottom: Spacing.sm }}>
      <Text style={{ fontSize: Typography.sm, fontWeight: '600', color, marginBottom: Spacing.sm }}>
        🚆 Train de vie vs Revenu
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={{ fontSize: Typography.xs, color: Colors.gray500, fontWeight: '600' }}>CHARGES RÉG.</Text>
          <Text style={{ fontSize: Typography.base, fontWeight: '600', color: Colors.danger }}>{formatMontant(totalChargesReg)}</Text>
        </View>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={{ fontSize: Typography.xs, color: Colors.gray500, fontWeight: '600' }}>REVENUS RÉG.</Text>
          <Text style={{ fontSize: Typography.base, fontWeight: '600', color: Colors.success }}>{formatMontant(totalEntreesReg)}</Text>
        </View>
      </View>
      <View style={{ backgroundColor: Colors.gray100, borderRadius: Radius.full, height: 8, overflow: 'hidden' }}>
        <View style={{ width: `${Math.min(ratio, 100)}%`, height: '100%', backgroundColor: color, borderRadius: Radius.full }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Text style={{ fontSize: Typography.sm, fontWeight: '600', color }}>{ratio.toFixed(1)}%</Text>
        <Text style={{ fontSize: Typography.sm, fontWeight: '600', color }}>{label}</Text>
      </View>
      <Text style={{ fontSize: Typography.xs, color: Colors.gray400, marginTop: 4 }}>
        Formule : Charges régulières / Revenus réguliers
      </Text>
    </Card>
  );
}

// ─── PVR Card dans Ajustement ────────────────────────────────
function PVRCardAjust({ debut, fin }: { debut: Date; fin: Date }) {
  const store = useAppStore();
  const validationsInRange = store.validations.filter(v =>
    v.date >= format(debut, 'yyyy-MM-dd') && v.date <= format(fin, 'yyyy-MM-dd')
  );
  if (validationsInRange.length === 0) return (
    <Card style={{ backgroundColor: Colors.gray100 }}>
      <Text style={{ fontSize: Typography.sm, color: Colors.gray500, textAlign: 'center' }}>
        📊 PV/R disponible après enregistrement de suivis sur cette période.
      </Text>
    </Card>
  );
  const prevu = store.charges.reduce((a, c) => a + montantChargePeriode(c, debut, fin), 0) +
    store.engagements.reduce((a, e) => a + e.montant, 0) +
    store.besoins.reduce((a, b) => a + b.montant, 0);
  const reel = validationsInRange.reduce((a, v) => a + v.montantReel, 0);
  const ratio = prevu > 0 ? reel / prevu : 0;
  const econo = prevu - reel;
  return (
    <Card style={{ borderColor: Colors.blue, borderWidth: 1.5, marginBottom: Spacing.sm }}>
      <Text style={{ fontSize: Typography.base, fontWeight: '600', color: Colors.blue, marginBottom: Spacing.sm }}>📊 PV/R — Prévision vs Réel</Text>
      <View style={pvrs.row}>
        <Text style={pvrs.label}>Prévu</Text>
        <Text style={pvrs.val}>{formatMontant(prevu)}</Text>
      </View>
      <View style={pvrs.row}>
        <Text style={pvrs.label}>Réel dépensé</Text>
        <Text style={[pvrs.val, { color: reel > prevu ? Colors.danger : Colors.success }]}>{formatMontant(reel)}</Text>
      </View>
      <View style={[pvrs.row, { borderTopWidth: 2, borderTopColor: Colors.blue, marginTop: 6, paddingTop: 8, borderBottomWidth: 0 }]}>
        <Text style={{ fontSize: Typography.base, fontWeight: '600', color: Colors.black, flex: 1 }}>Ratio PV/R</Text>
        <Text style={{ fontSize: Typography.lg, fontWeight: '600', color: ratio <= 1 ? Colors.success : Colors.danger }}>
          {(ratio * 100).toFixed(1)}%
        </Text>
      </View>
      <Text style={{ fontSize: Typography.sm, fontWeight: '600', color: ratio <= 1 ? Colors.success : Colors.danger, marginTop: 6 }}>
        {ratio <= 1 ? `✅ Économies : ${formatMontant(econo)}` : `⚠️ Dépassement : ${formatMontant(-econo)}`}
      </Text>
    </Card>
  );
}

// ─── Fiche éditable (Jour / Semaine / Mois / Année) ──────────
interface FicheEditable {
  date: Date;
  label: string;
  entrees: number;
  sorties: number;
  solde: number;
  details: { libelle: string; montant: number; type: 'entree' | 'charge' | 'engagement'; id?: string }[];
}

function buildFiche(
  projection: JourProjection[],
  mode: 'jour' | 'semaine' | 'mois' | 'annee',
  startDate: Date
): FicheEditable {
  let jours: JourProjection[];
  let label: string;

  if (mode === 'jour') {
    jours = projection.filter(j => format(j.date, 'yyyy-MM-dd') === format(startDate, 'yyyy-MM-dd'));
    label = format(startDate, 'EEEE d MMMM yyyy', { locale: fr });
  } else if (mode === 'semaine') {
    const fin = addDays(startDate, 6);
    jours = projection.filter(j => j.date >= startDate && j.date <= fin);
    label = `Sem. du ${format(startDate, 'd MMM', { locale: fr })} au ${format(fin, 'd MMM yyyy', { locale: fr })}`;
  } else if (mode === 'mois') {
    jours = projection.filter(j => format(j.date, 'yyyy-MM') === format(startDate, 'yyyy-MM'));
    label = format(startDate, 'MMMM yyyy', { locale: fr });
  } else {
    jours = projection.filter(j => format(j.date, 'yyyy') === format(startDate, 'yyyy'));
    label = `Année ${format(startDate, 'yyyy')}`;
  }

  const totalEntrees = jours.reduce((a, j) => a + j.entrees, 0);
  const totalSorties = jours.reduce((a, j) => a + j.sorties, 0);
  const dernierJour = jours[jours.length - 1];

  // Agréger les détails par libellé (on conserve l'id source pour l'édition)
  const agg: Record<string, { libelle: string; montant: number; type: 'entree' | 'charge' | 'engagement'; id?: string }> = {};
  jours.forEach(j => {
    j.details.forEach(d => {
      const key = `${d.libelle}__${d.type}`;
      if (!agg[key]) agg[key] = { libelle: d.libelle, montant: 0, type: d.type, id: (d as any).id };
      agg[key].montant += d.montant;
    });
  });

  return {
    date: startDate,
    label,
    entrees: totalEntrees,
    sorties: totalSorties,
    solde: dernierJour?.solde ?? 0,
    details: Object.values(agg).sort((a, b) => b.montant - a.montant),
  };
}

function FicheEditableCard({
  fiche,
  mode,
  onNavigate,
  onEditCharge,
  onEditEntree,
}: {
  fiche: FicheEditable;
  mode: 'jour' | 'semaine' | 'mois' | 'annee';
  onNavigate: (dir: 'prev' | 'next') => void;
  onEditCharge: (id: string) => void;
  onEditEntree: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <Card>
      {/* Navigation */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm }}>
        <TouchableOpacity onPress={() => onNavigate('prev')} style={fe.navBtn}>
          <Text style={fe.navBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={fe.ficheTitle}>{fiche.label}</Text>
        <TouchableOpacity onPress={() => onNavigate('next')} style={fe.navBtn}>
          <Text style={fe.navBtnText}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Résumé */}
      <View style={fe.summaryRow}>
        <View style={fe.summaryItem}>
          <Text style={fe.summaryLabel}>Entrées</Text>
          <Text style={[fe.summaryVal, { color: Colors.success }]}>+{formatMontant(fiche.entrees)}</Text>
        </View>
        <View style={fe.summaryItem}>
          <Text style={fe.summaryLabel}>Sorties</Text>
          <Text style={[fe.summaryVal, { color: Colors.danger }]}>-{formatMontant(fiche.sorties)}</Text>
        </View>
        <View style={fe.summaryItem}>
          <Text style={fe.summaryLabel}>Solde final</Text>
          <Text style={[fe.summaryVal, { color: fiche.solde < 0 ? Colors.danger : Colors.success, fontSize: Typography.sm }]}>
            {formatMontant(fiche.solde)}
          </Text>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: Colors.gray200, marginVertical: Spacing.sm }} />

      {/* Détails éditables */}
      <Text style={{ fontSize: Typography.xs, color: Colors.gray400, fontStyle: 'italic', marginBottom: 8 }}>
        Touchez le ✏️ pour modifier une ligne · {mode}
      </Text>

      {fiche.details.length === 0 ? (
        <Text style={{ color: Colors.gray400, fontSize: Typography.sm, textAlign: 'center', paddingVertical: 16 }}>
          Aucun mouvement sur cette période
        </Text>
      ) : (
        fiche.details.map((d, i) => {
          const key = `${d.libelle}__${d.type}`;
          const refId = d.id ?? d.libelle; // fallback par libellé si l'id source n'est pas remonté par la projection

          return (
            <TouchableOpacity
              key={i}
              onPress={() => setExpanded(expanded === key ? null : key)}
              activeOpacity={0.7}
              style={[fe.detailRow, expanded === key && { backgroundColor: Colors.card }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={fe.detailLibelle}>
                  {d.type === 'entree' ? '↑ ' : '↓ '}{d.libelle}
                </Text>
              </View>
              <Text style={[fe.detailMontant, { color: d.type === 'entree' ? Colors.success : Colors.danger }]}>
                {d.type === 'entree' ? '+' : '-'}{formatMontant(d.montant)}
              </Text>

              {/* Crayon : ouvre le formulaire d'édition flexible (même logique que Suivi) */}
              <TouchableOpacity
                onPress={() => {
                  if (d.type === 'entree') onEditEntree(refId);
                  else onEditCharge(refId);
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={fe.editBtn}
              >
                <Text style={fe.editHint}>✏️</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })
      )}

      {/* Solde */}
      <View style={[fe.soldeRow, { borderTopColor: Colors.black }]}>
        <Text style={fe.soldeLabel}>Solde final</Text>
        <Text style={[fe.soldeVal, { color: fiche.solde < 0 ? Colors.danger : Colors.success }]}>
          {formatMontant(fiche.solde)}
        </Text>
      </View>
    </Card>
  );
}

// ─── DatePickerField ────────────────────────────────────────
function DatePickerField({ label, value, onChange }: {
  label?: string; value: string; onChange: (date: string) => void;
}) {
  const [show, setShow] = useState(false);
  const date = value ? new Date(value) : new Date();
  const onPickerChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (selected) onChange(format(selected, 'yyyy-MM-dd'));
  };
  return (
    <View style={{ marginBottom: Spacing.sm }}>
      {label && <Text style={{ fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700, marginBottom: 6 }}>{label}</Text>}
      <TouchableOpacity
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.gray200, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 12, backgroundColor: Colors.card }}
        onPress={() => setShow(true)}>
        <Text style={{ fontSize: Typography.base, color: value ? Colors.black : Colors.gray400, flex: 1 }}>
          {value ? format(new Date(value), 'EEEE d MMMM yyyy', { locale: fr }) : 'Choisir une date'}
        </Text>
        <Text style={{ fontSize: 18 }}>📅</Text>
      </TouchableOpacity>
      {show && <DateTimePicker value={date} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={onPickerChange} locale="fr-FR" />}
      {show && Platform.OS === 'ios' && (
        <TouchableOpacity style={{ alignItems: 'center', paddingVertical: 10 }} onPress={() => setShow(false)}>
          <Text style={{ color: Colors.blue, fontWeight: '600' }}>Confirmer</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function EditChargeSheet({ item, onSave, onClose }: {
  item: Charge; onSave: (c: Partial<Charge>) => void; onClose: () => void;
}) {
  const [libelle, setLibelle] = useState(item.libelle);
  const [montant, setMontant] = useState(item.montant.toString());
  const [periode, setPeriode] = useState(item.periode);
  const [jourDuMois, setJourDuMois] = useState(item.jourDuMois?.toString() || '');
  const [dateSpecifique, setDateSpecifique] = useState(item.dateSpecifique || '');
  const save = () => {
    if (!montant) return;
    onSave({ libelle: libelle.trim(), montant: parseFloat(montant), periode,
      jourDuMois: periode === 'Mensuel' ? parseInt(jourDuMois) : undefined,
      dateSpecifique: periode === 'Ponctuel' ? dateSpecifique : undefined });
    onClose();
  };
  return (
    <View style={{ padding: Spacing.sm }}>
      <Input label="Libellé" value={libelle} onChangeText={setLibelle} />
      <Input label="Montant (FCFA)" value={montant} onChangeText={setMontant} keyboardType="numeric" />
      <Text style={{ fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700, marginBottom: 6 }}>Période</Text>
      <SelectPill options={['Lun-Ven', 'Sam-Dim', 'Tous les jours', 'Mensuel', 'Ponctuel']} value={periode} onChange={setPeriode} />
      {periode === 'Mensuel' && <Input label="Jour du mois" value={jourDuMois} onChangeText={setJourDuMois} keyboardType="numeric" />}
      {periode === 'Ponctuel' && <DatePickerField label="Date" value={dateSpecifique} onChange={setDateSpecifique} />}
      <Button label="Enregistrer" onPress={save} variant="blue" style={{ marginTop: Spacing.md }} />
    </View>
  );
}

function EditEntreeSheet({ item, onSave, onClose }: {
  item: EntreeFinanciere; onSave: (e: Partial<EntreeFinanciere>) => void; onClose: () => void;
}) {
  const [libelle, setLibelle] = useState(item.libelle);
  const [montant, setMontant] = useState(item.montant.toString());
  const [periode, setPeriode] = useState(item.periode);
  const [jourDuMois, setJourDuMois] = useState(item.jourDuMois?.toString() || '');
  const [dateSpecifique, setDateSpecifique] = useState(item.dateSpecifique || '');
  const save = () => {
    onSave({ libelle: libelle.trim(), montant: parseFloat(montant), periode,
      jourDuMois: periode === 'Mensuel' ? parseInt(jourDuMois) : undefined,
      dateSpecifique: periode === 'Ponctuel' ? dateSpecifique : undefined });
    onClose();
  };
  return (
    <View style={{ padding: Spacing.sm }}>
      <Input label="Libellé" value={libelle} onChangeText={setLibelle} />
      <Input label="Montant (FCFA)" value={montant} onChangeText={setMontant} keyboardType="numeric" />
      <Text style={{ fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700, marginBottom: 6 }}>Période</Text>
      <SelectPill options={['Mensuel', 'Ponctuel', 'N/A']} value={periode} onChange={setPeriode} />
      {periode === 'Mensuel' && <Input label="Jour du mois" value={jourDuMois} onChangeText={setJourDuMois} keyboardType="numeric" />}
      {periode === 'Ponctuel' && <DatePickerField label="Date" value={dateSpecifique} onChange={setDateSpecifique} />}
      <Button label="Enregistrer" onPress={save} variant="blue" style={{ marginTop: Spacing.md }} />
    </View>
  );
}

// ─── Indicateur Ajustement ──────────────────────────────────
type AjustIndicateur = 'jours_difficiles' | 'isf' | 'train_de_vie';

function AjustIndicateurSelector({ value, onChange }: {
  value: AjustIndicateur; onChange: (v: AjustIndicateur) => void;
}) {
  const options: { key: AjustIndicateur; label: string; desc: string; emoji: string }[] = [
    { key: 'jours_difficiles', label: 'Éviter les jours difficiles', desc: 'À partir des premiers jours', emoji: '🛡️' },
    { key: 'isf', label: 'Améliorer l\'ISF', desc: 'Taux de stabilité financière', emoji: '📊' },
    { key: 'train_de_vie', label: 'Revoir le train de vie', desc: 'Charges vs revenus réguliers', emoji: '🚆' },
  ];
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Text style={{ fontSize: Typography.sm, fontWeight: '600', color: Colors.black, marginBottom: 8 }}>
        Objectif d'ajustement
      </Text>
      {options.map(opt => (
        <TouchableOpacity key={opt.key} onPress={() => onChange(opt.key)}
          style={[ai.optBtn, value === opt.key && ai.optBtnActive]}>
          <Text style={ai.optEmoji}>{opt.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[ai.optLabel, value === opt.key && { color: Colors.blue }]}>{opt.label}</Text>
            <Text style={ai.optDesc}>{opt.desc}</Text>
          </View>
          {value === opt.key && <Text style={{ color: Colors.blue, fontWeight: '600' }}>✓</Text>}
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────
export default function AjustementScreen({ onRetour, integre = false }: { onRetour: () => void; integre?: boolean }) {
  const store = useAppStore();
  const [editCharge, setEditCharge] = useState<Charge | null>(null);
  const [editEntree, setEditEntree] = useState<EntreeFinanciere | null>(null);
  const [ficheMode, setFicheMode] = useState<'jour' | 'semaine' | 'mois' | 'annee'>('semaine');
  const [ficheStart, setFicheStart] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'sorties' | 'entrees'>('sorties');
  const [ajustIndicateur, setAjustIndicateur] = useState<AjustIndicateur>('jours_difficiles');
  const [showIndicateurs, setShowIndicateurs] = useState(false);
  const [detailsOuverts, setDetailsOuverts] = useState(false);
  const aDesDonnees = [store.charges, store.entrees, store.engagements, store.besoins, store.investissements, store.epargnesRegulieres, store.programmes].some(items => Array.isArray(items) ? items.length > 0 : items.items.length > 0);

  const { debut, fin } = getDatesForPeriode(store.periodeAnalyse.valeur, store.periodeAnalyse.unite);

  const projection = useMemo(() =>
    genererProjection(debut, fin, store.soldeActuel, store.charges, store.entrees, store.engagements, undefined, undefined, store.programmes),
    [store.charges, store.entrees, store.engagements, store.soldeActuel, store.periodeAnalyse, store.programmes]
  );

  const totalEntrees = store.soldeActuel + store.entrees.reduce((a, e) => a + montantEntreePeriode(e, debut, fin), 0);
  const totalSorties = store.charges.reduce((a, c) => a + montantChargePeriode(c, debut, fin), 0) +
    store.engagements.reduce((a, e) => a + e.montant, 0) +
    store.besoins.reduce((a, b) => a + b.montant, 0);
  const isf = calculerISF(totalEntrees, totalSorties);
  const periodesDifficiles = detecterPeriodesDifficiles(projection);

  // Fiche éditable
  const fiche = useMemo(() => buildFiche(projection, ficheMode, ficheStart), [projection, ficheMode, ficheStart]);

  const navigateFiche = (dir: 'prev' | 'next') => {
    const delta = dir === 'next' ? 1 : -1;
    if (ficheMode === 'jour') setFicheStart(d => addDays(d, delta));
    else if (ficheMode === 'semaine') setFicheStart(d => addWeeks(d, delta));
    else if (ficheMode === 'mois') setFicheStart(d => addMonths(d, delta));
    else setFicheStart(d => addYears(d, delta));
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return undefined;
    try { return format(new Date(dateStr), 'd MMM yyyy', { locale: fr }); } catch { return dateStr; }
  };

  // Résolution flexible de la cible d'édition : on cherche d'abord par id, sinon par libellé.
  const resolveCharge = (ref: string): Charge | undefined =>
    store.charges.find(c => c.id === ref) ?? store.charges.find(c => c.libelle === ref);

  const resolveEntree = (ref: string): EntreeFinanciere | undefined =>
    store.entrees.find(e => e.id === ref) ?? store.entrees.find(e => e.libelle === ref);

  // Conseil selon l'indicateur sélectionné
  const getConseil = () => {
    if (ajustIndicateur === 'jours_difficiles') {
      if (periodesDifficiles.length === 0) return '✅ Aucun jour difficile détecté sur la période.';
      const premier = periodesDifficiles[0];
      return `⚠️ Premier jour difficile le ${format(parseISO(premier.debut), 'd MMM', { locale: fr })}. Manque : ${formatMontant(premier.montantNecessaire)}. Réduisez vos charges de cette période.`;
    }
    if (ajustIndicateur === 'isf') {
      if (isf >= 20) return `✅ ISF à ${isf.toFixed(1)}% — Bon niveau. Objectif atteint.`;
      if (isf < 0) return `❌ ISF négatif (${isf.toFixed(1)}%). Augmentez vos entrées ou réduisez vos sorties de ${formatMontant(Math.abs(totalEntrees - totalSorties))}.`;
      return `⚠️ ISF à ${isf.toFixed(1)}% (objectif : 20%). Il faut dégager ${formatMontant(totalEntrees * 0.2 - (totalEntrees - totalSorties))} supplémentaires.`;
    }
    const chargesReg = store.charges.filter(c => ['Mensuel', 'Lun-Ven', 'Sam-Dim', 'Tous les jours', 'Variable'].includes(c.periode)).reduce((a, c) => a + c.montant, 0);
    const entreesReg = store.entrees.filter(e => e.periode === 'Mensuel').reduce((a, e) => a + e.montant, 0);
    const ratio = entreesReg > 0 ? chargesReg / entreesReg * 100 : 0;
    if (ratio <= 50) return `✅ Train de vie sain (${ratio.toFixed(1)}%). Vos charges représentent moins de 50% de vos revenus.`;
    return `⚠️ Train de vie élevé (${ratio.toFixed(1)}%). Vos charges représentent ${ratio.toFixed(1)}% de vos revenus réguliers. Cible : < 50%.`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.card }}>
      {!integre && <View style={s.header}>
        <TouchableOpacity onPress={onRetour} style={s.backBtn}>
          <Text style={s.backBtnText}>← Analyse</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Ajustement</Text>
        <Text style={s.headerSub}>Modifie tes données pour améliorer tes indicateurs.</Text>
      </View>}

      <ScrollView contentContainerStyle={{ padding: Spacing.md, paddingBottom: 60 }}>
        {/* ISF */}
        <ISFIndicator isf={isf} aCompleter={!aDesDonnees} />
        <TouchableOpacity onPress={() => setDetailsOuverts(!detailsOuverts)} accessibilityRole="button" accessibilityState={{ expanded: detailsOuverts }} style={{ minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 8 }}>
          <Text style={{ color: Colors.inkSoft, fontSize: 15 }}>Détails du diagnostic</Text><Text style={{ color: Colors.accent }}>{detailsOuverts ? '−' : '+'}</Text>
        </TouchableOpacity>
        {detailsOuverts && <View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md }}>
          <View style={s.miniStat}>
            <Text style={s.miniStatLabel}>ENTRÉES</Text>
            <Text style={[s.miniStatVal, { color: Colors.success }]}>{formatMontant(totalEntrees)}</Text>
          </View>
          <View style={s.miniStat}>
            <Text style={s.miniStatLabel}>SORTIES</Text>
            <Text style={[s.miniStatVal, { color: Colors.danger }]}>{formatMontant(totalSorties)}</Text>
          </View>
        </View>

        {/* Train de vie */}
        <TrainDeVieIndicator charges={store.charges} entrees={store.entrees} />

        {/* PV/R */}
        <PVRCardAjust debut={debut} fin={fin} />

        </View>}

        {/* Ajustement par indicateur */}
        <TouchableOpacity onPress={() => setShowIndicateurs(!showIndicateurs)}
          style={[ai.header, { marginBottom: showIndicateurs ? 0 : Spacing.md }]}>
          <Text style={ai.headerTitle}>🎯 Objectif d'ajustement</Text>
          <Text style={{ color: Colors.blue, fontWeight: '600' }}>{showIndicateurs ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        {showIndicateurs && (
          <View style={{ marginBottom: Spacing.md }}>
            <AjustIndicateurSelector value={ajustIndicateur} onChange={setAjustIndicateur} />
          </View>
        )}

        {/* Conseil */}
        <View style={[s.alertBox, {
          backgroundColor: ajustIndicateur === 'jours_difficiles' && periodesDifficiles.length > 0 ? Colors.cautionSoft
            : isf < 20 ? Colors.cautionSoft : Colors.positiveSoft,
          borderColor: ajustIndicateur === 'jours_difficiles' && periodesDifficiles.length > 0 ? Colors.warning
            : isf < 20 ? Colors.warning : Colors.success,
          borderWidth: 1,
        }]}>
          <Text style={{ fontSize: Typography.sm, color: Colors.black, lineHeight: 20 }}>{aDesDonnees ? getConseil() : 'Déclarez vos revenus et dépenses pour établir votre diagnostic.'}</Text>
        </View>

        {/* Fiche éditable */}
        <View style={{ marginTop: Spacing.md, marginBottom: Spacing.sm }}>
          <Text style={{ fontSize: Typography.base, fontWeight: '600', color: Colors.black, marginBottom: 8 }}>
            📋 Fiche de prévision éditable
          </Text>
          <SelectPill options={['jour', 'semaine', 'mois', 'annee']} value={ficheMode} onChange={(v) => setFicheMode(v as any)} />
        </View>

        <FicheEditableCard
          fiche={fiche}
          mode={ficheMode}
          onNavigate={navigateFiche}
          onEditCharge={(ref) => {
            const charge = resolveCharge(ref);
            if (charge) setEditCharge(charge);
            else Alert.alert('Introuvable', "Cette dépense n'a pas pu être identifiée précisément. Modifie-la depuis l'onglet Sorties ci-dessous.");
          }}
          onEditEntree={(ref) => {
            const entree = resolveEntree(ref);
            if (entree) setEditEntree(entree);
            else Alert.alert('Introuvable', "Cette entrée n'a pas pu être identifiée précisément. Modifie-la depuis l'onglet Entrées ci-dessous.");
          }}
        />

        {/* Périodes difficiles */}
        {periodesDifficiles.length > 0 && (
          <Card style={{ borderColor: Colors.danger, borderWidth: 1.5, marginTop: Spacing.md }}>
            <Text style={[s.cardTitle, { color: Colors.danger, marginBottom: Spacing.sm }]}>
              ⚠️ {periodesDifficiles.length} période(s) difficile(s)
            </Text>
            {periodesDifficiles.map((p, i) => (
              <View key={i} style={s.diffRow}>
                <Text style={s.diffNum}>{i + 1}.</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.diffDates}>
                    {format(parseISO(p.debut), 'd MMM', { locale: fr })} – {format(parseISO(p.fin), 'd MMM yyyy', { locale: fr })}
                  </Text>
                  <Text style={s.diffDetail}>{p.jours} jours · manque {formatMontant(p.montantNecessaire)}</Text>
                </View>
              </View>
            ))}
          </Card>
        )}

        {/* Tabs */}
        <View style={s.tabs}>
          {(['sorties', 'entrees'] as const).map(tab => (
            <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)}
              style={[s.tab, activeTab === tab && s.tabActive]}>
              <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
                {tab === 'sorties' ? 'Sorties' : 'Entrées'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'sorties' && (
          <>
            <Text style={s.listHint}>Touche une ligne pour la modifier</Text>
            {store.charges.map((c) => (
              <TouchableOpacity key={c.id} onPress={() => setEditCharge(c)} style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{c.libelle}</Text>
                  <Text style={s.rowSub}>{c.periode}{c.jourDuMois ? ` · le ${c.jourDuMois}` : ''} · {formatMontant(c.montant)}/occ.</Text>
                  {c.dateSpecifique && <View style={s.datePill}><Text style={s.datePillText}>📅 {formatDate(c.dateSpecifique)}</Text></View>}
                  {c.dateDebut && !c.dateSpecifique && <View style={s.datePill}><Text style={s.datePillText}>📅 Début : {formatDate(c.dateDebut)}</Text></View>}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={s.rowTotal}>{formatMontant(montantChargePeriode(c, debut, fin))}</Text>
                  <Text style={s.rowSub}>sur la période</Text>
                </View>
                <Text style={s.editIcon}>›</Text>
              </TouchableOpacity>
            ))}
            <Divider />
            {store.engagements.map((e) => (
              <View key={e.id} style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{e.libelle}</Text>
                  <Text style={s.rowSub}>Engagement</Text>
                  {e.datePrevueRemb && <View style={s.datePill}><Text style={s.datePillText}>📅 Remb. {formatDate(e.datePrevueRemb)}</Text></View>}
                </View>
                <Text style={s.rowTotal}>{formatMontant(e.montant)}</Text>
              </View>
            ))}
            {store.besoins.map((b) => (
              <View key={b.id} style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{b.libelle}</Text>
                  <Text style={s.rowSub}>Besoin / Achat planifié</Text>
                  {b.datePrevue && <View style={s.datePill}><Text style={s.datePillText}>📅 Prévu {formatDate(b.datePrevue)}</Text></View>}
                </View>
                <Text style={s.rowTotal}>{formatMontant(b.montant)}</Text>
              </View>
            ))}
          </>
        )}

        {activeTab === 'entrees' && (
          <>
            <Text style={s.listHint}>Touche une ligne pour la modifier</Text>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>Solde actuel</Text>
                <Text style={s.rowSub}>Disponible maintenant</Text>
              </View>
              <Text style={[s.rowTotal, { color: Colors.success }]}>{formatMontant(store.soldeActuel)}</Text>
            </View>
            {store.entrees.map((e) => (
              <TouchableOpacity key={e.id} onPress={() => setEditEntree(e)} style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{e.libelle}</Text>
                  <Text style={s.rowSub}>{e.periode}{e.jourDuMois ? ` · le ${e.jourDuMois}` : ''} · {formatMontant(e.montant)}</Text>
                  {e.dateSpecifique && <View style={s.datePill}><Text style={s.datePillText}>📅 {formatDate(e.dateSpecifique)}</Text></View>}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[s.rowTotal, { color: Colors.success }]}>{formatMontant(montantEntreePeriode(e, debut, fin))}</Text>
                  <Text style={s.rowSub}>sur la période</Text>
                </View>
                <Text style={s.editIcon}>›</Text>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* Conseil ISF */}
        {aDesDonnees && isf < 20 && (
          <Card style={{ backgroundColor: Colors.blueLight, borderColor: Colors.blue, marginTop: Spacing.md }}>
            <Text style={{ fontSize: Typography.sm, fontWeight: '600', color: Colors.blue, marginBottom: 4 }}>
              💡 Conseil ISF
            </Text>
            <Text style={{ fontSize: Typography.sm, color: Colors.gray700, lineHeight: 20 }}>
              {isf < 0
                ? `Pour atteindre ISF=0%, augmenter les entrées ou réduire les sorties de ${formatMontant(Math.abs(totalEntrees - totalSorties))}.`
                : `Pour ISF=20%, il faut ${formatMontant(totalEntrees * 0.2 - (totalEntrees - totalSorties))} supplémentaires.`}
            </Text>
          </Card>
        )}
      </ScrollView>

      {editCharge && (
        <BottomSheet visible onClose={() => setEditCharge(null)} title={`Modifier : ${editCharge.libelle}`}>
          <EditChargeSheet item={editCharge} onSave={(c) => store.updateCharge(editCharge.id, c)} onClose={() => setEditCharge(null)} />
        </BottomSheet>
      )}
      {editEntree && (
        <BottomSheet visible onClose={() => setEditEntree(null)} title={`Modifier : ${editEntree.libelle}`}>
          <EditEntreeSheet item={editEntree} onSave={(e) => store.updateEntree(editEntree.id, e)} onClose={() => setEditEntree(null)} />
        </BottomSheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: Colors.darkSoft, paddingTop: 16, paddingBottom: 20, paddingHorizontal: Spacing.md },
  backBtn: { marginBottom: 8 },
  backBtnText: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.7)', fontWeight: '500' },
  headerTitle: { fontSize: Typography['2xl'], fontWeight: '600', color: Colors.white, letterSpacing: -0.5, marginBottom: 4 },
  headerSub: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.6)' },
  cardTitle: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  miniStat: { flex: 1, backgroundColor: Colors.gray100, borderRadius: Radius.md, padding: Spacing.sm, alignItems: 'center' },
  miniStatLabel: { fontSize: Typography.xs, color: Colors.gray500, fontWeight: '600', letterSpacing: 1 },
  miniStatVal: { fontSize: Typography.sm, fontWeight: '600', marginTop: 2 },
  alertBox: { backgroundColor: Colors.cautionSoft, borderRadius: Radius.md, padding: Spacing.sm, marginBottom: Spacing.md },
  tabs: { flexDirection: 'row', backgroundColor: Colors.gray100, borderRadius: Radius.md, padding: 4, marginTop: Spacing.md, marginBottom: Spacing.sm },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: Radius.sm },
  tabActive: { backgroundColor: Colors.darkSoft },
  tabText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray500 },
  tabTextActive: { color: Colors.white },
  listHint: { fontSize: Typography.xs, color: Colors.gray400, marginBottom: 8, fontStyle: 'italic' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.gray100, gap: 8 },
  rowTitle: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  rowSub: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
  rowTotal: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  editIcon: { fontSize: 20, color: Colors.gray400, marginLeft: 4 },
  datePill: { marginTop: 4, alignSelf: 'flex-start', backgroundColor: Colors.blueLight, borderRadius: Radius.sm, paddingHorizontal: 6, paddingVertical: 2 },
  datePillText: { fontSize: Typography.xs, color: Colors.blue, fontWeight: '600' },
  diffRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.gray100, gap: 8 },
  diffNum: { fontSize: Typography.base, fontWeight: '600', color: Colors.danger },
  diffDates: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  diffDetail: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 2 },
});

const fe = StyleSheet.create({
  navBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.gray100, alignItems: 'center', justifyContent: 'center' },
  navBtnText: { fontSize: 20, color: Colors.blue, fontWeight: '600' },
  ficheTitle: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black, flex: 1, textAlign: 'center' },
  summaryRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  summaryItem: { flex: 1, backgroundColor: Colors.gray100, borderRadius: Radius.md, padding: 8, alignItems: 'center' },
  summaryLabel: { fontSize: 12, color: Colors.gray500, fontWeight: '600', letterSpacing: 0.5 },
  summaryVal: { fontSize: Typography.sm, fontWeight: '600', marginTop: 2 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.gray100, borderRadius: Radius.sm, paddingHorizontal: 4 },
  detailLibelle: { fontSize: Typography.sm, color: Colors.black, fontWeight: '500' },
  detailMontant: { fontSize: Typography.sm, fontWeight: '600', marginRight: 8 },
  editBtn: { paddingHorizontal: 6, paddingVertical: 4, marginLeft: 4 },
  editHint: { fontSize: 15 },
  soldeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: Spacing.sm, marginTop: Spacing.sm, borderTopWidth: 2 },
  soldeLabel: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  soldeVal: { fontSize: Typography.base, fontWeight: '600' },
});

const pvrs = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  label: { fontSize: Typography.sm, color: Colors.gray600, flex: 1 },
  val: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
});

const ai = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.gray100, padding: Spacing.sm, borderRadius: Radius.md },
  headerTitle: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  optBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.sm, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.gray200, backgroundColor: Colors.card, marginBottom: 8 },
  optBtnActive: { borderColor: Colors.blue, backgroundColor: Colors.card },
  optEmoji: { fontSize: 22 },
  optLabel: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  optDesc: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
});