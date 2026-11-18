import Modal from '../jyo/FinancialModal';
import React, { useMemo, useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, } from 'react-native';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAppStore, ValidationSuivi, Charge } from '../store/useAppStore';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { formatMontant } from '../utils/finance';
import NumericKeypad, { KeypadKey } from './NumericKeypad';

/* =====================================================================================
   HYPOTHÈSES / À VÉRIFIER DANS LE STORE (useAppStore.ts) AVANT D'INTÉGRER CE FICHIER
   -------------------------------------------------------------------------------------
   1) ValidationSuivi a été étendu avec deux champs optionnels (rétro-compatibles) :
        type?: 'entrée' | 'sortie';   // défaut 'sortie' si absent -> ne casse rien d'existant
        heure?: string;               // 'HH:mm', renseigné à la création
      -> Si ce n'est pas encore le cas, ajoute-les dans la définition du type ET
         fais en sorte que `addValidation` les persiste tels quels.
   2) Le store expose (ou expose bientôt) un solde global, ex: store.soldeInitial (number).
      Si ce champ n'existe pas encore, REMPLACE `soldeInitial` ci-dessous par le bon
      sélecteur. En attendant, la valeur par défaut est 0 (le calcul reste correct en relatif).
   3) "ISF" et "JD1" vus sur la maquette sont des indicateurs propres à ton app dont je
      n'ai pas la définition exacte (indice, jour de cycle de paie, etc.). J'ai mis des
      props optionnelles pour les recevoir depuis l'écran parent plutôt que de les
      recalculer ici à l'aveugle — branche les vraies valeurs quand tu intègres l'écran.
   ===================================================================================== */

type EntreeType = 'entrée' | 'sortie';

interface CategoriePill {
  libelle: string;
  montantSuggere: number; // montant prévu (charge) ou 0 si pure catégorie libre
  chargeId?: string;
}

function getIcon(libelle: string): string {
  const l = libelle.toLowerCase();
  if (l.includes('déjeuner') || l.includes('repas') || l.includes('restaurant')) return '🍽️';
  if (l.includes('loyer')) return '🏠';
  if (l.includes('internet') || l.includes('wifi')) return '🌐';
  if (l.includes('divers')) return '🛍️';
  if (l.includes('transport') || l.includes('taxi')) return '🚕';
  if (l.includes('santé') || l.includes('médic')) return '💊';
  return '🔔';
}

export default function SaisieRapideScreen({
  visible,
  onClose,
  isf,
  jourCycleLabel,
}: {
  visible: boolean;
  onClose: () => void;
  /** Indicateur affiché en haut à gauche (ex: "-2%"). À fournir par l'écran parent. */
  isf?: string;
  /** Label "JD1 : 14 juillet" affiché en haut à droite. À fournir par l'écran parent. */
  jourCycleLabel?: string;
}) {
  const store = useAppStore();
  const today = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
  const todayLabel = useMemo(() => format(new Date(), 'EEEE d MMMM', { locale: fr }), []);

  // ---- Solde global (à brancher sur le vrai sélecteur du store) ----
  const soldeInitial = (store as any).soldeInitial ?? 0; // TODO: remplacer par le vrai champ
  const validationsAll: ValidationSuivi[] = store.validations;
  const soldeActuel = useMemo(() => {
    return validationsAll.reduce((acc, v) => {
      const t: EntreeType = (v as any).type ?? 'sortie';
      return acc + (t === 'entrée' ? v.montantReel : -v.montantReel);
    }, soldeInitial);
  }, [validationsAll, soldeInitial]);

  // ---- Transactions du jour, les plus récentes en premier ----
  const validationsAujourd = useMemo(
    () => validationsAll
      .filter(v => v.date === today)
      .slice()
      .reverse(),
    [validationsAll, today],
  );

  const totalAujourdhui = validationsAujourd.reduce((acc, v) => {
    const t: EntreeType = (v as any).type ?? 'sortie';
    return acc + (t === 'entrée' ? v.montantReel : -v.montantReel);
  }, 0);

  // ---- Pastilles catégories rapides : charges existantes + déduplication par libellé ----
  const categoriesRapides: CategoriePill[] = useMemo(() => {
    const seen = new Set<string>();
    const pills: CategoriePill[] = [];
    for (const c of store.charges as Charge[]) {
      if (seen.has(c.libelle)) continue;
      seen.add(c.libelle);
      pills.push({ libelle: c.libelle, montantSuggere: c.montant, chargeId: c.id });
      if (pills.length >= 5) break;
    }
    return pills;
  }, [store.charges, store.programmes]);

  // ---- État de saisie ----
  const [type, setType] = useState<EntreeType>('sortie');
  const [terms, setTerms] = useState<{ value: number; op: '+' | '-' }[]>([]);
  const [currentTerm, setCurrentTerm] = useState('');
  const [selectedPill, setSelectedPill] = useState<CategoriePill | null>(null);
  const [libelleLibre, setLibelleLibre] = useState('');
  const [showRecherche, setShowRecherche] = useState(false);
  const libelleInputRef = useRef<TextInput>(null);

  // Somme des termes déjà validés par +/- ; le terme en cours de frappe s'ajoute toujours
  const montantTotal = useMemo(() => {
    const committed = terms.reduce((a, t) => a + (t.op === '+' ? t.value : -t.value), 0);
    const live = currentTerm ? parseFloat(currentTerm) : 0;
    return committed + live;
  }, [terms, currentTerm]);

  const montantAffiche = useMemo(() => {
    const n = Math.round(montantTotal);
    return n.toLocaleString('fr-FR');
  }, [montantTotal]);

  const reset = () => {
    setTerms([]);
    setCurrentTerm('');
    setSelectedPill(null);
    setLibelleLibre('');
    setShowRecherche(false);
  };

  const libelleFinal = selectedPill?.libelle || libelleLibre.trim();
  const peutValider = montantTotal > 0 && libelleFinal.length > 0;

  const handleKey = (key: KeypadKey) => {
    if (key === '+' || key === '-') {
      const v = parseFloat(currentTerm || '0');
      if (v > 0) setTerms(prev => [...prev, { value: v, op: prev.length === 0 ? '+' : (key as '+' | '-') }]);
      setCurrentTerm('');
      return;
    }
    if (key === '00') {
      setCurrentTerm(prev => (prev === '' ? '' : prev + '00'));
      return;
    }
    if (key === 'suivant') {
      // Si aucune catégorie n'est encore choisie, on ouvre la saisie libre d'un libellé
      if (!selectedPill) {
        setShowRecherche(true);
        libelleInputRef.current?.focus();
      }
      return;
    }
    if (key === 'valider') {
      if (!peutValider) return;
      store.addValidation({
        date: today,
        chargeId: selectedPill?.chargeId ?? 'libre-' + Date.now(),
        libelle: libelleFinal,
        montantPrevu: selectedPill?.montantSuggere ?? 0,
        montantReel: Math.round(montantTotal),
        imprévu: !selectedPill,
        // champs additionnels — à activer une fois le type ValidationSuivi étendu (voir en-tête du fichier)
        ...( { type, heure: format(new Date(), 'HH:mm') } as any ),
      });
      reset();
      return;
    }
    // chiffre
    setCurrentTerm(prev => (prev + key).slice(0, 9));
  };

  const selectPill = (p: CategoriePill) => {
    setSelectedPill(p);
    setLibelleLibre('');
    setShowRecherche(false);
    // pré-remplit le montant si rien n'a encore été tapé
    if (terms.length === 0 && currentTerm === '') {
      setCurrentTerm(String(p.montantSuggere));
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: Colors.card }}>

        {/* Barre du haut : ISF / Solde / cycle */}
        <View style={s.topBar}>
          <TouchableOpacity onPress={onClose}>
            <Text style={s.topBarMuted}>{isf ?? ''}</Text>
          </TouchableOpacity>
          <Text style={s.topBarSolde}>Solde : {soldeActuel.toLocaleString('fr-FR')}</Text>
          <Text style={s.topBarMuted}>{jourCycleLabel ?? todayLabel}</Text>
        </View>

        {/* Bandeau montant + toggle entrée/sortie */}
        <View style={s.amountBar}>
          <TouchableOpacity
            onPress={() => setType(prev => (prev === 'sortie' ? 'entrée' : 'sortie'))}
            style={s.signToggle}
          >
            <Text style={s.signToggleText}>{type === 'sortie' ? '—' : '+'}</Text>
          </TouchableOpacity>
          <Text style={s.amountText}>
            {montantAffiche}
            <Text style={s.amountDecimals}>,00</Text>
          </Text>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: Spacing.md }}>
          {/* Dernières transactions */}
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>Dernières transactions</Text>
            </View>
            <View style={s.txCard}>
              <View style={s.txHeaderRow}>
                <Text style={s.txHeaderLabel}>Aujourd'hui</Text>
                <Text style={s.txHeaderAmount}>
                  {totalAujourdhui >= 0 ? '+' : ''}{totalAujourdhui.toLocaleString('fr-FR')}
                </Text>
              </View>
              {validationsAujourd.slice(0, 4).map(v => {
                const t: EntreeType = (v as any).type ?? 'sortie';
                const heure = (v as any).heure ?? '';
                return (
                  <View key={v.id} style={s.txRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.txLibelle}>
                        {heure ? `${heure} : ` : ''}<Text style={s.txLibelleBold}>{v.libelle}</Text>
                      </Text>
                      <Text style={s.txCategorie}>{v.imprévu ? 'Imprévu' : 'Prévu'}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[s.txAmount, t === 'entrée' && { color: Colors.success }]}>
                        {t === 'entrée' ? '+' : ''}{v.montantReel.toLocaleString('fr-FR')}
                      </Text>
                      <Text style={s.txSolde}>
                        Solde : {(v.montantPrevu - v.montantReel).toLocaleString('fr-FR')}
                      </Text>
                    </View>
                  </View>
                );
              })}
              {validationsAujourd.length > 4 && (
                <TouchableOpacity style={s.voirPlus}>
                  <Text style={s.voirPlusText}>Voir plus &gt;</Text>
                </TouchableOpacity>
              )}
              {validationsAujourd.length === 0 && (
                <Text style={s.txEmpty}>Aucune transaction pour l'instant.</Text>
              )}
            </View>
          </View>

          {/* Pastilles catégories rapides */}
          <View style={s.section}>
            <View style={s.pillsGrid}>
              {categoriesRapides.map(p => (
                <TouchableOpacity
                  key={p.libelle}
                  onPress={() => selectPill(p)}
                  style={[s.pill, selectedPill?.libelle === p.libelle && s.pillActive]}
                >
                  <Text style={s.pillIcon}>{getIcon(p.libelle)}</Text>
                  <View>
                    <Text style={s.pillLibelle}>{p.libelle}</Text>
                    <Text style={s.pillMontant}>{p.montantSuggere.toLocaleString('fr-FR')}</Text>
                  </View>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                onPress={() => { setShowRecherche(true); setSelectedPill(null); libelleInputRef.current?.focus(); }}
                style={[s.pill, s.pillSearch]}
              >
                <Text style={{ fontSize: 20 }}>🔍</Text>
              </TouchableOpacity>
            </View>

            {showRecherche && (
              <TextInput
                ref={libelleInputRef}
                value={libelleLibre}
                onChangeText={setLibelleLibre}
                placeholder="Libellé de la dépense ou rentrée…"
                placeholderTextColor={Colors.gray400}
                style={s.libelleInput}
                autoFocus
              />
            )}
          </View>
        </ScrollView>

        {/* Clavier numérique custom */}
        <NumericKeypad onKeyPress={handleKey} validateDisabled={!peutValider} />
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
    paddingBottom: 8,
  },
  topBarMuted: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray500 },
  topBarSolde: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  amountBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.darkSoft,
    paddingVertical: 18,
    paddingHorizontal: Spacing.lg,
    gap: 14,
  },
  signToggle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  signToggleText: { color: Colors.white, fontSize: 22, fontWeight: '600' },
  amountText: { color: Colors.white, fontSize: 40, fontWeight: '300', flex: 1, textAlign: 'center' },
  amountDecimals: { fontSize: 24, color: 'rgba(255,255,255,0.6)' },
  section: { paddingHorizontal: Spacing.md, marginTop: Spacing.md },
  sectionHeader: { marginBottom: 8 },
  sectionTitle: { fontSize: Typography.base, fontWeight: '600', color: Colors.blue },
  txCard: {
    borderWidth: 1, borderColor: Colors.gray200, borderRadius: Radius.md, overflow: 'hidden',
  },
  txHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    backgroundColor: Colors.gray100, paddingHorizontal: Spacing.md, paddingVertical: 10,
  },
  txHeaderLabel: { fontWeight: '600', color: Colors.black },
  txHeaderAmount: { fontWeight: '600', color: Colors.black },
  txRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: Colors.gray100,
  },
  txLibelle: { fontSize: Typography.sm, color: Colors.gray700 },
  txLibelleBold: { fontWeight: '600', color: Colors.black },
  txCategorie: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
  txAmount: { fontWeight: '600', color: Colors.black },
  txSolde: { fontSize: Typography.xs, color: Colors.danger, marginTop: 2 },
  txEmpty: { padding: Spacing.md, color: Colors.gray400, fontSize: Typography.sm },
  voirPlus: { padding: Spacing.sm, alignItems: 'flex-end' },
  voirPlusText: { color: Colors.blue, fontWeight: '600', fontSize: Typography.sm },
  pillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    width: '31.5%',
    backgroundColor: Colors.darkSoft ?? Colors.darkSoft,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillActive: { borderWidth: 2, borderColor: Colors.blue },
  pillSearch: {
    backgroundColor: Colors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillIcon: { fontSize: 18 },
  pillLibelle: { color: Colors.white, fontSize: Typography.xs, fontWeight: '600' },
  pillMontant: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.xs, marginTop: 2 },
  libelleInput: {
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: Colors.blue,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: Typography.base,
    color: Colors.black,
  },
});