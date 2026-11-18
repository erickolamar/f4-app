import {useProgrammesNavigation} from '../programmes/navigation';
import {programmePourSource} from '../programmes/finance';
import Modal from '../jyo/FinancialModal';
import React, { useState, useMemo, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, Pressable, AppState, Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {useConsommationStore as useAppStore} from '../store/useConsommationStore';
import type {ValidationSuivi} from '../store/useAppStore';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { Icone } from './Icone';
import StudioAjustement from './StudioAjustement';
import { formatMontant } from '../utils/finance';
import { format, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { construireDiagnostic, evaluerCapaciteATenir, formaterDate } from '../domain/diagnostic';
import { chargeEstApplicableLeJour } from '../domain/charges';
import {
  calculerJourDisette,
  getRaccourcis,
  getMontantHabituel,
  estImprevu,
  estDepenseSuperieure,
  construireTransactionsJour,
  RaccourciCategorie,
} from './suiviEngine';

const BLUE_DARK = '#0C2E5C';
const BLUE = '#1B4F8C';
const RED = '#E03B3B';
const KEYPAD_BG = '#E8EAED';
const KEY_DISABLED_BG = '#C9CDD2';

type AlerteEtat =
  | { type: 'none' }
  | {
      type: 'imprevu';
      libelle: string;
      categorie?: string;
      montant: number;
      chargeId?: string;
      isfAvant: number;
      isfApres: number;
      jdAvantLabel: string;
      jdApresLabel: string;
      capaciteAvant: { statut: string; date: string | null; manque: number };
      capaciteApres: { statut: string; date: string | null; manque: number };
    }
  | {
      type: 'superieure';
      libelle: string;
      categorie?: string;
      montant: number;
      montantHabituel: number;
      chargeId?: string;
    }
  | {
      type: 'inferieure';
      libelle: string;
      categorie?: string;
      montant: number;
      montantHabituel: number;
      chargeId?: string;
      isfAvant: number;
      isfApres: number;
      jdApresLabel: string;
    };

function useToday() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(new Date());
    });
    const interval = setInterval(() => setToday(new Date()), 60_000);
    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, []);
  return today;
}

function formatSaisie(raw: string): string {
  if (!raw) return '0,00';
  const num = parseFloat(raw) / 100;
  if (isNaN(num)) return '0,00';
  const entier = Math.floor(num);
  const dec = Math.round((num - entier) * 100);
  const entierStr = entier.toLocaleString('fr-FR');
  return `${entierStr},${dec.toString().padStart(2, '0')}`;
}

function formatPoints(n: number): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.round(Math.abs(n));
  return sign + abs.toLocaleString('fr-FR').replace(/\u202F|\u00A0/g, '.');
}

function iconePourLibelle(libelle: string): string {
  const l = libelle.toLowerCase();
  if (l.includes('déj') || l.includes('repas') || l.includes('resto') || l.includes('restaurant')) return '🍽️';
  if (l.includes('loyer')) return '🏠';
  if (l.includes('internet') || l.includes('wifi')) return '🌐';
  if (l.includes('transport') || l.includes('taxi') || l.includes('moto')) return '🚕';
  if (l.includes('divers')) return '🛍️';
  if (l.includes('santé') || l.includes('médic')) return '💊';
  return '💸';
}

export default function SuiviScreen({ onRetour, onEntree }: { onRetour?: () => void; onEntree?: () => void }) {
  const store = useAppStore();
  const navProgrammes=useProgrammesNavigation();
  const insets = useSafeAreaInsets();
  const TODAY_DATE = useToday();
  const TODAY = format(TODAY_DATE, 'yyyy-MM-dd');

  const [saisie, setSaisie] = useState('');
  const [libelleActif, setLibelleActif] = useState<string | null>(null);
  const [categorieActive, setCategorieActive] = useState<string | undefined>(undefined);
  const [chargeIdActif, setChargeIdActif] = useState<string | undefined>(undefined);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [alerte, setAlerte] = useState<AlerteEtat>({ type: 'none' });
  const [montrerPiste, setMontrerPiste] = useState(false);
  const [planifierOuvert, setPlanifierOuvert] = useState(false);
  const [studioOuvert, setStudioOuvert] = useState(false);
  /**
   * Cycle de sélection d'un raccourci :
   *  - sans montant saisi : 1 tap = prévu, 2 taps = 2×, 3 taps = 3×…
   *  - avec montant saisi : 1 tap = le montant saisi, 2 taps = prévu, 3 taps = 2×…
   */
  const [selection, setSelection] = useState<{
    libelle: string;
    taps: number;
    avaitSaisie: boolean;
  } | null>(null);

  const dateDebutPeriode = useMemo(() => {
    try {
      return parseISO(store.onboardingData.dateDebutISO);
    } catch {
      return TODAY_DATE;
    }
  }, [store.onboardingData.dateDebutISO, TODAY_DATE]);

  /**
   * ISF issu du moteur unique (`domain/diagnostic`). On ne calcule plus d'indicateur
   * parallèle ici : l'ISF affiché est celui de la projection, et le « après » d'une
   * dépense s'obtient en réduisant le solde initial.
   */
  const isfAvecSolde = (soldeInitial: number) => {
    const debut = new Date(TODAY_DATE);
    const fin = new Date(TODAY_DATE);
    fin.setDate(fin.getDate() + 30);
    return construireDiagnostic(
      {
        charges: store.charges,
        entrees: store.entrees,
        engagements: store.engagements,
        besoins: store.besoins,
        investissements: store.investissements,
        epargnesRegulieres: store.epargnesRegulieres,
        soldeInitial,
       programmes: store.programmes },
      debut,
      fin,
    ).isf;
  };

  const isf = useMemo(
    () => isfAvecSolde(store.soldeActuel),
    [store.charges, store.entrees, store.engagements, store.besoins, store.soldeActuel, store.programmes],
  );

  const jd = useMemo(() => calculerJourDisette({
    soldeActuel: store.soldeActuel,
    validations: store.validations,
    today: TODAY_DATE,
  }), [store.soldeActuel, store.validations, TODAY_DATE, store.programmes]);

  const raccourcis = useMemo(() => getRaccourcis({
    charges: store.charges,
    validations: store.validations,
    maxItems: 12,
 }), [store.charges, store.validations, store.programmes]);

  // §8 : suivi et alerte à partir du solde de la période choisie.
  const periodeSuivi = useMemo(() => {
    const base = new Date();
    const debut =
      store.suiviPeriode === 'semaine'
        ? startOfWeek(base, { weekStartsOn: 1 })
        : store.suiviPeriode === 'mois'
          ? startOfMonth(base)
          : base;
    const fin =
      store.suiviPeriode === 'semaine'
        ? endOfWeek(base, { weekStartsOn: 1 })
        : store.suiviPeriode === 'mois'
          ? endOfMonth(base)
          : base;

    const diagnostic = construireDiagnostic(
      {
        charges: store.charges,
        entrees: store.entrees,
        engagements: store.engagements,
        besoins: store.besoins,
        investissements: store.investissements,
        epargnesRegulieres: store.epargnesRegulieres,
        soldeInitial: store.soldeActuel,
       programmes: store.programmes },
      debut,
      fin,
    );

    const debutISO = format(debut, 'yyyy-MM-dd');
    const finISO = format(fin, 'yyyy-MM-dd');
    const depense = store.validations
      .filter((v) => v.date.slice(0, 10) >= debutISO && v.date.slice(0, 10) <= finISO)
      .reduce((total, v) => total + v.montantReel, 0);

    return { prevu: diagnostic.totalSorties, depense, reste: diagnostic.totalSorties - depense };
  }, [
    store.suiviPeriode,
    store.charges,
    store.entrees,
    store.engagements,
    store.besoins,
    store.investissements,
    store.epargnesRegulieres,
    store.soldeActuel,
    store.validations,
   store.programmes]);

  const raccourcisFiltres = useMemo(() => {
    if (!searchText.trim()) return raccourcis;
    const q = searchText.trim().toLowerCase();
    return raccourcis.filter(r => r.libelle.toLowerCase().includes(q));
  }, [raccourcis, searchText]);

  const raccourcisVisibles = showMore ? raccourcisFiltres : raccourcisFiltres.slice(0, 5);

  /**
   * On n'affiche que ce qui est réellement prévu aujourd'hui :
   *  - une dépense fixe disparaît une fois réglée ;
   *  - une dépense variable reste disponible (elle peut tomber plusieurs fois).
   */
  const raccourcisDuJour = useMemo(
    () =>
      raccourcisFiltres.filter((raccourci) => {
        const charge =
          store.charges.find((item) => item.id === raccourci.chargeId) ??
          store.charges.find((item) => item.libelle.toLowerCase() === raccourci.libelle.toLowerCase());
        if (!charge) return true;
        if (!chargeEstApplicableLeJour(charge, TODAY_DATE)) return false;

        const dejaRegle = store.validations.some(
          (validation) => validation.chargeId === charge.id && validation.date === TODAY,
        );
        if (dejaRegle && charge.type !== 'Variable') return false;

        return true;
      }),
    [raccourcisFiltres, store.charges, store.validations, store.programmes],
  );

  const allTransactionsJour = useMemo(() => construireTransactionsJour({
    validations: store.validations,
    today: TODAY,
    soldeDebutJour: store.soldeActuel,
    heuresParId: undefined,
  }), [store.validations, TODAY, store.soldeActuel, store.programmes]);

  const transactionsAffichees = allTransactionsJour.slice(0, 3);
  const totalAujourdhui = allTransactionsJour.reduce((a, t) => a + t.montant, 0);

  const montantNum = useMemo(() => {
    if (!saisie) return 0;
    return parseInt(saisie, 10) / 100;
  }, [saisie]);

  const appendDigit = (d: string) => {
    setSaisie(prev => {
      const next = (prev + d).replace(/^0+(?=\d)/, '');
      if (next.length > 9) return prev;
      return next;
    });
  };
  const backspace = () => setSaisie(prev => prev.slice(0, -1));
  const clearSaisie = () => {
    setSaisie('');
    setLibelleActif(null);
    setCategorieActive(undefined);
    setChargeIdActif(undefined);
    setSelection(null);
  };

  const choisirRaccourci = (r: RaccourciCategorie) => {
    const lie=r.chargeId?programmePourSource(store.programmes,'charge',r.chargeId,TODAY):undefined;
    if(lie){navProgrammes.ouvrir(lie.id,'operation');return;}
    const prevu = Math.abs(r.montantHabituel);
    const saisi = montantNum;
    const memeLibelle = selection?.libelle === r.libelle;
    const avaitSaisie = memeLibelle ? selection!.avaitSaisie : saisi > 0;
    const taps = memeLibelle ? selection!.taps + 1 : 1;

    setLibelleActif(r.libelle);
    setCategorieActive(r.categorie);
    setChargeIdActif(r.chargeId);

    let valeur: number;
    if (taps === 1) {
      valeur = avaitSaisie ? saisi : prevu;
    } else if (avaitSaisie) {
      // 2ᵉ tap → prévu, 3ᵉ → 2×, 4ᵉ → 3×…
      valeur = prevu * Math.max(1, taps - 1);
    } else {
      // 2ᵉ tap → 2×, 3ᵉ → 3×…
      valeur = prevu * taps;
    }

    setSaisie(String(Math.round(valeur * 100)));
    setSelection({ libelle: r.libelle, taps, avaitSaisie });
  };

  const handleValider = () => {
    if (montantNum <= 0) return;
    if (!libelleActif) {
      setSearchOpen(true);
      return;
    }
    soumettre(libelleActif, categorieActive, chargeIdActif, montantNum);
  };

  const soumettre = (
    libelle: string,
    categorie: string | undefined,
    chargeId: string | undefined,
    montant: number,
  ) => {
    const imprevu = estImprevu({ libelle, charges: store.charges, today: TODAY_DATE });

    if (imprevu) {
      const isfAvant = isf;
      const validationsSimulees: ValidationSuivi[] = [
        ...store.validations,
        {
          id: 'sim', date: TODAY, chargeId: chargeId ?? 'imprévu-sim',
          libelle, montantPrevu: 0, montantReel: montant, imprévu: true,
        },
      ];
      const isfApres = isfAvecSolde(store.soldeActuel - montant);
      const jdApres = calculerJourDisette({
        soldeActuel: store.soldeActuel - montant,
        validations: validationsSimulees,
        today: TODAY_DATE,
      });

      // Capacité à tenir avant / après la dépense (spec F03).
      const entreesDiagnostic = {
        charges: store.charges,
        entrees: store.entrees,
        engagements: store.engagements,
        besoins: store.besoins,
        investissements: store.investissements,
        epargnesRegulieres: store.epargnesRegulieres,
        soldeInitial: store.soldeActuel,
       programmes: store.programmes };
      const capaciteAvant = evaluerCapaciteATenir(entreesDiagnostic);
      const capaciteApres = evaluerCapaciteATenir({
        ...entreesDiagnostic,
        soldeInitial: store.soldeActuel - montant,
      });

      setAlerte({
        type: 'imprevu',
        libelle, categorie, montant, chargeId,
        isfAvant, isfApres,
        jdAvantLabel: jd.label,
        jdApresLabel: jdApres.label,
        capaciteAvant: {
          statut: capaciteAvant.statut,
          date: capaciteAvant.dateRisqueISO,
          manque: capaciteAvant.manque,
        },
        capaciteApres: {
          statut: capaciteApres.statut,
          date: capaciteApres.dateRisqueISO,
          manque: capaciteApres.manque,
        },
      });
      return;
    }

    const montantHabituel = getMontantHabituel({ libelle, charges: store.charges, validations: store.validations });
    if (estDepenseSuperieure(montant, montantHabituel)) {
      setAlerte({
        type: 'superieure',
        libelle, categorie, montant, montantHabituel, chargeId,
      });
      return;
    }

    // Dépense nettement inférieure à l'habitude : paiement partiel ou économie réelle.
    if (montantHabituel > 0 && montant < montantHabituel * 0.9) {
      const validationsSimulees: ValidationSuivi[] = [
        ...store.validations,
        {
          id: 'sim-inf', date: TODAY, chargeId: chargeId ?? 'partiel-sim',
          libelle, montantPrevu: montantHabituel, montantReel: montant, imprévu: false,
        },
      ];
      const isfApres = isfAvecSolde(store.soldeActuel - montant);
      const jdApres = calculerJourDisette({
        soldeActuel: store.soldeActuel - montant,
        validations: validationsSimulees,
        today: TODAY_DATE,
      });

      setAlerte({
        type: 'inferieure',
        libelle, categorie, montant, montantHabituel, chargeId,
        isfAvant: isf, isfApres,
        jdApresLabel: jdApres.label,
      });
      return;
    }

    enregistrerDefinitivement(libelle, chargeId, montant, false);
  };

  const enregistrerDefinitivement = (
    libelle: string,
    chargeId: string | undefined,
    montant: number,
    imprevu: boolean,
  ) => {
    store.addValidation({
      date: TODAY,
      chargeId: chargeId ?? (imprevu ? 'imprévu-' + Date.now() : 'manuel-' + Date.now()),
      libelle,
      montantPrevu: 0,
      montantReel: montant,
      imprévu: imprevu,
    });
    store.setSoldeActuel(store.soldeActuel - montant);
    clearSaisie();
    setAlerte({ type: 'none' });
  };

  const confirmerImprevu = () => {
    if (alerte.type !== 'imprevu') return;
    enregistrerDefinitivement(alerte.libelle, alerte.chargeId, alerte.montant, true);
  };
  const annulerAlerte = () => {
    setAlerte({ type: 'none' });
    setMontrerPiste(false);
    setPlanifierOuvert(false);
  };

  /**
   * « C'était prévu, je l'avais oublié » : la dépense était dans le plan,
   * elle n'est donc pas comptée comme imprévue.
   */
  const declarerPrevueOubliee = () => {
    if (alerte.type !== 'imprevu') return;
    enregistrerDefinitivement(alerte.libelle, alerte.chargeId, alerte.montant, false);
  };

  /**
   * « Je la planifie plus tard » : rien n'est débité aujourd'hui, la dépense
   * devient un besoin daté qui entre dans le plan à la date choisie.
   */
  const planifierPlusTard = (decalageJours: number) => {
    if (alerte.type !== 'imprevu') return;
    const date = new Date();
    date.setDate(date.getDate() + decalageJours);
    const datePrevue = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    store.addBesoin({
      libelle: alerte.libelle,
      montant: alerte.montant,
      datePrevue,
    });
    setAlerte({ type: 'none' });
    setMontrerPiste(false);
    setPlanifierOuvert(false);
    clearSaisie();
  };

  const choisirPaiementAvance = () => {
    if (alerte.type !== 'superieure') return;
    // Le surplus payé est imputé sur les prochaines échéances : elles seront
    // réduites ou soldées dans la projection, pour ne pas compter deux fois.
    const surplus = Math.max(0, alerte.montant - alerte.montantHabituel);
    const charge =
      store.charges.find((item) => item.id === alerte.chargeId) ??
      store.charges.find((item) => item.libelle.toLowerCase() === alerte.libelle.toLowerCase());

    if (charge && surplus > 0) {
      store.payerParAvance(charge.id, surplus);
    }
    enregistrerDefinitivement(alerte.libelle, alerte.chargeId, alerte.montant, false);
  };
  const choisirDepenseExceptionnelle = () => {
    if (alerte.type !== 'superieure') return;
    enregistrerDefinitivement(alerte.libelle, alerte.chargeId, alerte.montant, true);
  };

  /** Prochaine occurrence d'une charge, pour dater le reste à payer. */
  const prochaineOccurrence = (chargeId?: string, libelle?: string): string | undefined => {
    const charge =
      store.charges.find((item) => item.id === chargeId) ??
      store.charges.find((item) => item.libelle.toLowerCase() === (libelle || '').toLowerCase());
    if (!charge) return undefined;

    const curseur = new Date();
    curseur.setHours(0, 0, 0, 0);
    for (let decalage = 1; decalage <= 90; decalage += 1) {
      const jour = new Date(curseur);
      jour.setDate(curseur.getDate() + decalage);
      if (chargeEstApplicableLeJour(charge, jour)) {
        return `${jour.getFullYear()}-${String(jour.getMonth() + 1).padStart(2, '0')}-${String(jour.getDate()).padStart(2, '0')}`;
      }
    }
    return undefined;
  };

  // Paiement partiel : la part payée est créditée sur l'échéance du jour.
  // Le reste continue d'être prévu une seule fois — aucune dette en double.
  const choisirPaiementPartiel = () => {
    if (alerte.type !== 'inferieure') return;
    const charge =
      store.charges.find((item) => item.id === alerte.chargeId) ??
      store.charges.find((item) => item.libelle.toLowerCase() === alerte.libelle.toLowerCase());

    if (charge) {
      store.crediterEcheance(charge.id, TODAY, alerte.montant);
    }

    enregistrerDefinitivement(alerte.libelle, alerte.chargeId, alerte.montant, false);
  };

  // Paiement en deux fois : le reste est scindé en deux échéances.
  // Le reste dû n'a plus besoin d'un engagement : il reste prévu sur l'échéance.
  // (Le découpage en deux fois est donc inutile et a été retiré.)

  // Dépense inférieure assumée : c'est une économie réelle sur la rubrique.
  const choisirEconomie = () => {
    if (alerte.type !== 'inferieure') return;
    enregistrerDefinitivement(alerte.libelle, alerte.chargeId, alerte.montant, false);
  };

  const renderTransaction = (t: any) => (
    <View key={t.id} style={styles.transRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.transLibelleLine}>
          <Text style={styles.transHeure}>{t.heure} : </Text>
          <Text style={styles.transLibelle}>{t.libelle}</Text>
          {t.imprevu && <Text style={styles.badgeImprevu}> ⚡</Text>}
        </Text>
        <Text style={styles.transCategorie}>
          {t.categorie || 'Divers'}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[
          styles.transMontant,
          t.montant < 0 && { color: Colors.negative }
        ]}>
          {formatPoints(t.montant)}
        </Text>
        <Text style={styles.transSoldeLine}>
          <Text style={styles.transSoldeLabel}>Solde : </Text>
          <Text style={[
            styles.transSoldeValeur,
            { color: t.soldeApres < 0 ? Colors.negative : Colors.ink },
          ]}>
            {t.soldeApres === 0 ? '0' : formatPoints(t.soldeApres)}
          </Text>
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        {onRetour ? <TouchableOpacity onPress={onRetour} accessibilityRole="button" accessibilityLabel="Fermer la saisie" style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 26, color: Colors.ink }}>‹</Text></TouchableOpacity> : null}
        <Text style={styles.isf}>ISF: {isf >= 0 ? '+' : ''}{isf}%</Text>
        <Text style={styles.solde}>Solde : {formatPoints(store.soldeActuel)}</Text>
        <Text style={styles.jd}>{jd.label}</Text>
      </View>

      <View style={styles.periodeBar}>
        {(['jour', 'semaine', 'mois'] as const).map((valeur) => (
          <TouchableOpacity
            key={valeur}
            onPress={() => store.setSuiviPeriode(valeur)}
            style={[styles.periodePill, store.suiviPeriode === valeur && styles.periodePillActive]}
          >
            <Text
              style={[
                styles.periodeTexte,
                store.suiviPeriode === valeur && styles.periodeTexteActive,
              ]}
            >
              {valeur === 'jour' ? 'Jour' : valeur === 'semaine' ? 'Semaine' : 'Mois'}
            </Text>
          </TouchableOpacity>
        ))}
        {store.suiviPeriode !== 'jour' ? (
          <Text style={styles.periodeBudget}>
            Reste {formatPoints(periodeSuivi.reste)} sur {formatPoints(periodeSuivi.prevu)}
          </Text>
        ) : null}
      </View>

      {store.programmes.items.some(p=>p.statut!=='termine')&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Affecter une opération à un programme" onPress={()=>navProgrammes.ouvrir(undefined,'operation')} style={{minHeight:44,padding:12}}><Text style={{fontSize:14,color:Colors.accent}}>Opération d’un programme ›</Text></TouchableOpacity>}
      <View style={styles.saisieBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
        <View style={styles.signeBtn}><Text style={{ color: Colors.accent, fontSize: 14, fontWeight: '500' }}>Dépense</Text></View>
        {onEntree ? <TouchableOpacity onPress={onEntree} accessibilityRole="button" accessibilityLabel="Déclarer une entrée" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}><Text style={{ color: Colors.inkSoft, fontSize: 14 }}>Entrée ↗</Text></TouchableOpacity> : null}
        </View>
        <View style={styles.montantWrap}>
          <Text style={styles.montantAffiche} numberOfLines={1} adjustsFontSizeToFit>
            <Text style={styles.curseur}>|</Text>{formatSaisie(saisie)}
          </Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dernières transactions</Text>

          <View style={styles.transCard}>
            <View style={styles.transHeaderRow}>
              <Text style={styles.transHeaderLabel}>Aujourd'hui</Text>
              <Text style={styles.transHeaderTotal}>{formatPoints(totalAujourdhui)}</Text>
            </View>

            {allTransactionsJour.length === 0 ? (
              <View style={{ paddingVertical: Spacing.sm }}>
                <Text style={{ color: Colors.gray400, fontSize: 12 }}>
                  Aucune transaction aujourd'hui.
                </Text>
              </View>
            ) : (
              <>
                {transactionsAffichees.map(t => renderTransaction(t))}
              </>
            )}

            {allTransactionsJour.length > 3 && (
              <TouchableOpacity style={styles.voirPlus} onPress={() => setShowAllTransactions(true)}>
                <Text style={styles.voirPlusText}>Voir plus &gt;</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.pillsGrid}>
            {raccourcisVisibles.map(r => {
              const negatif = r.montantHabituel < 0;
              const actif = selection?.libelle === r.libelle;
              const multiplicateur = actif ? selection!.taps : 0;
              return (
                <TouchableOpacity
                  key={r.libelle}
                  style={[styles.pill, actif && styles.pillActive]}
                  onPress={() => choisirRaccourci(r)}
                  activeOpacity={0.85}
                >
                  <View style={styles.pillTopRow}>
                    <Text style={styles.pillIcon}>{iconePourLibelle(r.libelle)}</Text>
                    <Text style={styles.pillLabel} numberOfLines={1}>{r.libelle}</Text>
                    {multiplicateur > 1 ? (
                      <View style={styles.pillBadge}>
                        <Text style={styles.pillBadgeTexte}>×{multiplicateur}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.pillMontant, negatif && { color: Colors.negative }]}>
                    {negatif ? '-' : ''}{Math.abs(r.montantHabituel).toLocaleString('fr-FR').replace(/\u202F|\u00A0/g, '.')}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity style={styles.pillSearch} onPress={() => setSearchOpen(true)} activeOpacity={0.85}>
              <Text style={styles.pillSearchIcon}>🔍</Text>
            </TouchableOpacity>

            {!showMore && raccourcisFiltres.length > 5 && (
              <TouchableOpacity style={styles.voirPlusPill} onPress={() => setShowMore(true)}>
                <Text style={styles.voirPlusPillText}>Voir {raccourcisFiltres.length - 5} de plus</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.keypad, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 8) }]}>
        <View style={styles.keypadRow}>
          <KeypadKey label="1" onPress={() => appendDigit('1')} />
          <KeypadKey label="2" onPress={() => appendDigit('2')} />
          <KeypadKey label="3" onPress={() => appendDigit('3')} />
          <KeypadKey label="—" onPress={backspace} variant="dark" />
        </View>
        <View style={styles.keypadRow}>
          <KeypadKey label="4" onPress={() => appendDigit('4')} />
          <KeypadKey label="5" onPress={() => appendDigit('5')} />
          <KeypadKey label="6" onPress={() => appendDigit('6')} />
          <KeypadKey label="Entrée" onPress={() => onEntree?.()} variant="dark" />
        </View>
        <View style={styles.keypadRow}>
          <KeypadKey label="7" onPress={() => appendDigit('7')} />
          <KeypadKey label="8" onPress={() => appendDigit('8')} />
          <KeypadKey label="9" onPress={() => appendDigit('9')} />
          <KeypadKey label="00" onPress={() => {}} variant="disabled" disabled />
        </View>
        <View style={styles.keypadRow}>
          <TouchableOpacity style={styles.suivantBtn} onPress={() => setSearchOpen(true)} activeOpacity={0.8}>
            <Text style={styles.suivantBtnText}>Suivant</Text>
          </TouchableOpacity>
          <KeypadKey label="0" onPress={() => appendDigit('0')} />
          <KeypadKey label="00" onPress={() => appendDigit('00')} />
          <TouchableOpacity style={styles.validerBtn} onPress={handleValider} activeOpacity={0.8}>
            <Text style={styles.validerBtnText}>Valider</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MODALE : Toutes les transactions */}
      <Modal
        visible={showAllTransactions}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAllTransactions(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.closeFloatingBtn}
            onPress={() => setShowAllTransactions(false)}
            activeOpacity={0.7}
          >
            <Text style={styles.closeFloatingIcon}>✕</Text>
          </TouchableOpacity>
          <View style={[styles.transactionsModal, { paddingBottom: Spacing.md + insets.bottom }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Toutes les transactions</Text>
            </View>

            <View style={styles.modalSubHeader}>
              <Text style={styles.modalDate}>Aujourd'hui</Text>
              <Text style={styles.modalTotal}>{formatPoints(totalAujourdhui)}</Text>
            </View>

            <ScrollView style={styles.modalList}>
              {allTransactionsJour.map(t => renderTransaction(t))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODALE : Recherche */}
      <Modal visible={searchOpen} animationType="slide" transparent onRequestClose={() => setSearchOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSearchOpen(false)}>
          <TouchableOpacity
            style={styles.closeFloatingBtn}
            onPress={() => setSearchOpen(false)}
            activeOpacity={0.7}
          >
            <Text style={styles.closeFloatingIcon}>✕</Text>
          </TouchableOpacity>
          <Pressable style={[styles.searchSheet, { paddingBottom: Spacing.md + insets.bottom }]} onPress={() => {}}>
            <Text style={styles.searchTitle}>Choisir un libellé</Text>
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Rechercher une dépense…"
              placeholderTextColor={Colors.gray400}
              style={styles.searchInput}
              autoFocus
            />
            <ScrollView style={{ maxHeight: 320 }}>
              {raccourcisFiltres.map(r => (
                <TouchableOpacity
                  key={r.libelle}
                  style={styles.searchResultRow}
                  onPress={() => {
                    choisirRaccourci(r);
                    setSearchOpen(false);
                    setSearchText('');
                  }}
                >
                  <Text style={styles.searchResultLabel}>{r.libelle}</Text>
                  <Text style={styles.searchResultAmount}>{formatMontant(r.montantHabituel)}</Text>
                </TouchableOpacity>
              ))}
              {searchText.trim() && !raccourcisFiltres.some(r => r.libelle.toLowerCase() === searchText.trim().toLowerCase()) && (
                <TouchableOpacity
                  style={[styles.searchResultRow, { borderStyle: 'dashed' }]}
                  onPress={() => {
                    setLibelleActif(searchText.trim());
                    setCategorieActive('Divers');
                    setChargeIdActif(undefined);
                    setSearchOpen(false);
                    setSearchText('');
                  }}
                >
                  <Text style={[styles.searchResultLabel, { color: Colors.accent }]}>
                    + Créer "{searchText.trim()}"
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <StudioAjustement
        visible={studioOuvert}
        onClose={() => setStudioOuvert(false)}
        chargeId={alerte.type === 'imprevu' ? alerte.chargeId : undefined}
      />

      {/* MODALE : Alerte Imprévu */}
      <Modal visible={alerte.type === 'imprevu'} transparent animationType="fade" onRequestClose={annulerAlerte}>
        <View style={styles.alertOverlay}>
          <TouchableOpacity
            style={styles.closeFloatingBtnAlert}
            onPress={annulerAlerte}
            activeOpacity={0.7}
          >
            <Text style={styles.closeFloatingIcon}>✕</Text>
          </TouchableOpacity>
          <View style={styles.alertCard}>
            <View style={{ alignItems: 'center' }}>
              <Icone nom="alerte" taille={34} couleur={Colors.caution} />
            </View>
            <Text style={styles.alertTitle}>Dépense imprévue</Text>
            {alerte.type === 'imprevu' && (
              <>
                <Text style={styles.alertBody}>
                  <Text style={{ fontWeight: '600' }}>{formatMontant(alerte.montant)}</Text> non prévu à cette
                  date, pour « {alerte.libelle} ».
                </Text>

                <View style={styles.capaciteBox}>
                  <Text style={styles.capaciteTitre}>SI VOUS CONFIRMEZ</Text>
                  <View style={styles.capaciteLigne}>
                    <Text style={styles.capaciteLabel}>Aujourd'hui</Text>
                    <Text style={styles.capaciteValeur}>
                      {alerte.capaciteAvant.statut === 'rupture'
                        ? `risque le ${formaterDate(alerte.capaciteAvant.date || '')}`
                        : alerte.capaciteAvant.statut === 'fragile'
                          ? 'marge fragile'
                          : 'vous tenez'}
                    </Text>
                  </View>
                  <View style={styles.capaciteLigne}>
                    <Text style={styles.capaciteLabel}>Après cette dépense</Text>
                    <Text
                      style={[
                        styles.capaciteValeur,
                        { color: alerte.capaciteApres.statut === 'rupture' ? Colors.negative : Colors.positive },
                      ]}
                    >
                      {alerte.capaciteApres.statut === 'rupture'
                        ? `risque le ${formaterDate(alerte.capaciteApres.date || '')}`
                        : alerte.capaciteApres.statut === 'fragile'
                          ? 'marge fragile'
                          : 'vous tenez'}
                    </Text>
                  </View>
                  {alerte.capaciteApres.manque > 0 ? (
                    <Text style={styles.capaciteManque}>
                      Manque prévu : {formatMontant(alerte.capaciteApres.manque)}
                    </Text>
                  ) : null}
                  <Text style={styles.capaciteNote}>
                    Indice de sécurité : {alerte.isfAvant >= 0 ? '+' : ''}
                    {alerte.isfAvant}% → {alerte.isfApres >= 0 ? '+' : ''}
                    {alerte.isfApres}%
                  </Text>
                </View>

                <TouchableOpacity onPress={() => setStudioOuvert(true)} style={styles.studioBtn}>
                  <Text style={styles.studioBtnTexte}>Tester un ajustement</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.qualifBlock}>
              <Text style={styles.qualifTitre}>QUE FAIRE DE CETTE DÉPENSE ?</Text>

              <TouchableOpacity style={styles.qualifChoix} onPress={declarerPrevueOubliee}>
                <Text style={styles.qualifChoixTitre}>Elle était prévue</Text>
                <Text style={styles.qualifChoixSous}>
                  Je l'avais simplement oubliée — elle ne compte pas comme imprévue.
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.qualifChoix} onPress={confirmerImprevu}>
                <Text style={styles.qualifChoixTitre}>C'est bien un imprévu</Text>
                <Text style={styles.qualifChoixSous}>
                  Enregistrée aujourd'hui, elle affecte votre solde.
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.qualifChoix}
                onPress={() => setPlanifierOuvert(!planifierOuvert)}
              >
                <Text style={styles.qualifChoixTitre}>Je la planifie plus tard</Text>
                <Text style={styles.qualifChoixSous}>
                  Rien n'est débité aujourd'hui : elle entre dans le plan à la date choisie.
                </Text>
              </TouchableOpacity>

              {planifierOuvert ? (
                <View style={styles.planifDates}>
                  {[
                    { label: 'Demain', jours: 1 },
                    { label: 'Dans 7 jours', jours: 7 },
                    { label: 'Dans 30 jours', jours: 30 },
                  ].map((option) => (
                    <TouchableOpacity
                      key={option.jours}
                      style={styles.planifChip}
                      onPress={() => planifierPlusTard(option.jours)}
                    >
                      <Text style={styles.planifChipTexte}>{option.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.alertActionsRow}>
              <TouchableOpacity style={styles.alertBtnCancel} onPress={annulerAlerte}>
                <Text style={styles.alertBtnCancelText}>Annuler</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODALE : Alerte Montant Supérieur */}
      <Modal visible={alerte.type === 'superieure'} transparent animationType="fade" onRequestClose={annulerAlerte}>
        <View style={styles.alertOverlay}>
          <TouchableOpacity
            style={styles.closeFloatingBtnAlert}
            onPress={annulerAlerte}
            activeOpacity={0.7}
          >
            <Text style={styles.closeFloatingIcon}>✕</Text>
          </TouchableOpacity>
          <View style={styles.alertCard}>
            <Text style={styles.alertIcon}>⚠️</Text>
            <Text style={styles.alertTitleSmall}>Dépense supérieure habituelle</Text>
            {alerte.type === 'superieure' && (
              <>
                <Text style={styles.alertBody}>
                  Vous avez saisi une dépense de{' '}
                  <Text style={{ fontWeight: '600' }}>{formatMontant(alerte.montant)}</Text> pour{' '}
                  <Text style={{ fontWeight: '600' }}>
                    {alerte.libelle}{alerte.categorie ? ` - ${alerte.categorie}` : ''}
                  </Text>
                  , alors que le montant habituel est de{' '}
                  <Text style={{ fontWeight: '600' }}>{formatMontant(alerte.montantHabituel)}</Text>.
                </Text>

                <View style={styles.choiceRow}>
                  <View style={styles.radioOuter} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choiceTitle}>Un paiement par avance</Text>
                    <Text style={styles.choiceSub}>Les prochaines échéances ne seront pas payées</Text>
                  </View>
                </View>

                <View style={styles.choiceRow}>
                  <View style={[styles.radioOuter, styles.radioOuterActive]}>
                    <View style={styles.radioInner} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choiceTitle}>Une dépense <Text style={{ color: Colors.danger }}>exceptionnelle</Text></Text>
                    <Text style={styles.choiceSub}>Le surplus sera considéré comme imprévu</Text>
                  </View>
                </View>

                <Text style={styles.alertFootnote}>
                  Si vous choisissez "Dépense exceptionnelle", votre ISF diminuera et votre solde s'épuisera plus tôt.
                </Text>
              </>
            )}

            <View style={styles.alertActionsRow}>
              <TouchableOpacity style={styles.alertBtnCancel} onPress={annulerAlerte}>
                <Text style={styles.alertBtnCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.alertBtnAvance} onPress={choisirPaiementAvance}>
                <Text style={styles.alertBtnConfirmText}>Paiement par avance</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.alertBtnExcept} onPress={choisirDepenseExceptionnelle}>
                <Text style={styles.alertBtnConfirmText}>Dépense exceptionnelle</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODALE : Alerte Montant Inférieur */}
      <Modal visible={alerte.type === 'inferieure'} transparent animationType="fade" onRequestClose={annulerAlerte}>
        <View style={styles.alertOverlay}>
          <TouchableOpacity
            style={styles.closeFloatingBtnAlert}
            onPress={annulerAlerte}
            activeOpacity={0.7}
          >
            <Text style={styles.closeFloatingIcon}>✕</Text>
          </TouchableOpacity>
          <View style={styles.alertCard}>
            <View style={{ alignItems: 'center' }}>
              <Icone nom="succes" taille={34} couleur="#15803D" />
            </View>
            <Text style={[styles.alertTitleSmall, { color: Colors.positive }]}>Dépense inférieure habituelle</Text>
            {alerte.type === 'inferieure' && (
              <>
                <Text style={styles.alertBody}>
                  Vous avez saisi{' '}
                  <Text style={{ fontWeight: '600' }}>{formatMontant(alerte.montant)}</Text> pour{' '}
                  <Text style={{ fontWeight: '600' }}>
                    {alerte.libelle}{alerte.categorie ? ` - ${alerte.categorie}` : ''}
                  </Text>
                  , alors que le montant habituel est de{' '}
                  <Text style={{ fontWeight: '600' }}>{formatMontant(alerte.montantHabituel)}</Text>.
                </Text>

                <View style={styles.choiceRow}>
                  <View style={styles.radioOuter} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choiceTitle}>Un paiement partiel</Text>
                    <Text style={styles.choiceSub}>
                      Le reste ({formatMontant(alerte.montantHabituel - alerte.montant)}) sera payé plus tard —
                      enregistré automatiquement dans les engagements
                    </Text>
                  </View>
                </View>

                <View style={styles.choiceRow}>
                  <View style={[styles.radioOuter, styles.radioOuterActive]}>
                    <View style={styles.radioInner} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choiceTitle}>
                      Une dépense <Text style={{ color: Colors.positive }}>exceptionnelle</Text>
                    </Text>
                    <Text style={styles.choiceSub}>Vous avez économisé sur cette dépense</Text>
                  </View>
                </View>

                <Text style={styles.alertFootnote}>
                  Votre indice de sécurité passerait de {alerte.isfAvant >= 0 ? '+' : ''}
                  {alerte.isfAvant}% à {alerte.isfApres >= 0 ? '+' : ''}
                  {alerte.isfApres}%, et votre solde s'étendrait jusqu'au {alerte.jdApresLabel}.
                </Text>
              </>
            )}

            <View style={styles.alertActionsRow}>
              <TouchableOpacity style={styles.alertBtnCancel} onPress={annulerAlerte}>
                <Text style={styles.alertBtnCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.alertBtnAvance} onPress={choisirPaiementPartiel}>
                <Text style={styles.alertBtnConfirmText}>Paiement partiel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.alertBtnAvance, { backgroundColor: Colors.positiveSoft }]}
                onPress={choisirEconomie}
              >
                <Text style={styles.alertBtnConfirmText}>Économie</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.lienNeutre} onPress={annulerAlerte}>
              <Text style={styles.lienNeutreTexte}>Annuler et revenir à la saisie</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function KeypadKey({
  label, onPress, variant = 'default', disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'dark' | 'disabled';
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        keypadStyles.key,
        variant === 'dark' && keypadStyles.keyDark,
        variant === 'disabled' && keypadStyles.keyDisabled,
      ]}
    >
      <Text style={[
        keypadStyles.keyText,
        label.length > 2 && { fontSize: 14 },
        variant === 'dark' && keypadStyles.keyTextDark,
        variant === 'disabled' && keypadStyles.keyTextDisabled,
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.card },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 10 : 14,
    paddingBottom: 12,
    marginTop: 4,
    backgroundColor: Colors.card,
  },
  isf: { fontSize: 15, fontWeight: '600', color: Colors.accent },
  solde: { fontSize: 19, fontWeight: '600', color: Colors.ink },
  jd: { fontSize: 15, fontWeight: '600', color: Colors.accent },

  capaciteBox: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: 10,
    gap: 4,
    marginTop: 6,
  },
  capaciteTitre: { fontSize: 12, letterSpacing: 1, fontWeight: '600', color: Colors.accent },
  capaciteLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  capaciteLabel: { fontSize: 13, color: Colors.accent },
  capaciteValeur: { fontSize: 13, fontWeight: '600', color: Colors.ink },
  capaciteManque: { fontSize: 12, fontWeight: '600', color: Colors.negative, marginTop: 2 },
  capaciteNote: { fontSize: 12, color: Colors.accent },
  pisteLien: { fontSize: 13, fontWeight: '600', color: Colors.accent, marginTop: 8 },
  pisteBox: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: 10,
    padding: 10,
    marginTop: 6,
  },
  pisteTexte: { fontSize: 12, color: Colors.accent, lineHeight: 18 },

  studioBtn: {
    alignSelf: 'center',
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: Colors.card,
  },
  studioBtnTexte: { fontSize: 12.5, fontWeight: '600', color: Colors.accent },
  pillActive: { borderColor: Colors.hairline, borderWidth: 1.5, backgroundColor: Colors.card },
  pillBadge: {
    marginLeft: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: Colors.accentSoft,
  },
  pillBadgeTexte: { fontSize: 12, fontWeight: '600', color: Colors.white },
  lienNeutre: { alignSelf: 'center', marginTop: 10, paddingHorizontal: 8 },
  lienNeutreTexte: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkMuted,
    textAlign: 'center',
  },
  lienSecondaireTexte: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accent,
    textAlign: 'center',
    lineHeight: 18,
  },

  qualifBlock: { width: '100%', gap: 6, marginTop: 4 },  qualifTitre: { fontSize: 12, letterSpacing: 1.1, fontWeight: '600', color: Colors.accent, marginBottom: 2 },
  qualifChoix: {
    borderWidth: 1,
    borderColor: Colors.hairline,
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 11,
    backgroundColor: Colors.card,
  },
  qualifChoixTitre: { fontSize: 13.5, fontWeight: '600', color: Colors.ink },
  qualifChoixSous: { fontSize: 12, color: Colors.accent, marginTop: 1, lineHeight: 18 },
  planifDates: { flexDirection: 'row', gap: 6, marginTop: 2 },
  planifChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  planifChipTexte: { fontSize: 12, fontWeight: '600', color: Colors.accent },

  periodeBar: {    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingBottom: 8,
    backgroundColor: Colors.card,
  },
  periodePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.gray100,
  },
  periodePillActive: { backgroundColor: Colors.accent },
  periodeTexte: { fontSize: 12, fontWeight: '600', color: Colors.gray600 },
  periodeTexteActive: { color: Colors.dark },
  periodeBudget: { flex: 1, textAlign: 'right', fontSize: 12, color: Colors.gray500 },

  saisieBar: {
    backgroundColor: Colors.accentSoft,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
  },
  signeBtn: {
    minWidth: 68,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signeBar: {
    width: 18,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 2,
  },
  montantWrap: { width: '100%', alignItems: 'center', paddingBottom: 4 },
  montantAffiche: {
    color: Colors.white,
    fontSize: 32,
    fontWeight: '300',
    letterSpacing: 0.3,
  },
  curseur: { color: 'rgba(255,255,255,0.5)', fontWeight: '300' },

  section: { paddingHorizontal: Spacing.md, marginTop: Spacing.md },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: Colors.accent, marginBottom: 10 },

  transCard: {
    backgroundColor: Colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 6,
  },
  transHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 6,
    marginBottom: 1,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  transHeaderLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink
  },
  transHeaderTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink
  },

  transRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  transLibelleLine: {
    fontSize: 12,
    flexDirection: 'row',
  },
  transHeure: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink
  },
  transLibelle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink
  },
  badgeImprevu: {
    fontSize: 12,
    color: Colors.negative,
  },
  transCategorie: {
    fontSize: 12,
    color: Colors.inkSoft,
    marginTop: 0,
    marginLeft: 4,
  },
  transMontant: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink
  },
  transSoldeLine: {
    fontSize: 12,
    marginTop: 0,
    flexDirection: 'row',
  },
  transSoldeLabel: {
    color: Colors.inkSoft,
    fontWeight: '600',
    fontSize: 12,
  },
  transSoldeValeur: {
    fontWeight: '600',
    fontSize: 12,
  },

  voirPlus: {
    alignItems: 'flex-end',
    paddingTop: 4,
    paddingBottom: 1
  },
  voirPlusText: {
    color: Colors.accent,
    fontWeight: '600',
    fontSize: 12
  },

  pillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  pill: {
    width: '31%',
    backgroundColor: Colors.accentSoft,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'column',
  },
  pillTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pillIcon: {
    fontSize: 16,
  },
  pillLabel: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 13,
    textAlign: 'center',
  },
  pillMontant: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    fontSize: 14,
    marginTop: 2,
    textAlign: 'center',
  },
  pillSearch: {
    width: '31%',
    minHeight: 60,
    borderRadius: 10,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillSearchIcon: { fontSize: 20, color: Colors.inkSoft },
  voirPlusPill: {
    width: '100%',
    paddingVertical: 8,
    alignItems: 'center',
  },
  voirPlusPillText: { color: Colors.accent, fontWeight: '600', fontSize: 14 },

  keypad: {
    backgroundColor: Colors.card,
    paddingHorizontal: 8,
    paddingVertical: 6,
    paddingTop: 6,
    gap: 2,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: 4,
  },

  suivantBtn: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 6,
    paddingVertical: 6,
    marginHorizontal: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suivantBtnText: {
    color: Colors.accent,
    fontWeight: '600',
    fontSize: 14,
  },
  validerBtn: {
    flex: 1,
    backgroundColor: Colors.accentSoft,
    borderRadius: 6,
    paddingVertical: 6,
    marginHorizontal: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  validerBtnText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },

  transactionsModal: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.md,
    maxHeight: '80%',
    marginTop: 'auto',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.black,
  },
  modalClose: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.gray500,
    padding: 2,
  },
  modalSubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  modalDate: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink,
  },
  modalTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.ink,
  },
  modalList: {
    flex: 1,
    marginTop: Spacing.xs,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end'
  },
  searchSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.md,
    maxHeight: '70%',
  },
  searchTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.black, marginBottom: Spacing.sm },
  searchInput: {
    borderWidth: 1, borderColor: Colors.gray200, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    fontSize: Typography.base, marginBottom: Spacing.sm,
  },
  searchResultRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  searchResultLabel: { fontSize: Typography.base, color: Colors.black, fontWeight: '600' },
  searchResultAmount: { fontSize: Typography.base, color: Colors.gray500, fontWeight: '600' },

  alertOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center',
    padding: Spacing.lg,
  },
  alertCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  alertIcon: { fontSize: 36, marginBottom: Spacing.sm },
  alertTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.accent, marginBottom: Spacing.md, textAlign: 'center' },
  alertTitleSmall: { fontSize: Typography.base, fontWeight: '600', color: Colors.accent, marginBottom: Spacing.md, textAlign: 'center' },
  alertBody: { fontSize: Typography.sm, color: Colors.gray700, textAlign: 'center', lineHeight: 20, marginBottom: Spacing.md },
  alertJdBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.gray100, borderRadius: Radius.md,
    padding: Spacing.sm, width: '100%', marginBottom: Spacing.md,
  },
  alertJdIcon: { fontSize: 18 },
  alertJdText: { fontSize: Typography.sm, color: Colors.gray700, flex: 1 },

  choiceRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    width: '100%', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  radioOuter: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: Colors.gray300,
    marginTop: 2,
  },
  radioOuterActive: { borderColor: Colors.hairline, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.accentSoft },
  choiceTitle: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  choiceSub: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 1 },
  alertFootnote: { fontSize: Typography.xs, color: Colors.gray500, textAlign: 'center', marginTop: Spacing.sm, lineHeight: 18 },

  alertActionsRow: { flexDirection: 'row', gap: 8, marginTop: Spacing.md, width: '100%' },
  alertBtnCancel: {
    flex: 1, backgroundColor: Colors.gray100, borderRadius: Radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  alertBtnCancelText: { color: Colors.gray600, fontWeight: '600', fontSize: Typography.sm },
  alertBtnConfirm: {
    flex: 1, backgroundColor: Colors.accentSoft, borderRadius: Radius.md,
    paddingVertical: 12, alignItems: 'center',
  },
  alertBtnConfirmText: { color: Colors.white, fontWeight: '600', fontSize: Typography.sm, textAlign: 'center' },
  alertBtnAvance: {
    flex: 1, backgroundColor: Colors.success, borderRadius: Radius.md,
    paddingVertical: 12, alignItems: 'center', paddingHorizontal: 4,
  },
  alertBtnExcept: {
    flex: 1, backgroundColor: Colors.danger, borderRadius: Radius.md,
    paddingVertical: 12, alignItems: 'center', paddingHorizontal: 4,
  },

  // Boutons flottants pour fermer les modales
  closeFloatingBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowColor: Colors.darkSoft,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  closeFloatingBtnAlert: {
    position: 'absolute',
    top: 24,
    right: 24,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowColor: Colors.darkSoft,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  closeFloatingIcon: {
    fontSize: 24,
    color: Colors.white,
    fontWeight: '600',
  },
});

const keypadStyles = StyleSheet.create({
  key: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 5,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    marginHorizontal: 1,
  },
  keyDark: { backgroundColor: Colors.card },
  keyDisabled: { backgroundColor: Colors.card },
  keyText: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.ink
  },
  keyTextDark: {
    fontSize: 16,
    fontWeight: '400',
    color: Colors.accent
  },
  keyTextDisabled: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.inkSoft
  },
});
