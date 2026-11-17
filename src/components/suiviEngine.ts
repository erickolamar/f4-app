// ─────────────────────────────────────────────────────────────
// suiviEngine.ts
// Moteur de calcul pour l'écran Suivi (saisie rapide + ISF + JD)
// ─────────────────────────────────────────────────────────────
//
// Ce module ne remplace pas useAppStore : il consomme les données
// déjà présentes dans le store (charges, validations, soldeActuel,
// périodeAnalyse / onboardingData) pour produire les métriques
// affichées par le nouvel écran de Suivi (ISF, JD, transactions du
// jour, raccourcis, seuils "dépense habituelle").
//
// Toute la logique est centralisée ici pour rester testable et
// indépendante du JSX de l'écran.

import { format, parseISO, differenceInCalendarDays, subDays, isWithinInterval } from 'date-fns';
import type { Charge, ValidationSuivi } from '../store/useAppStore';

// ⚠️ IMPORTANT — champ requis non présent dans le store d'origine :
// `ValidationSuivi` doit être étendu avec un champ `heure?: string` (format 'HH:mm'),
// rempli au moment de `addValidation` via `format(new Date(), 'HH:mm')`.
// Sans ce champ, l'heure affichée dans la liste "Dernières transactions"
// retombe sur '--:--'. Voir le patch fourni en commentaire dans SuiviScreen.tsx.

// ── Types exposés à l'écran ─────────────────────────────────

export interface TransactionJour {
  id: string;
  heure: string;        // 'HH:mm'
  libelle: string;
  categorie?: string;
  montant: number;      // toujours positif ; le sens (dépense) est implicite ici
  soldeApres: number;    // solde cumulé APRÈS cette transaction (delta vs solde de référence du jour)
  imprevu: boolean;
}

export interface RaccourciCategorie {
  libelle: string;
  categorie?: string;
  montantHabituel: number; // moyenne des montants validés historiques, ou montant prévu si jamais validé
  chargeId?: string;
}

export interface InfoJourDisette {
  joursRestants: number | null; // null si pas calculable (pas assez de données / dépenses nulles)
  date: Date | null;
  label: string; // ex: "JD1 : 14 juillet" ou "JD12"
}

export interface AlerteDepense {
  type: 'imprevu' | 'superieure' | null;
  // pour 'imprevu'
  isfApres?: number;
  isfAvant?: number;
  nouvelleDateJD?: InfoJourDisette;
  // pour 'superieure'
  montantHabituel?: number;
  libelle?: string;
  categorie?: string;
}

// ── Helpers ──────────────────────────────────────────────────

const toISODate = (d: Date) => format(d, 'yyyy-MM-dd');

function isApplicableToday(
  charge: Charge,
  todayDate: Date,
  today: string,
): boolean {
  const dow = todayDate.getDay();
  if (charge.periode === 'Tous les jours') return true;
  if (charge.periode === 'Lun-Ven') return dow >= 1 && dow <= 5;
  if (charge.periode === 'Sam-Dim') return dow === 0 || dow === 6;
  if (charge.periode === 'Mensuel') return charge.jourDuMois === todayDate.getDate();
  if (charge.periode === 'Ponctuel') return charge.dateSpecifique === today;
  return false;
}

// ── ISF : Indice de Santé Financière ────────────────────────
// % d'écart entre dépenses prévues cumulées et dépenses réelles cumulées
// depuis le début de la période d'analyse jusqu'à aujourd'hui inclus.
// Positif = on dépense moins que prévu (bon signe). Négatif = on dépasse.
export function calculerISF(params: {
  charges: Charge[];
  validations: ValidationSuivi[];
  dateDebutPeriode: Date;
  today: Date;
}): number {
  const { charges, validations, dateDebutPeriode, today } = params;

  const nbJours = Math.max(1, differenceInCalendarDays(today, dateDebutPeriode) + 1);

  let totalPrevu = 0;
  for (let i = 0; i < nbJours; i++) {
    const d = subDays(today, nbJours - 1 - i);
    const dISO = toISODate(d);
    for (const c of charges) {
      if (isApplicableToday(c, d, dISO)) totalPrevu += c.montant;
    }
  }

  const debutISO = toISODate(dateDebutPeriode);
  const finISO = toISODate(today);
  const totalReel = validations
    .filter(v => v.date >= debutISO && v.date <= finISO)
    .reduce((a, v) => a + v.montantReel, 0);

  if (totalPrevu <= 0) return 0;
  const isf = ((totalPrevu - totalReel) / totalPrevu) * 100;
  return Math.round(isf);
}

// ── JD : Jour de Disette (projection d'épuisement du solde) ──
// solde actuel / moyenne des dépenses des 7 derniers jours
export function calculerJourDisette(params: {
  soldeActuel: number;
  validations: ValidationSuivi[];
  today: Date;
  fenetreJours?: number;
}): InfoJourDisette {
  const { soldeActuel, validations, today, fenetreJours = 7 } = params;

  const debut = subDays(today, fenetreJours - 1);
  const totalFenetre = validations
    .filter(v => {
      const d = parseISO(v.date);
      return isWithinInterval(d, { start: debut, end: today });
    })
    .reduce((a, v) => a + v.montantReel, 0);

  const moyenneJour = totalFenetre / fenetreJours;

  if (moyenneJour <= 0 || soldeActuel <= 0) {
    return { joursRestants: null, date: null, label: 'JD : —' };
  }

  const joursRestants = Math.floor(soldeActuel / moyenneJour);
  const dateEpuisement = subDays(today, -joursRestants); // équivalent à addDays
  const label = `JD${joursRestants <= 0 ? 0 : Math.min(joursRestants, 1)} : ${format(dateEpuisement, 'd MMMM')}`;

  return { joursRestants, date: dateEpuisement, label };
}

// ── Raccourcis de catégories (dérivés des charges existantes) ─
export function getRaccourcis(params: {
  charges: Charge[];
  validations: ValidationSuivi[];
  maxItems?: number;
}): RaccourciCategorie[] {
  const { charges, validations, maxItems = 6 } = params;

  const map = new Map<string, RaccourciCategorie>();

  for (const c of charges) {
    if (!map.has(c.libelle)) {
      map.set(c.libelle, {
        libelle: c.libelle,
        categorie: c.categorie,
        montantHabituel: c.montant,
        chargeId: c.id,
      });
    }
  }

  // Affiner avec la moyenne réelle si on a un historique de validations
  const parLibelle = new Map<string, { total: number; count: number }>();
  for (const v of validations) {
    if (!parLibelle.has(v.libelle)) parLibelle.set(v.libelle, { total: 0, count: 0 });
    const e = parLibelle.get(v.libelle)!;
    e.total += v.montantReel;
    e.count += 1;
  }
  for (const [libelle, agg] of parLibelle) {
    if (agg.count >= 2) {
      const existant = map.get(libelle);
      const moyenne = Math.round(agg.total / agg.count);
      if (existant) {
        existant.montantHabituel = moyenne;
      } else {
        map.set(libelle, { libelle, montantHabituel: moyenne });
      }
    }
  }

  return Array.from(map.values()).slice(0, maxItems);
}

// ── Montant habituel pour un libellé donné (seuil "dépense supérieure") ─
export function getMontantHabituel(params: {
  libelle: string;
  charges: Charge[];
  validations: ValidationSuivi[];
}): number {
  const { libelle, charges, validations } = params;

  const historique = validations.filter(v => v.libelle === libelle && !v.imprévu);
  if (historique.length >= 2) {
    const total = historique.reduce((a, v) => a + v.montantReel, 0);
    return Math.round(total / historique.length);
  }

  const charge = charges.find(c => c.libelle === libelle);
  if (charge) return charge.montant;

  return 0;
}

// ── Détection : la dépense est-elle un imprévu ? ─────────────
// Imprévu = ne correspond à aucune charge planifiée applicable aujourd'hui
export function estImprevu(params: {
  libelle: string;
  charges: Charge[];
  today: Date;
}): boolean {
  const { libelle, charges, today } = params;
  const todayISO = toISODate(today);
  return !charges.some(c => c.libelle === libelle && isApplicableToday(c, today, todayISO));
}

// ── Détection : dépense supérieure à l'habituel (seuil ×1.5) ─
export function estDepenseSuperieure(montant: number, montantHabituel: number): boolean {
  if (montantHabituel <= 0) return false;
  return montant > montantHabituel * 1.5;
}

// ── Construction de la liste de transactions du jour (avec solde courant) ─
export function construireTransactionsJour(params: {
  validations: ValidationSuivi[];
  today: string;
  soldeDebutJour: number;
  heuresParId?: Record<string, string>; // si tu stockes une heure ailleurs, sinon fallback
}): TransactionJour[] {
  const { validations, today, soldeDebutJour, heuresParId } = params;

  const duJour = validations.filter(v => v.date === today);

  // Le solde "Aujourd'hui" affiché en maquette part de 0 et décroît à chaque dépense :
  // chaque transaction affiche le delta cumulé depuis le début de la journée.
  let cumul = 0;
  const out: TransactionJour[] = [];
  for (const v of duJour) {
    cumul += v.montantReel;
    out.push({
      id: v.id,
      heure: heuresParId?.[v.id] ?? '--:--',
      libelle: v.libelle,
      categorie: undefined,
      montant: v.montantReel,
      soldeApres: -cumul, // négatif = ce qui a été consommé sur le budget du jour
      imprevu: v.imprévu,
    });
  }
  return out.reverse(); // plus récent en premier, comme la maquette
}
