import {preparerProjectionProgrammes,budgetProgramme,validationsConsommation} from '../programmes/finance';
import type { ProgrammesState } from '../programmes/types';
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
  programmes?: ProgrammesState,
): RapportPeriode {
  const { debut, fin } = bornesPeriode(vue, reference);
  const debutISO = iso(debut);
  const finISO = iso(fin);

  const prepare=preparerProjectionProgrammes({charges,engagements,besoins,entrees:[],soldeInitial:0},programmes);
  const prevuPeriode = depensesPrevues(prepare.charges, prepare.engagements, prepare.besoins, vue, reference);
  // Le rapport de consommation inclut les achats des programmes, jamais leurs transferts.
  for(const p of (programmes?.items||[]).filter(p=>p.liaison!=='independant'))for(const o of budgetProgramme(programmes!,p).occurrences){
    if(o.ligne.nature==='depense'&&o.dateISO>=debutISO&&o.dateISO<=finISO)prevuPeriode.items.push({dateISO:o.dateISO,libelle:p.titre+' · '+o.ligne.libelle,montant:o.prevu,type:'programme',programmeId:p.id});
  }
  prevuPeriode.total=prevuPeriode.items.reduce((n,i)=>n+i.montant,0);

  const validationsPeriode = validationsConsommation(validations,programmes).filter(
    (validation) => validation.date >= debutISO && validation.date <= finISO && !(programmes?.mouvements||[]).some(m=>m.sourceF4&&m.reglementsSource?.includes(validation.id)),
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
