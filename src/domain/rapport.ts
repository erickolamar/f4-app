/**
 * Rapport de respect du planning sur une période (jour, semaine, mois).
 *
 * Compare ce qui était prévu (le plan) à ce qui a été réellement enregistré,
 * distingue les imprévus et mesure l'écart.
 */
import type { Besoin, Charge, Engagement, ValidationSuivi } from '../store/useAppStore';
import { bornesPeriode, depensesPrevues, type PeriodeVue } from './periode';

export interface LigneRapport {
  libelle: string;
  prevu: number;
  reel: number;
}

export interface RapportPeriode {
  debutISO: string;
  finISO: string;
  prevu: number;
  reel: number;
  ecart: number;
  tauxRespect: number;
  nbImprevus: number;
  montantImprevus: number;
  lignes: LigneRapport[];
}

const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function construireRapport(
  charges: Charge[],
  validations: ValidationSuivi[],
  engagements: Engagement[],
  besoins: Besoin[],
  vue: PeriodeVue,
  reference = new Date(),
): RapportPeriode {
  const { debut, fin } = bornesPeriode(vue, reference);
  const debutISO = iso(debut);
  const finISO = iso(fin);

  const prevuPeriode = depensesPrevues(charges, engagements, besoins, vue, reference);

  const validationsPeriode = validations.filter(
    (validation) => validation.date >= debutISO && validation.date <= finISO,
  );

  const reel = validationsPeriode.reduce((somme, validation) => somme + validation.montantReel, 0);
  const imprévus = validationsPeriode.filter((validation) => validation.imprévu === true);
  const montantImprevus = imprévus.reduce((somme, validation) => somme + validation.montantReel, 0);

  // Regroupement par libellé : prévu (plan) vs réel (validations)
  const parLibelle = new Map<string, LigneRapport>();
  for (const item of prevuPeriode.items) {
    const cle = item.libelle.toLowerCase();
    const ligne = parLibelle.get(cle) ?? { libelle: item.libelle, prevu: 0, reel: 0 };
    ligne.prevu += item.montant;
    parLibelle.set(cle, ligne);
  }
  for (const validation of validationsPeriode) {
    const cle = validation.libelle.toLowerCase();
    const ligne = parLibelle.get(cle) ?? { libelle: validation.libelle, prevu: 0, reel: 0 };
    ligne.reel += validation.montantReel;
    parLibelle.set(cle, ligne);
  }

  const lignes = [...parLibelle.values()].sort(
    (a, b) => Math.abs(b.reel - b.prevu) - Math.abs(a.reel - a.prevu),
  );

  const prevu = prevuPeriode.total;
  const base = Math.max(prevu, reel, 1);
  const tauxRespect = prevu === 0 ? (reel === 0 ? 100 : 0) : Math.max(0, Math.round((1 - Math.abs(reel - prevu) / base) * 100));

  return {
    debutISO,
    finISO,
    prevu,
    reel,
    ecart: reel - prevu,
    tauxRespect,
    nbImprevus: imprévus.length,
    montantImprevus,
    lignes,
  };
}
