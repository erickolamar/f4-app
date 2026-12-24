import {montantLisible} from '../domain/montants';
import type { ProgrammesState } from '../programmes/types';
/**
 * Adaptateur historique.
 *
 * Ce module était le premier moteur de calcul du projet. Il ne calcule plus
 * rien lui-même : tout est délégué au moteur unique `src/domain/diagnostic.ts`.
 * Les écrans Analyse et Ajustement continuent donc de fonctionner à l'identique,
 * mais avec des chiffres cohérents avec le parcours (tranches, exceptions,
 * exclusions, échéances, investissements, épargne régulière, dateEffet).
 */
import type {
  Charge,
  EntreeFinanciere,
  Engagement,
  Besoin,
  Investissement,
} from '../store/useAppStore';
import { construireDiagnostic } from '../domain/diagnostic';
import type {AppStore} from '../store/useAppStore';
import {donneesDiagnostic} from '../domain/resultats';
import {jourISO} from '../programmes/finance';

export interface JourProjection {
  date: Date;
  dateStr: string;
  entrees: number;
  sorties: number;
  solde: number;
  details: { libelle: string; montant: number; type: 'entree' | 'charge' | 'engagement' }[];
}

export interface PeriodesDifficiles {
  debut: string;
  fin: string;
  jours: number;
  montantNecessaire: number;
}

/** Total d'une charge sur un intervalle, tranches/exclusions/échéances incluses. */
export function montantChargePeriode(charge: Charge, debut: Date, fin: Date,contexte?:AppStore): number {
  if(contexte){const data=donneesDiagnostic(contexte,jourISO(debut),jourISO(fin));return construireDiagnostic({...data,charges:data.charges.filter(c=>c.id===charge.id),entrees:[],engagements:[],besoins:[],investissements:[],epargnesRegulieres:[]},debut,fin).totalSorties;}
  return construireDiagnostic(
    {
      charges: [charge],
      entrees: [],
      engagements: [],
      besoins: [],
      soldeInitial: 0,
    },
    debut,
    fin,
  ).totalSorties;
}

/** Total d'une entrée sur un intervalle. */
export function montantEntreePeriode(entree: EntreeFinanciere, debut: Date, fin: Date): number {
  return construireDiagnostic(
    {
      charges: [],
      entrees: [entree],
      engagements: [],
      besoins: [],
      soldeInitial: 0,
    },
    debut,
    fin,
  ).totalEntrees;
}

export function genererProjection(
  debut: Date,
  fin: Date,
  soldeInitial: number,
  charges: Charge[],
  entrees: EntreeFinanciere[],
  engagements: Engagement[],
  besoins: Besoin[] = [],
  investissements: Investissement[] = [],
  programmes?: ProgrammesState,
  contexte?:AppStore,
): JourProjection[] {
  const diagnostic = construireDiagnostic(
    contexte?donneesDiagnostic(contexte,jourISO(debut),jourISO(fin)):{ charges, entrees, engagements, besoins, investissements, soldeInitial, programmes },
    debut,
    fin,
  );

  return diagnostic.serie.map((jour) => ({
    date: jour.date,
    dateStr: jour.iso,
    entrees: jour.entrees,
    sorties: jour.sorties,
    solde: jour.solde,
    details: jour.details
      .filter((detail) => detail.type !== 'investissement' && detail.type !== 'epargne')
      .map((detail) => ({
        libelle: detail.libelle,
        montant: detail.montant,
        type:
          detail.type === 'entree'
            ? ('entree' as const)
            : detail.type === 'engagement'
              ? ('engagement' as const)
              : ('charge' as const),
      })),
  }));
}

export function detecterPeriodesDifficiles(projection: JourProjection[]): PeriodesDifficiles[] {
  const periodes: PeriodesDifficiles[] = [];
  let enDifficulte = false;
  let debutDifficulte = '';
  let montantMin = 0;

  for (const jour of projection) {
    if (jour.solde < 0 && !enDifficulte) {
      enDifficulte = true;
      debutDifficulte = jour.dateStr;
      montantMin = jour.solde;
    } else if (jour.solde < 0 && enDifficulte) {
      montantMin = Math.min(montantMin, jour.solde);
    } else if (jour.solde >= 0 && enDifficulte) {
      enDifficulte = false;
      periodes.push({
        debut: debutDifficulte,
        fin: projection[projection.indexOf(jour) - 1].dateStr,
        jours: projection.filter((j) => j.dateStr >= debutDifficulte && j.dateStr < jour.dateStr).length,
        montantNecessaire: Math.abs(montantMin),
      });
      montantMin = 0;
    }
  }

  if (enDifficulte && projection.length > 0) {
    const dernier = projection[projection.length - 1];
    periodes.push({
      debut: debutDifficulte,
      fin: dernier.dateStr,
      jours: projection.filter((j) => j.dateStr >= debutDifficulte).length,
      montantNecessaire: Math.abs(montantMin),
    });
  }

  return periodes;
}

/** Marge conservée entre entrées et sorties, bornée à [−100, 100]. */
export function calculerISF(totalEntrees: number, totalSorties: number): number {
  if (totalEntrees === 0) return totalSorties > 0 ? -100 : 0;
  return Math.max(-100, Math.min(100, ((totalEntrees - totalSorties) / totalEntrees) * 100));
}

export function statutISF(isf: number): 'bon' | 'faible' | 'insuffisant' {
  if (isf >= 20) return 'bon';
  if (isf >= 0) return 'faible';
  return 'insuffisant';
}

export function formatMontant(n: number): string {
  return `${montantLisible(n)} FCFA`;
}

export function getDatesForPeriode(
  periodeValeur: number,
  periodeUnite: 'mois' | 'jours' | 'ans',
): { debut: Date; fin: Date } {
  const debut = new Date();
  debut.setHours(0, 0, 0, 0);
  const fin = new Date(debut);
  if (periodeUnite === 'jours') fin.setDate(fin.getDate() + periodeValeur - 1);
  else if (periodeUnite === 'mois') fin.setMonth(fin.getMonth() + periodeValeur, fin.getDate() - 1);
  else fin.setFullYear(fin.getFullYear() + periodeValeur, fin.getMonth(), fin.getDate() - 1);
  return { debut, fin };
}
