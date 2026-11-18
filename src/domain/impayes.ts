import type {ProgrammesState} from '../programmes/types';
import {preparerProjectionProgrammes} from '../programmes/finance';
/**
 * Échéances passées sans règlement.
 *
 * Une dépense prévue à date et montant fixes qui n'a pas été enregistrée à sa
 * date devient une dette (ou reste en attente, selon la politique choisie).
 * Les dépenses variables restent « en instance » et reviennent chaque jour
 * tant qu'elles ne sont pas traitées.
 */
import { chargeEstApplicableLeJour, getMontantChargePourDate } from './charges';
import type { Charge, ValidationSuivi } from '../store/useAppStore';

export interface EcheanceEchue {
  cle: string;
  chargeId: string;
  libelle: string;
  dateISO: string;
  montant: number;
  variable: boolean;
}

const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Politique de traitement d'une échéance manquée. */
export type PolitiqueImpayes = 'auto_echeance' | 'confirmation' | 'ignorer';

export function echeancesEchues(
  charges: Charge[],
  validations: ValidationSuivi[],
  ignorees: string[],
  today = new Date(),
  fenetreJours = 30,
  programmes?: ProgrammesState,
): EcheanceEchue[] {
  charges=preparerProjectionProgrammes({charges,engagements:[],besoins:[],entrees:[],soldeInitial:0},programmes).charges;
  const fin = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const debut = new Date(fin);
  debut.setDate(fin.getDate() - fenetreJours);

  const reglees = new Set(
    validations.map((validation) => `${validation.chargeId || validation.libelle.toLowerCase()}|${validation.date}`),
  );

  const resultat: EcheanceEchue[] = [];

  for (let curseur = new Date(debut); curseur <= fin; curseur.setDate(curseur.getDate() + 1)) {
    const jour = new Date(curseur);
    const jourISO = iso(jour);

    for (const charge of charges) {
      // Seules les dépenses à date fixe peuvent être « manquées » : une dépense
      // quotidienne variable est optionnelle par nature.
      if (charge.periode !== 'Mensuel' && charge.periode !== 'Ponctuel') continue;
      if (!chargeEstApplicableLeJour(charge, jour)) continue;
      const montant = getMontantChargePourDate(charge, jour);
      if (montant <= 0) continue;

      const cle = `${charge.id}|${jourISO}`;
      if (ignorees.includes(cle)) continue;
      if (reglees.has(`${charge.id}|${jourISO}`)) continue;
      if (reglees.has(`${charge.libelle.toLowerCase()}|${jourISO}`)) continue;

      resultat.push({
        cle,
        chargeId: charge.id,
        libelle: charge.libelle,
        dateISO: jourISO,
        montant,
        variable: charge.type === 'Variable',
      });
    }
  }

  return resultat.sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1));
}
