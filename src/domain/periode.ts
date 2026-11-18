import type { ProgrammesState } from '../programmes/types';
import { preparerProjectionProgrammes } from '../programmes/finance';
/**
 * Dépenses prévues sur une période (jour, semaine, mois).
 *
 * Sert au filtre de la fenêtre principale : « qu'est-ce qui est prévu aujourd'hui,
 * cette semaine, ce mois ? » — calculé avec le même moteur que le diagnostic.
 */
import { chargeEstApplicableLeJour, getMontantChargePourDate, parseJourLocal } from './charges';
import type { Besoin, Charge, Engagement } from '../store/useAppStore';

export type PeriodeVue = 'jour' | 'semaine' | 'mois';

export interface PrevuItem {
  dateISO: string;
  libelle: string;
  montant: number;
  type: 'charge' | 'engagement' | 'besoin' | 'programme';
  sourceId?: string;
  programmeId?: string;
  chargeId?: string;
  moment?: 'matin' | 'midi' | 'soir';
}

export interface PrevuPeriode {
  debutISO: string;
  finISO: string;
  total: number;
  items: PrevuItem[];
}

const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function bornesPeriode(vue: PeriodeVue, reference = new Date()): { debut: Date; fin: Date } {
  const debut = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());

  if (vue === 'jour') return { debut, fin: debut };

  if (vue === 'semaine') {
    const decalage = (debut.getDay() + 6) % 7; // lundi = 0
    const lundi = new Date(debut);
    lundi.setDate(debut.getDate() - decalage);
    const dimanche = new Date(lundi);
    dimanche.setDate(lundi.getDate() + 6);
    return { debut: lundi, fin: dimanche };
  }

  const premier = new Date(debut.getFullYear(), debut.getMonth(), 1);
  const dernier = new Date(debut.getFullYear(), debut.getMonth() + 1, 0);
  return { debut: premier, fin: dernier };
}

export function depensesPrevues(
  charges: Charge[],
  engagements: Engagement[],
  besoins: Besoin[],
  vue: PeriodeVue,
  reference = new Date(),
  programmes?: ProgrammesState,
): PrevuPeriode {
  const prepare = preparerProjectionProgrammes({charges, engagements, besoins, entrees:[], soldeInitial:0}, programmes);
  ({charges, engagements, besoins} = prepare);
  const { debut, fin } = bornesPeriode(vue, reference);
  const items: PrevuItem[] = [];

  for (let curseur = new Date(debut); curseur <= fin; curseur.setDate(curseur.getDate() + 1)) {
    const jour = new Date(curseur);
    for (const charge of charges) {
      if (charge.echelonne) {for(const e of charge.echeances||[])if(e.date.slice(0,10)===iso(jour)&&!e.payee&&e.montant>0)items.push({dateISO:iso(jour),libelle:charge.libelle,montant:e.montant,type:'charge',chargeId:charge.id});continue;}
      if (!chargeEstApplicableLeJour(charge, jour)) continue;
      const montant = getMontantChargePourDate(charge, jour);
      if (montant <= 0) continue;
      items.push({
        dateISO: iso(jour),
        libelle: charge.libelle,
        montant,
        type: 'charge',
        chargeId: charge.id,
        moment: charge.moment,
      });
    }
  }

  for (const engagement of engagements) {
    if(engagement.echelonne){for(const e of engagement.echeances||[]){const d=parseJourLocal(e.date);if(d&&d>=debut&&d<=fin&&!e.payee&&e.montant>0)items.push({dateISO:iso(d),libelle:engagement.libelle,montant:e.montant,type:'engagement',sourceId:engagement.id});}continue;}
    const date = parseJourLocal(engagement.datePrevueRemb);
    if (!date) continue;
    if (date < debut || date > fin) continue;
    items.push({
      dateISO: iso(date),
      libelle: engagement.libelle,
      montant: engagement.montant,
      type: 'engagement',
      sourceId: engagement.id,
    });
  }

  for (const besoin of besoins) {
    if (besoin.realise) continue;
    const date = parseJourLocal(besoin.datePrevue);
    if (!date) continue;
    if (date < debut || date > fin) continue;
    items.push({ dateISO: iso(date), libelle: besoin.libelle, montant: besoin.montant, type: 'besoin', sourceId: besoin.id });
  }

  for(const flux of prepare.fluxProgrammes || []) {
    if(flux.sens==='sortie' && flux.dateISO>=iso(debut) && flux.dateISO<=iso(fin)) items.push({dateISO:flux.dateISO,libelle:flux.libelle,montant:flux.montant,type:'programme',programmeId:flux.programmeId,chargeId:'@programme:'+flux.programmeId});
  }
  // Ordre : moment de la journée (matin, midi, soir), puis ceux sans moment,
  // puis la date, puis le montant décroissant.
  const rangMoment = (moment?: 'matin' | 'midi' | 'soir') =>
    moment === 'matin' ? 0 : moment === 'midi' ? 1 : moment === 'soir' ? 2 : 3;

  items.sort((a, b) => {
    const rangA = rangMoment(a.moment);
    const rangB = rangMoment(b.moment);
    if (rangA !== rangB) return rangA - rangB;
    if (a.dateISO !== b.dateISO) return a.dateISO < b.dateISO ? -1 : 1;
    return b.montant - a.montant;
  });

  return {
    debutISO: iso(debut),
    finISO: iso(fin),
    total: items.reduce((somme, item) => somme + item.montant, 0),
    items,
  };
}
