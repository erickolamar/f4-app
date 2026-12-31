import {montantLisible} from './montants';
import {MAX_JOURS_PROJECTION} from './limitesProjection';
import {enumererEcheances,type DonneesEcheances} from './echeances';
import {chargePossedeBudget} from './budgetsFinanciers';
import {arrondi,programmesVides} from '../programmes/finance';
import {registreVide} from './resultatsTypes';
import {entreeApplicable} from './versionsFinancieres';
import type { ProgrammesState } from '../programmes/types';
import { preparerProjectionProgrammes, type FluxProgramme } from '../programmes/finance';
/**
 * Moteur de diagnostic — fonctions pures, sans dépendance React.
 *
 * Toutes les valeurs sont calculées à partir des *habitudes* déclarées
 * (charges récurrentes, revenus récurrents), et non des dépenses réalisées.
 *
 * Convention de période :
 *  - « semaine » : montant moyen par semaine
 *  - « mois »    : montant moyen par mois
 *  - « année »   : montant moyen par an
 */
import type {
  Charge,
  EntreeFinanciere,
  Engagement,
  Besoin,
  Investissement,
  EpargneReguliere,
  Epargne,
  TransfertEpargne,
} from '../store/useAppStore';
import { chargeEstApplicableLeJour, getMontantChargePourDate, montantDepuisTranches, parseJourLocal } from './charges';

export type Unite = 'semaine' | 'mois' | 'annee';

/** Nombre d'occurrences moyennes par mois pour chaque périodicité. */
const OCCURRENCES: Record<string, { semaine: number; mois: number; annee: number }> = {
  'Lun-Ven': { semaine: 5, mois: 22, annee: 261 },
  'Sam-Dim': { semaine: 2, mois: 8.67, annee: 104 },
  'Tous les jours': { semaine: 7, mois: 30.44, annee: 365 },
  Hebdomadaire: {semaine:1,mois:52/12,annee:52},
  Mensuel: { semaine: 12 / 52, mois: 1, annee: 12 },
  Ponctuel: { semaine: 0, mois: 0, annee: 0 },
};

function occurrences(periode: string | undefined, unite: Unite): number {
  const entry = OCCURRENCES[periode || ''] || OCCURRENCES.Mensuel;
  return entry[unite];
}

/** Montant d'une charge ramené à l'unité demandée (habitudes, hors ponctuel). */
export function montantNormalise(charge: Charge, unite: Unite): number {
  if(charge.budget){return charge.budget.periode==='semaine'?charge.montant*occurrences('Hebdomadaire',unite):charge.budget.periode==='mois'?charge.montant*occurrences('Mensuel',unite):0;}
  if (charge.periode === 'Ponctuel') return 0;
  // Une fois sur deux, sur trois… : la moyenne suit.
  if(charge.cadence){const{cadence,...reste}=charge;return montantNormalise(reste,unite)/(cadence.semaines||cadence.jours||cadence.mois||1);}
  // Un montant donné pour certains jours seulement (« marché 15 000 le samedi ») ne compte que ces jours-là.
  if(charge.tranchesHebdo?.length&&(charge.periode==='Tous les jours'||charge.periode==='Lun-Ven'||charge.periode==='Sam-Dim')){
    const jours=charge.periode==='Lun-Ven'?[1,2,3,4,5]:charge.periode==='Sam-Dim'?[6,0]:[1,2,3,4,5,6,0],semaine=jours.reduce((n,j)=>n+montantDepuisTranches(charge.tranchesHebdo!,new Date(2024,0,7+j)),0); // le 7 janvier 2024 est un dimanche
    return semaine*(unite==='semaine'?1:occurrences('Tous les jours',unite)/7);
  }
  return charge.montant * occurrences(charge.periode, unite);
}

/** Montant d'une entrée ramené à l'unité demandée (hors ponctuel). */
export function montantEntreeNormalise(entree: EntreeFinanciere, unite: Unite): number {
  if (entree.periode === 'Ponctuel' || entree.periode === 'N/A') return 0;
  return entree.montant * occurrences(entree.periode, unite);
}

export interface GroupeDepense {
  categorie: string;
  montant: number;
  lignes: { libelle: string; montant: number; periode: string }[];
}

/** Regroupe les habitudes de dépense par catégorie pour une unité donnée. */
export function grouperDepenses(charges: Charge[], unite: Unite): GroupeDepense[] {
  const map = new Map<string, GroupeDepense>();
  for (const c of charges) {
    const montant = montantNormalise(c, unite);
    if (montant <= 0) continue;
    const categorie = c.categorie?.trim() || 'Sans catégorie';
    if (!map.has(categorie)) map.set(categorie, { categorie, montant: 0, lignes: [] });
    const groupe = map.get(categorie)!;
    groupe.montant += montant;
    groupe.lignes.push({ libelle: c.libelle, montant, periode: String(c.periode) });
  }
  return Array.from(map.values()).sort((a, b) => b.montant - a.montant);
}

export function totalEntreesNormalise(entrees: EntreeFinanciere[], unite: Unite): number {
  return entrees.reduce((a, e) => a + montantEntreeNormalise(e, unite), 0);
}

export function totalDepensesNormalise(charges: Charge[], unite: Unite): number {
  return charges.reduce((a, c) => a + montantNormalise(c, unite), 0);
}

// ─────────────────────────────────────────────────────────────
// Projection jour par jour
// ─────────────────────────────────────────────────────────────

export interface DetailJour {
  programme?:FluxProgramme;
  sourceId?:string;
  budget?:import('./budgetsFinanciers').ReferenceBudget;
  libelle: string;
  montant: number;
  type: 'entree' | 'charge' | 'engagement' | 'besoin' | 'investissement' | 'epargne' | 'programme';
}

export interface JourProjete {
  date: Date;
  iso: string;
  entrees: number;
  sorties: number;
  placements: number;
  epargne: number;
  solde: number;
  details: DetailJour[];
}

export interface PeriodeDifficile {
  debutISO: string;
  finISO: string;
  jours: number;
  montantNecessaire: number;
  /** Dépense principale du premier jour en déficit, pour nommer la période. */
  libelle?: string;
}

export interface BesoinPlanifiable {
  id: string;
  libelle: string;
  montant: number;
  dateAuPlusTotISO: string | null;
}

export interface Diagnostic {
  baseISF?:import('./isfPlan').BaseISF;
  ressourcesMini?: number;
  verdictMini?: string; dateRisqueMini?:string|null; manqueMini?:number; budgetMini?:number; depensesMini?:number;
  isfCalculable?: boolean;
  projectionComplete?: boolean;
  debut: Date;
  fin: Date;
  nbJours: number;
  serie: JourProjete[];
  totalEntrees: number;
  totalSorties: number;
  totalPlacements: number;
  totalEpargne: number;
  soldeInitial: number;
  soldeFinal: number;
  soldeMin: number;
  isf: number;
  isfAppreciation: string;
  isfExplication: string;
  trainDeVie: number | null;
  trainDeVieAppreciation: string;
  trainDeVieExplication: string;
  joursDifficiles: PeriodeDifficile[];
  prochainJourDifficile: PeriodeDifficile | null;
  besoinsPlanifies: BesoinPlanifiable[];
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export type ChargeDiagnostic=Charge&{projectionBudget?:import('./budgetsFinanciers').ReferenceBudget};
export interface EntreesDiagnostic {
  contexteBudget?:DonneesEcheances;
  referenceBudgetISO?:string;
  habitudesCharges?:Charge[];
  programmes?: ProgrammesState;
  fluxProgrammes?: FluxProgramme[];
  charges: ChargeDiagnostic[];
  entrees: EntreeFinanciere[];
  engagements: Engagement[];
  besoins: Besoin[];
  investissements?: Investissement[];
  epargnesRegulieres?: EpargneReguliere[];
  epargne?:Epargne;
  soldeInitial: number;
}

/** Épargne régulière : sortie du disponible, vers la réserve (pas une dépense). */
/** Seule la part réellement affectée à cette occurrence réduit sa prévision. */
export function montantEpargneRestanteJour(regle:EpargneReguliere,date:Date,transferts:TransfertEpargne[]=[]):number {
 const deja=transferts.filter(t=>t.sens==='vers_epargne'&&t.affectation?.nature!=='investissement'&&t.affectation?.regleId===regle.id&&t.affectation.dateISO===iso(date)).reduce((n,t)=>n+t.affectation!.montant,0);
 return Math.max(0,Math.round((montantEpargneReguliereJour(regle,date)-deja+Number.EPSILON)*100)/100);
}
export function montantEpargneReguliereJour(regle: EpargneReguliere, date: Date): number {
  const reference = parseJourLocal(regle.dateDebut);
  if (reference && date < reference) return 0;
  if (regle.dateFin) {
    const fin = parseJourLocal(regle.dateFin);
    if (fin && date > fin) return 0;
  }

  const jour = regle.jourDuMois ?? (reference ? reference.getDate() : 1);

  switch (regle.frequence) {
    case 'Hebdomadaire': {
      const base = reference ?? new Date(date.getFullYear(), 0, 1);
      const ecart = Math.round((date.getTime() - base.getTime()) / 86400000);
      return ecart % 7 === 0 ? regle.montant : 0;
    }
    case 'Mensuel':
      return date.getDate() === jour ? regle.montant : 0;
    case 'Trimestriel': {
      const trimestreOk = reference
        ? (date.getMonth() - reference.getMonth() + 12) % 3 === 0
        : date.getMonth() % 3 === 0;
      return date.getDate() === jour && trimestreOk ? regle.montant : 0;
    }
    case 'Annuel':
      return date.getDate() === jour && reference && date.getMonth() === reference.getMonth()
        ? regle.montant
        : 0;
    default:
      return 0;
  }
}

/**
 * Un investissement est une sortie financière, mais pas une dépense de
 * consommation : il réduit le solde disponible et justifie une baisse de
 * trésorerie, sans être compté dans le train de vie.
 */
export function montantInvestissementRestantJour(inv:Investissement,date:Date,transferts:TransfertEpargne[]=[]):number {
 const brut=montantInvestissementJour(inv,date);
 // Un versement de cotisation déjà confirmé ne se compte pas une seconde fois.
 if(inv.type!=='epargne_programmee')return inv.tontine?.versements?.some(v=>v.echeanceISO===iso(date))?0:brut;
 const verse=transferts.filter(t=>t.sens==='vers_epargne'&&t.affectation?.nature==='investissement'&&t.affectation.regleId===inv.id&&t.affectation.dateISO===iso(date)).reduce((n,t)=>n+t.affectation!.montant,0);
 return Math.max(0,Math.round((brut-verse+Number.EPSILON)*100)/100);
}
export function montantInvestissementJour(investissement: Investissement, date: Date): number {
  if (investissement.statut !== 'actif') return 0;
  const debut = parseJourLocal(investissement.dateDebut);
  if (!debut || date < debut) return 0;

  if (investissement.dateFin) {
    const fin = parseJourLocal(investissement.dateFin);
    if (fin && date > fin) return 0;
  }

  const planning=investissement.planning;
  // Le montant du poste reste la référence : le calendrier garde ses proportions.
  if(planning)return Math.round(getMontantChargePourDate(planning,date)*(planning.montant?investissement.montantPeriodique/planning.montant:1)*100)/100;

  const memeJour = date.getDate() === debut.getDate();
  switch (investissement.frequence) {
    case 'Ponctuel':
      return date.toDateString() === debut.toDateString() ? investissement.montantPeriodique : 0;
    case 'Hebdomadaire': {
      const ecart = Math.round((date.getTime() - debut.getTime()) / 86400000);
      return ecart % 7 === 0 ? investissement.montantPeriodique : 0;
    }
    case 'Mensuel':
      return memeJour ? investissement.montantPeriodique : 0;
    case 'Trimestriel':
      return memeJour && (date.getMonth() - debut.getMonth() + 12) % 3 === 0
        ? investissement.montantPeriodique
        : 0;
    case 'Annuel':
      return memeJour && date.getMonth() === debut.getMonth()
        ? investissement.montantPeriodique
        : 0;
    default:
      return 0;
  }
}

/** Une charge ne s'applique qu'à partir de sa date d'effet. */
function chargeActive(charge: Charge, date: Date): boolean {
  if (!charge.dateEffet) return true;
  const effet = parseJourLocal(charge.dateEffet);
  if (!effet) return true;
  return date >= effet;
}

function totalJour(
  inputs: EntreesDiagnostic,
  date: Date,
): { entrees: number; sorties: number; placements: number; epargne: number; details: DetailJour[] } {
  const jour = iso(date);
  let entrees = 0;
  let sorties = 0;
  let placements = 0;
  let epargne = 0;
  const details: DetailJour[] = [];

  for (const e of inputs.entrees) {
    if (e.periode === 'N/A'||e.dejaRecue) continue;
    if (e.certain === false) continue; // entrée non confirmée : hors projection
    if (['Ponctuel','Hebdomadaire','Tous les jours'].includes(e.periode) && entreeApplicable(e,jour)) {
      const receptions=(e.receptions||[]).filter(r=>r.occurrenceISO===jour);const restant=receptions.some(r=>r.soldee)?0:Math.max(0,e.montant-receptions.reduce((n,r)=>n+r.montant,0));
      entrees += restant;
      details.push({ libelle: e.libelle, montant: restant, type: 'entree' });
    }
    if (e.periode === 'Mensuel' && entreeApplicable(e,jour)) {
      const receptions=(e.receptions||[]).filter(r=>r.occurrenceISO===jour);const restant=receptions.some(r=>r.soldee)?0:Math.max(0,e.montant-receptions.reduce((n,r)=>n+r.montant,0));
      entrees += restant;
      details.push({ libelle: e.libelle, montant: restant, type: 'entree' });
    }
  }

  for (const c of inputs.charges) {
    if (!chargeActive(c, date)) continue;
    if (c.echelonne && c.echeances && c.echeances.length > 0) {
      // Plusieurs fractions peuvent partager une date : leur reste dû est cumulé.
      const montant = c.echeances.filter(x=>x.date.slice(0,10)===jour&&!x.payee).reduce((n,x)=>n+x.montant,0);
      if (montant>0) { sorties+=montant;details.push({libelle:c.libelle,montant,type:'charge'}); }
      continue;
    }
    if (chargeEstApplicableLeJour(c, date)) {
      const montant = getMontantChargePourDate(c, date);
      if (montant > 0) {
        sorties += montant;
        details.push({ libelle: c.libelle, montant, type: 'charge',...(c.projectionBudget?{sourceId:c.id,budget:c.projectionBudget}:{}) });
      }
    }
  }

  for (const g of inputs.engagements) {
    if (g.echelonne && g.echeances && g.echeances.length > 0) {
      const montant = g.echeances.filter(x=>x.date.slice(0,10)===jour&&!x.payee).reduce((n,x)=>n+x.montant,0);
      if (montant>0) { sorties+=montant;details.push({libelle:g.libelle,montant,type:'engagement'}); }
    } else if (g.datePrevueRemb && g.datePrevueRemb.slice(0, 10) === jour) {
      sorties += g.montant;
      details.push({ libelle: g.libelle, montant: g.montant, type: 'engagement' });
    }
  }

  for (const b of inputs.besoins) {
    // Un besoin déjà réalisé ne doit plus peser sur la projection.
    if (b.realise) continue;
    if (b.datePrevue && b.datePrevue.slice(0, 10) === jour) {
      sorties += b.montant;
      details.push({ libelle: b.libelle, montant: b.montant, type: 'besoin' });
    }
  }

  for (const investissement of inputs.investissements || []) {
    // Retour d'investissement : entrée prévue si elle est considérée comme sûre.
    if (
      investissement.retourSur !== false &&
      investissement.tontine?.entree !== false &&
      !investissement.retourRecu &&
      investissement.retourMontant &&
      investissement.retourDate &&
      investissement.retourDate.slice(0, 10) === jour
    ) {
      entrees += investissement.retourMontant;
      details.push({
        libelle: `Retour ${investissement.libelle}`,
        montant: investissement.retourMontant,
        type: 'entree',
      });
    }
    const montantPlace = montantInvestissementRestantJour(investissement, date, inputs.epargne?.transferts||[]);
    if (montantPlace > 0) {
      if (investissement.type === 'epargne_programmee') {
        // §4.2 : une épargne programmée alimente la réserve, ce n'est pas une dépense.
        epargne += montantPlace;
        details.push({ libelle: investissement.libelle, montant: montantPlace, type: 'epargne' });
      } else {
        placements += montantPlace;
        details.push({ libelle: investissement.libelle, montant: montantPlace, type: 'investissement' });
      }
    }
  }

  for (const regle of inputs.epargnesRegulieres || []) {
    const montantEpargne = montantEpargneRestanteJour(regle, date, inputs.epargne?.transferts||[]);
    if (montantEpargne > 0) {
      epargne += montantEpargne;
      details.push({ libelle: regle.libelle, montant: montantEpargne, type: 'epargne' });
    }
  }

  for (const flux of inputs.fluxProgrammes || []) {
    if (flux.dateISO !== jour) continue;
    if (flux.sens === 'entree') entrees += flux.montant;
    else if(flux.nature==='depense') sorties += flux.montant;
    else placements += flux.montant; // financement : sortie de trésorerie, jamais consommation.
    details.push({libelle:flux.libelle,montant:flux.montant,type:'programme',programme:flux});
  }
  return { entrees:arrondi(entrees), sorties:arrondi(sorties), placements:arrondi(placements), epargne:arrondi(epargne), details };
}

function appreciationISF(isf: number): string {
  if (isf >= 20) return 'Bonne capacité d’épargne';
  if (isf >= 5) return 'Équilibre fragile';
  if (isf >= 0) return 'Aucune marge';
  return 'Dépassement structurel';
}

function appreciationTrainDeVie(ratio: number | null): string {
  if (ratio === null) return 'Revenus non renseignés';
  if (ratio < 0.6) return 'Confortable';
  if (ratio < 0.8) return 'Sous contrôle';
  if (ratio < 1) return 'Tendu';
  return 'Vous dépensez plus que vous ne gagnez';
}

/** Détecte les périodes où le solde projeté passe sous zéro. */
export function detecterJoursDifficiles(serie: JourProjete[]): PeriodeDifficile[] {
  const periodes: PeriodeDifficile[] = [];
  let debut: string | null = null;
  let libelle: string | undefined;
  let min = 0;

  for (const jour of serie) {
    if (jour.solde < 0) {
      if (debut === null) {
        debut = jour.iso;
        min = jour.solde;
        const principale = [...jour.details].sort((a, b) => b.montant - a.montant)[0];
        libelle = principale?.libelle;
      } else {
        min = Math.min(min, jour.solde);
      }
    } else if (debut !== null) {
      const precedent = serie[serie.indexOf(jour) - 1];
      periodes.push({
        debutISO: debut,
        finISO: precedent.iso,
        jours: serie.filter((j) => j.iso >= debut! && j.iso < jour.iso).length,
        montantNecessaire: Math.abs(min),
        libelle,
      });
      debut = null;
      libelle = undefined;
      min = 0;
    }
  }

  if (debut !== null && serie.length > 0) {
    const dernier = serie[serie.length - 1];
    periodes.push({
      debutISO: debut,
      finISO: dernier.iso,
      jours: serie.filter((j) => j.iso >= debut!).length,
      montantNecessaire: Math.abs(min),
      libelle,
    });
  }

  return periodes;
}

/**
 * Solde le plus bas atteint sur un intervalle (sans conserver la série),
 * utilisé pour tester une hypothèse de planification.
 */
function soldeMinimal(inputs: EntreesDiagnostic, debut: Date, fin: Date): number {
  let solde = inputs.soldeInitial;
  let minimum = solde;
  for (let d = new Date(debut); d <= fin; d.setDate(d.getDate() + 1)) {
    const { entrees, sorties, placements, epargne } = totalJour(inputs, d);
    solde = arrondi(solde + entrees - sorties - placements - epargne);
    if (solde < minimum) minimum = solde;
  }
  return minimum;
}

/**
 * Simulation rapide d'un scénario : solde minimal et indice de sécurité
 * sur l'intervalle, sans construire toute la série.
 */
function simulerScenario(
  inputs: EntreesDiagnostic,
  debut: Date,
  fin: Date,
): { soldeMin: number; isf: number } {
  let solde = inputs.soldeInitial;
  let minimum = solde;
  let entrees = 0;
  let flux = 0;

  for (let d = new Date(debut); d <= fin; d.setDate(d.getDate() + 1)) {
    const jour = totalJour(inputs, d);
    solde = arrondi(solde + jour.entrees - jour.sorties - jour.placements - jour.epargne);
    if (solde < minimum) minimum = solde;
    entrees += jour.entrees;
    flux += jour.sorties + jour.placements + jour.epargne;
  }

  const isf = entrees > 0 ? Math.max(-100, Math.min(100, ((entrees - flux) / entrees) * 100)) : 0;
  return { soldeMin: minimum, isf };
}

/**
 * Jour le plus proche où un besoin peut être couvert :
 * sans passer sous zéro ET sans faire tomber l'indice sous le plancher (20 %).
 */
export function trouverDateAuPlusTot(
  inputs: EntreesDiagnostic,
  besoin: Besoin,
  fin: Date,
  maxJours = 180,
  plancherISF = 20,
): Date | null {
  const debut = new Date();
  debut.setHours(0, 0, 0, 0);
  const limite = Math.min(maxJours, Math.max(1, Math.ceil((fin.getTime() - debut.getTime()) / 86400000)));

  for (let i = 0; i <= limite; i++) {
    const candidat = new Date(debut);
    candidat.setDate(candidat.getDate() + i);
    const teste: EntreesDiagnostic = {
      ...inputs,
      besoins: inputs.besoins.map((b) =>
        b.id === besoin.id ? { ...b, datePrevue: iso(candidat) } : b,
      ),
    };
    const resultat = simulerScenario(teste, debut, fin);
    if (resultat.soldeMin >= 0 && resultat.isf >= plancherISF) return candidat;
  }
  return null;
}

/**
 * Construit le diagnostic complet sur un intervalle donné.
 * Le calcul est borné à 731 jours inclus pour rester fluide sur mobile.
 */
export function construireDiagnostic(
  inputs: EntreesDiagnostic,
  debut: Date,
  fin: Date,
): Diagnostic {
  const sourceBudget=inputs.contexteBudget||{charges:inputs.charges,engagements:inputs.engagements,besoins:inputs.besoins,validations:[],reglements:[],programmes:inputs.programmes||programmesVides(),suiviFinancier:registreVide()};
  const idsBudget=new Set(inputs.charges.filter(c=>chargePossedeBudget(sourceBudget,c.id)).map(c=>c.id));
  if(idsBudget.size){
    const echeances=enumererEcheances(sourceBudget,iso(debut),iso(fin),inputs.referenceBudgetISO||iso(debut));
    const charges:ChargeDiagnostic[]=inputs.charges.filter(c=>!idsBudget.has(c.id));
    for(const e of echeances)if(e.source.type==='charge'&&idsBudget.has(e.source.id)&&e.reste>0){const c=inputs.charges.find(c=>c.id===e.source.id)!;charges.push({id:c.id,libelle:e.libelle,categorie:c.categorie,type:c.type,montant:e.reste,periode:'Ponctuel',dateSpecifique:e.dateISO,projectionBudget:e.budget});}
    inputs={...inputs,habitudesCharges:inputs.habitudesCharges||inputs.charges,charges};
  }
  inputs = preparerProjectionProgrammes(inputs, inputs.programmes);
  const debutN = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate());
  let finN = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate());
  if (finN < debutN) finN = new Date(debutN);
  const maxJours = MAX_JOURS_PROJECTION;
  const limite = new Date(debutN);
  limite.setDate(limite.getDate() + maxJours - 1);
  if (finN > limite) finN = limite;

  if(inputs.fluxProgrammes?.length) inputs={...inputs,fluxProgrammes:inputs.fluxProgrammes.map(f=>({...f,dateISO:f.dateISO<iso(debutN)?iso(debutN):f.dateISO}))};
  const serie: JourProjete[] = [];
  let solde = inputs.soldeInitial;
  let totalEntrees = 0;
  let totalSorties = 0;
  let totalPlacements = 0;
  let totalEpargne = 0;
  let soldeMin = inputs.soldeInitial;

  for (let d = new Date(debutN); d <= finN; d.setDate(d.getDate() + 1)) {
    const courant = new Date(d);
    const { entrees, sorties, placements, epargne, details } = totalJour(inputs, courant);
    solde = arrondi(solde + entrees - sorties - placements - epargne);
    totalEntrees = arrondi(totalEntrees + entrees);
    totalSorties = arrondi(totalSorties + sorties);
    totalPlacements = arrondi(totalPlacements + placements);
    totalEpargne = arrondi(totalEpargne + epargne);
    soldeMin = Math.min(soldeMin, solde);
    serie.push({ date: courant, iso: iso(courant), entrees, sorties, placements, epargne, solde, details });
  }

  const fluxSortant = totalSorties + totalPlacements + totalEpargne;
  const isf =
    totalEntrees > 0
      ? Math.max(-100, Math.min(100, ((totalEntrees - fluxSortant) / totalEntrees) * 100))
      : fluxSortant > 0
        ? -100
        : 0;

  const depensesMois = totalDepensesNormalise(inputs.habitudesCharges||inputs.charges, 'mois');
  const revenusMois = totalEntreesNormalise(inputs.entrees, 'mois');
  const trainDeVie = revenusMois > 0 ? depensesMois / revenusMois : null;

  const joursDifficiles = detecterJoursDifficiles(serie);
  const aujourdHui = iso(new Date());
  const prochainJourDifficile =
    joursDifficiles.find((p) => p.finISO >= aujourdHui) || null;

  const besoinsPlanifies: BesoinPlanifiable[] =
    inputs.besoins.length > 0 && inputs.besoins.length <= 5
      ? inputs.besoins.map((besoin) => ({
          id: besoin.id,
          libelle: besoin.libelle,
          montant: besoin.montant,
          dateAuPlusTotISO: besoin.datePrevue
            ? besoin.datePrevue.slice(0, 10)
            : (() => {
                const date = trouverDateAuPlusTot(inputs, besoin, finN);
                return date ? iso(date) : null;
              })(),
        }))
      : [];

  return {
    debut: debutN,
    fin: finN,
    nbJours: serie.length,
    serie,
    totalEntrees,
    totalSorties,
    totalPlacements,
    totalEpargne,
    soldeInitial: inputs.soldeInitial,
    soldeFinal: solde,
    soldeMin,
    isf,
    isfAppreciation: appreciationISF(isf),
    isfExplication:
      totalEntrees > 0
        ? `Sur la période, vous encaissez ${Math.round(totalEntrees).toLocaleString('fr-FR')} FCFA et vous engagez ${Math.round(fluxSortant).toLocaleString('fr-FR')} FCFA (dont ${Math.round(totalPlacements).toLocaleString('fr-FR')} FCFA d'investissements et ${Math.round(totalEpargne).toLocaleString('fr-FR')} FCFA d'épargne). L'indice est la part de vos entrées qui reste disponible.`
        : 'Aucune entrée n’est prévue sur la période : l’indice ne peut pas être calculé.',
    trainDeVie,
    trainDeVieAppreciation: appreciationTrainDeVie(trainDeVie),
    trainDeVieExplication:
      revenusMois > 0
        ? `Vos dépenses habituelles représentent ${Math.round(depensesMois).toLocaleString('fr-FR')} FCFA par mois, pour ${Math.round(revenusMois).toLocaleString('fr-FR')} FCFA de revenus récurrents.`
        : 'Renseignez au moins un revenu récurrent pour comparer votre train de vie à vos revenus.',
    joursDifficiles,
    prochainJourDifficile,
    besoinsPlanifies,
  };
}

export interface CapaciteATenir {
  horizonISO: string;
  horizonSource: 'revenu' | 'chiffre';
  soldeMin: number;
  dateRisqueISO: string | null;
  manque: number;
  joursJusquaRisque: number | null;
  statut: 'ok' | 'fragile' | 'rupture';
}

/** Prochaine occurrence d'une entrée confirmée, à partir d'aujourd'hui. */
function prochaineEntree(entrees: EntreeFinanciere[], today: Date): Date | null {
  const candidates: Date[] = [];
  for (const entree of entrees) {
    if (entree.certain === false) continue;
    if (entree.periode === 'Ponctuel' && entree.dateSpecifique) {
      const date = parseJourLocal(entree.dateSpecifique);
      if (date && date > today) candidates.push(date);
      continue;
    }
    if(['Hebdomadaire','Tous les jours'].includes(entree.periode)){for(let n=1;n<=8;n++){const d=new Date(today);d.setDate(d.getDate()+n);if(entreeApplicable(entree,iso(d))){candidates.push(d);break;}}continue;}
    if (entree.periode === 'Mensuel' && entree.jourDuMois) {
      const cette = new Date(today.getFullYear(), today.getMonth(), entree.jourDuMois);
      const suivante =
        cette > today
          ? cette
          : new Date(today.getFullYear(), today.getMonth() + 1, entree.jourDuMois);
      candidates.push(suivante);
    }
  }
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => a.getTime() - b.getTime())[0];
}

/**
 * Capacité à tenir : « vais-je pouvoir gérer jusqu'au prochain revenu sûr ? »
 * Horizon = prochaine entrée confirmée (ou 90 jours si aucune).
 */
export function evaluerCapaciteATenir(
  inputs: EntreesDiagnostic,
  today = new Date(),
  horizonMaxJours = 92,
): CapaciteATenir {
  const debut = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const revenu = prochaineEntree(inputs.entrees, debut);

  const limiteChiffre = new Date(debut);
  limiteChiffre.setDate(limiteChiffre.getDate() + horizonMaxJours);

  const horizon = revenu && revenu > debut && revenu < limiteChiffre ? revenu : limiteChiffre;
  const source: 'revenu' | 'chiffre' = horizon === revenu ? 'revenu' : 'chiffre';

  const diagnostic = construireDiagnostic(inputs, debut, horizon);
  const premierJourNegatif = diagnostic.serie.find((jour) => jour.solde < 0);
  const seuilFragile = Math.max(1000, diagnostic.totalEntrees * 0.1);

  const statut: CapaciteATenir['statut'] =
    diagnostic.soldeMin < 0
      ? 'rupture'
      : diagnostic.soldeMin < seuilFragile
        ? 'fragile'
        : 'ok';

  return {
    horizonISO: iso(horizon),
    horizonSource: source,
    soldeMin: diagnostic.soldeMin,
    dateRisqueISO: premierJourNegatif ? premierJourNegatif.iso : null,
    manque: premierJourNegatif ? Math.abs(diagnostic.soldeMin) : 0,
    joursJusquaRisque: premierJourNegatif
      ? Math.max(
          0,
          Math.round((new Date(premierJourNegatif.iso).getTime() - debut.getTime()) / 86400000),
        )
      : null,
    statut,
  };
}
export function formaterDate(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMontant(n: number): string {
  return `${montantLisible(n)} FCFA`;
}
