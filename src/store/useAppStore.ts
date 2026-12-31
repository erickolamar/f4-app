import {dateEngagement} from '../domain/resteDu';
import {reglerCourse,abandonnerPret} from '../domain/course';
import {codesACompleter} from '../domain/codesComptes';
import type {SuiviValidation} from '../domain/validationListe';
import { suivreSalaire } from '../domain/reperesCalcul';
import {appliquerFenetre} from '../domain/fenetresArgent';
import type {LigneListe} from '../domain/listes';
import {apprendreSuggestion,memoireSuggestionsVide,type MemoireSuggestions} from '../domain/suggestionsSaisie';
import {consommerChoixSuggestions} from '../domain/saisieSessions';
import {appliquerConstatPlacement,type ConstatPlacement,type CommandeConstatPlacement} from '../domain/patrimoine';
import {appliquerRevue,type RevuePeriode,type CommandeRevue} from '../domain/revuesPeriodiques';
import {encaisserRetour} from '../domain/retourCotisation';
import {verifierParametrageBudget} from '../domain/budgetsFinanciers';
import {preparerBudgetTemporaire,annulerBudgetTemporaire} from '../domain/passerEnBudget';
import {appliquerTransfertEpargne,type OptionsTransfertEpargne} from '../domain/transfertsEpargne';
import {trial,invitedTrial} from '../connect/trial';
import {synchroniserComptes,appliquerCommandeCompte,type CommandeCompte,type ComptabiliteF4} from '../domain/comptes';
import {executerGroupe} from '../domain/validationGroupe';
import {attacherListe,cloturerListe,ecrireListe,suivreListes,type BrouillonListe,type ListeDepense} from '../domain/listes';
import {miniDepuisOperation,suivreReprises} from '../domain/miniDepuisOperation';
import {preparerLotSaisie,validerVentilation,type LigneSaisie} from '../domain/lotSaisie';
import {completerJournal} from '../domain/journalComplet';
import {preferencesSaisieDefaut,type PreferencesSaisie,type DetailsOperation,type BrouillonSaisie} from '../domain/saisieTypes';
import {stockageSur,debutOuverture,etatOuverture,suivreOuverture} from './stockageSur';
import {tracerVariationsSolde} from '../domain/historiqueSolde';
import type {MouvementSolde,Planification,RevisionPlan,DiagnosticPlan} from '../domain/revisionTypes';
import {demanderRevisionPlan} from '../domain/revisionNavigation';
import {createStore,type StoreApi} from 'zustand/vanilla';
import type {StateCreator} from 'zustand';
import type {PlanAjustement} from '../domain/ajustements';
import type {HorizonAnalyse} from '../domain/horizon';
import type {CommandeFinanciere,RegistreResultats} from '../domain/resultatsTypes';
import {normaliserRegistre,registreVide} from '../domain/resultatsTypes';
import {appliquerCommandeFinanciere} from '../domain/operations';
import type { CommandeProgramme, ProgrammesState } from '../programmes/types';
import { programmesVides, normaliserProgrammes, jourISO } from '../programmes/finance';
import { appliquerCommandeProgramme } from '../programmes/commands';
import { create } from 'zustand';
import {createContext,useContext} from 'react';
import type {Diagnostic} from '../domain/diagnostic';
import { chargeEstApplicableLeJour, getMontantChargePourDate } from '../domain/charges';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addMonths } from 'date-fns';

export type Periode = 'Lun-Ven' | 'Sam-Dim' | 'Tous les jours' | 'Mensuel' | 'Ponctuel' | 'Variable';

// ─── Paiement échelonné ──────────────────────────────────────
export interface Echeance {
  montantInitial?:number;
  id: string;
  date: string;
  montant: number;
  payee?: boolean;
}

// ─── Dépense périodique variable ────────────────────────────
export interface TrancheHebdo {
  id: string;
  jours: 'Lun-Ven' | 'Sam-Dim' | 'Tous les jours' | 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi' | 'Dimanche';
  montant: number;
}

/** Répétition d'une règle : sans ce champ, les dates de début et de fin font foi. */
export type RecurrenceRegle={type:'semaine';jours:number[]}|{type:'mois';du:number;au:number};
export interface PeriodeException {
  recurrence?:RecurrenceRegle;
  /** Ordre entre règles paramétrées : la plus grande l'emporte. Sans valeur : ajustement, toujours prioritaire. */
  priorite?:number;
  /** Montant pour toute la période, réparti en proportion des montants habituels. */
  totalPeriode?:{montant:number;marge?:number};
  conserverPlanning?: boolean;
  remplacement?: {periode:string;jourDuMois?:number};
  id: string;
  dateDebut: string;
  dateFin: string;
  recurrentAnnuel: boolean;
  tranches: TrancheHebdo[];
}

export interface PeriodeExclusion {
  recurrence?:RecurrenceRegle;
  priorite?:number;
  id: string;
  dateDebut: string;
  dateFin: string;
  recurrentAnnuel: boolean;
}

export interface SuiviEcheance {debutISO:string;mode:'automatique'|'validation';persistante?:boolean}
export interface Charge {
  suiviEcheance?:SuiviEcheance;
  budget?:import('../domain/budgets').ConfigurationBudget;
  compteDefaut?:string;
  regleMensuelle?:{type:'fin_mois'}|{type:'jour_classe';rang:1|2|3|'dernier';jour:0|1|2|3|4|5|6};
  /** Un sur N : semaines, jours ou mois comptés depuis l’ancre. Le reste du rythme s’applique tel quel. */
  cadence?:{semaines?:number;jours?:number;mois?:number;ancre:string};
  /** Dépense répétée à chaque salaire : son calendrier suit l’entrée. */
  repere?:import('../domain/reperes').Repere;
  commentaire?:string;
  planification?:Planification;
  reportDe?:import('../domain/resultatsTypes').ReferenceEcheance;
  imprevuOrigine?:boolean; origineImprevuId?:string;
  id: string;
  libelle: string;
  categorie?: string;
  montant: number;
  type: 'Fixe' | 'Variable';
  periode: Periode | string;
  jourDuMois?: number;
  /** Plusieurs jours du mois, chacun avec son montant (remplace montant et jourDuMois). */
  joursMois?:{jour:number;montant:number}[];
  /** Dernier jour d'application ; absent : sans fin. */
  dateFin?:string;
  /** Dépense annuelle : ne revient qu'entre ces deux jours « MM-JJ » (peut passer le 31 décembre). */
  saison?:{debut:string;fin:string};
  groupe?:string;
  icone?:string;
  dateSpecifique?: string;
  dateDebut?: string;
  // Non-rétroactivité : date à partir de laquelle la config actuelle s'applique
  dateEffet?: string;
  /**
   * Sommes payées d'avance, imputées sur les prochaines occurrences.
   * Une avance réduit (ou annule) l'échéance visée dans la projection.
   */
  avances?: { date: string; montant: number;clotureId?:string }[];
  /** Moment de la journée (optionnel) : sert uniquement à ordonner le planning. */
  moment?: 'matin' | 'midi' | 'soir';
  echeances?: Echeance[];
  echelonne?: boolean;
  tranchesHebdo?: TrancheHebdo[];
  periodesException?: PeriodeException[];
  periodesExclusion?: PeriodeExclusion[];
}

export interface Engagement {
  /** Regroupement et note libre, facultatifs. */
  groupe?:string;commentaire?:string;
  categorie?:string; imprevuOrigine?:boolean;
  sourceEcheance?:import('../domain/resultatsTypes').ReferenceEcheance;
  compteDefaut?:string;
  financementEntreeId?:string;preteur?:string;dateAlerte?:string;
  repere?:import('../domain/reperes').Repere;
  planification?:Planification;
  montantInitial?:number;
  id: string;
  libelle: string;
  montant: number;
  datePrevueRemb?: string;
  echeances?: Echeance[];
  echelonne?: boolean;
}

export interface Besoin {
  repere?:import('../domain/reperes').Repere;
  /** Regroupement et note libre, facultatifs. */
  groupe?:string;commentaire?:string;
  categorie?:string;
  suiviEcheanceDepuis?:string;
  compteDefaut?:string;
  planification?:Planification;
  montantInitial?:number; imprevuOrigine?:boolean;
  id: string;
  libelle: string;
  montant: number;
  datePrevue?: string;
  /** true quand le besoin a été effectivement couvert. */
  realise?: boolean;
}

export interface EntreeFinanciere {
  /** Plusieurs fréquences d’un même poste partagent `serie` ; chacune reste une ligne calculée normalement. */
  serie?:string;groupe?:string;
  compteDefaut?:string;
  financement?:import('../domain/ressourcesCorrection').FinancementPrevu;
  categorie?:string;commentaire?:string;
  planification?:Planification;
  dejaRecue?:boolean; imprevuOrigine?:boolean;
  /** Argent prêté : le retour attendu de cette personne, lié à la sortie qui l’a créé. */
  pret?:{nom:string;operationId:string};
  receptions?:{id:string;occurrenceISO:string;montant:number;soldee:boolean}[];
  origineProgramme?: string; mouvementProgrammeId?:string;
  id: string;
  libelle: string;
  montant: number;
  periode: 'N/A' | 'Mensuel' | 'Ponctuel' | string;
  dateDebut?:string;dateFin?:string;
  jourDuMois?: number;
  dateSpecifique?: string;
  amount?: number;
  /** false = entrée non confirmée : exclue de la projection. */
  certain?: boolean;
}

/**
 * Règle d'épargne régulière (ex. 20 000 FCFA par mois), distincte d'une charge :
 * elle alimente la réserve d'épargne et réduit le solde disponible, sans être
 * comptée comme une dépense de consommation.
 */
export interface EpargneReguliere {
  /** Plusieurs fréquences d’un même poste partagent `serie` ; chacune reste une ligne calculée normalement. */
  serie?:string;groupe?:string;
  categorie?:string;commentaire?:string;
  id: string;
  libelle: string;
  montant: number;
  frequence: 'Hebdomadaire' | 'Mensuel' | 'Trimestriel' | 'Annuel';
  jourDuMois?: number;
  dateDebut?: string;
  dateFin?: string;
}

// ─── ÉPARGNE ────────────────────────────────────────────────
export interface AffectationEpargne {nature?:'reguliere'|'investissement';regleId:string;dateISO:string;montant:number}
export interface TransfertEpargne {
  effetSoldeGestion?:number;
  dateISO?:string;
  affectation?:AffectationEpargne;
  id: string;
  date: string;
  montant: number;
  sens: 'vers_epargne' | 'vers_solde';
  type: 'epargne_pure' | 'investissement';
  commentaire?: string;
}

export interface Epargne {
  fenetre?:import('../domain/fenetresArgent').ReglageFenetre;
  solde: number;
  transferts: TransfertEpargne[];
}

// ─── INVESTISSEMENT ─────────────────────────────────────────
export type TypeInvestissement = 'cotisation' | 'epargne_programmee';

export interface Investissement {
  /** Plusieurs fréquences d’un même poste partagent `serie` ; chacune reste une ligne calculée normalement. */
  serie?:string;groupe?:string;
  categorie?:string;
  id: string;
  libelle: string;
  type: TypeInvestissement;
  montantPeriodique: number;
  frequence: string; // 'Mensuel', 'Hebdomadaire', etc.
  /** Calendrier écrit en toutes lettres (« un vendredi sur deux ») : il remplace la fréquence simple. */
  planning?: Charge;
  dateDebut: string;
  dateFin?: string;
  // Pour cotisation à retour fixe
  retourMontant?: number;
  retourDate?: string;
  retourRecu?: boolean;
  // Calculé
  totalSorties?: number;
  plusValue?: number;
  statut: 'actif' | 'termine' | 'en_attente';
  commentaire?: string;
  /** Suivi d’une tontine et réglages de sa fenêtre. */tontine?:import('../domain/fenetresArgent').SuiviTontine;
  /** false = retour non garanti : exclu de la projection. */
  retourSur?: boolean;
}

// ─── IMPRÉVUS ───────────────────────────────────────────────
export interface Imprevu {
  id: string;
  date: string;
  libelle: string;
  montant: number;
  categorie?: string;
  converti?: boolean; // converti en dépense récurrente
}

// ─── JOURNAL DES MODIFICATIONS ──────────────────────────────
export interface JournalEntry {
  id: string;
  dateHeure: string;
  typeObjet: 'charge' | 'entree' | 'engagement' | 'besoin' | 'solde' | 'epargne' |
    'investissement' | 'imprevu' | 'validation' | 'programme';
  libelle: string;
  ancienneValeur?: any;
  nouvelleValeur?: any;
  periodeDebut?: string;
  periodeFin?: string;
  commentaire?: string;
  differenceEstimee?: number;
}

// ─── AJUSTEMENT SOLDE ───────────────────────────────────────
export interface AjustementSolde {
  id: string;
  date: string;
  ancienSolde: number;
  nouveauSolde: number;
  difference: number;
  sens: 'depense_non_justifiee' | 'entree_a_justifier';
  justification?: string;
}

export interface ValidationSuivi {
  /** Nom de la personne : cette sortie est un prêt, pas une consommation. */
  pret?:string;
  rapprochementId?:string;
  /** Payé avec l’argent d’une cotisation reçue. */cotisation?:{id:string;nom:string};
  /** Paiement de la liste d’un coffre : il se corrige depuis le coffre. */
  coffre?:{nom:string;ligneId:string;commande:string;paiements:string[];plan?:{type:'besoin'|'engagement'|'investissement';id:string;montant?:number;statut?:string}};
  affectationBudget?:{chargeId:string;debutISO:string;finISO:string;plafond:number};
  effetSoldeGestion?:number;
  compteGestionId?:string;
  qualificationInitiale?:import('../domain/ecarts').QualificationPaiement;
  qualificationCourante?:import('../domain/ecarts').QualificationPaiement;
  correctionDe?:string;
  affectations?:{source:import('../domain/resultatsTypes').ReferenceEcheance;montant:number;lien?:boolean}[];
  /** Lignes d’une liste liées à d’autres dépenses prévues : elles les règlent sans nouveau mouvement. */
  liaisons?:import('../domain/resultatsTypes').LiaisonPaiement[];
  liaisonsBudget?:{chargeId:string;debutISO:string;finISO:string;plafond:number;montant:number;utilisationISO:string}[];
  typeSource?:import('../domain/resultatsTypes').TypeSourceFinanciere; occurrenceISO?:string; montantCredite?:number; annulePar?:string; annulationDe?:string;
  programmeId?: string;
  operationProgrammeId?: string;
  comptePaiement?: 'principal' | 'programme';
  id: string;
  date: string;
  chargeId: string;
  libelle: string;
  montantPrevu: number;
  montantReel: number;
  imprévu: boolean;
}

export interface PeriodeAnalyse {
  valeur: number;
  unite: 'mois' | 'jours' | 'ans';
}

export interface UserProfile {
  nom: string;
  telephone: string;
}

export type PeriodeDessinType = 'Fixe' | 'Mobile';

export interface OnboardingData {
  soldeInitial: number;
  periodeType: PeriodeDessinType;
  dateDebutISO: string;
  nbMois: number;
  dateFinISO: string;
}

export interface AppStore {
  comptabilite?:ComptabiliteF4;
  executerCompte:(c:CommandeCompte)=>void;
  executerFenetre:(c:import('../domain/fenetresArgent').CommandeFenetre)=>void;
  preferencesIcones?:import('../domain/icones').PreferencesIcones;
  preferencesAlertes?:{emprunts:boolean};
  creerMiniDepuisOperation:(id:string,finISO:string)=>void;
  lotsSaisie?:string[];
  /** Listes de dépenses. Champ facultatif : un compte sans liste reste inchangé. */
  listesDepenses?:Record<string,ListeDepense>;
  brouillonsListes?:Record<string,BrouillonListe>;
  listesModeles?:Record<string,LigneListe[]>;
  /** Listes envoyées à un proche pour validation, par clé contexte|liste. */
  validationsListes?:Record<string,SuiviValidation>;
  suivreValidation:(cle:string,suivi?:SuiviValidation)=>void;
  executerValidationGroupe:(cle:string)=>void;
  sauverListeModele:(cle:string,lignes?:LigneListe[])=>void;
  sauverBrouillonListe:(contexte:string,b?:BrouillonListe)=>void;
  ecrireListe:(liste:ListeDepense,id:string)=>void;
  cloturerListe:(liste:ListeDepense,id:string,reportISO?:string)=>void;
  attacherListe:(contexte:string,operationId:string,b:BrouillonListe,options?:{categorie?:string;compteId?:string})=>void;
  enregistrerLotSaisie:(contexte:string,id:string,lignes:LigneSaisie[],origine?:DetailsOperation['origine'])=>void;
  suggestionsSaisie?:MemoireSuggestions;
  memoriserSuggestion:(zone:string,texte:string)=>void;
  effacerSuggestions:()=>void;
  preferencesSaisie?:PreferencesSaisie;
  brouillonsSaisie?:Record<string,BrouillonSaisie>;
  detailsOperations?:Record<string,DetailsOperation>;
  setPreferencesSaisie:(v:Partial<PreferencesSaisie>)=>void;
  sauverBrouillonSaisie:(contexte:string,v:BrouillonSaisie|null)=>void;
  sauverDetailsOperation:(v:DetailsOperation)=>void;
  contexteRevision?:boolean;
  mouvementsSolde?:MouvementSolde[];
  revisionsPlan?:RevisionPlan[];
  diagnosticsPlan?:DiagnosticPlan[];
  integrerPrevision:(id:string)=>void;
  plansAjustement?:PlanAjustement[];
  horizonResultats?:HorizonAnalyse;
  setHorizonResultats:(horizon:HorizonAnalyse)=>void;
  horizonsMini?:Record<string,HorizonAnalyse>;
  setHorizonMini:(id:string,horizon:HorizonAnalyse)=>void;
  diagnosticMiniPourHorizon?:(finISO:string,referenceISO?:string)=>Diagnostic;
  echeancesMini?:import('../domain/echeances').EcheanceResultat[];
  constatsPlacements?:ConstatPlacement[];
  constaterPlacement:(c:CommandeConstatPlacement)=>void;
  revuesPeriodiques?:RevuePeriode[];
  executerRevue:(commande:CommandeRevue)=>void;
  suiviFinancier:RegistreResultats;
  executerFinancier:(commande:CommandeFinanciere)=>void;
  executerFinanciers:(commandes:CommandeFinanciere[])=>void;
  /** Codes courts des comptes (C01, E01, T01, CF01), attribués une fois pour toutes. */
  codesComptes?:Record<string,string>;
  reglerCourse:(c:Parameters<typeof reglerCourse>[1])=>void;
  abandonnerPret:(c:Parameters<typeof abandonnerPret>[1])=>void;
  /** Ajoute, modifie et retire les lignes d’un poste en une seule révision du plan. */
  ecrireSerie:(cle:'entrees'|'epargnesRegulieres'|'investissements',ecritures:{ajouts?:any[];modifications?:any[];retraits?:string[]})=>void;
  contexteMini?: {id:string;titre:string;debutISO:string;finISO:string};
  diagnosticMini?: Diagnostic;
  simulerMini?: (charges:Charge[])=>Diagnostic;
  enregistrerOperationMini?: (libelle:string,montant:number,dateISO:string)=>void;
  previsionsMini?: (vue:import('../domain/periode').PeriodeVue,reference:Date)=>ReturnType<typeof import('../domain/periode').depensesPrevues>;
  gererFondsMini?:()=>void;
  ouvrirOperationMini?: (ligneId?:string,dateISO?:string)=>void;
  programmes: ProgrammesState;
  executerProgramme: (commande: CommandeProgramme) => void;
  profile: UserProfile;
  onboardingDone: boolean;
  onboardingData: OnboardingData;

  charges: Charge[];
  engagements: Engagement[];
  besoins: Besoin[];
  entrees: EntreeFinanciere[];
  soldeActuel: number;

  // Nouveaux modules
  epargne: Epargne;
  epargnesRegulieres: EpargneReguliere[];
  investissements: Investissement[];
  imprevus: Imprevu[];
  journal: JournalEntry[];
  ajustementsSolde: AjustementSolde[];

  periodeAnalyse: PeriodeAnalyse;
  analyseEffectuee: boolean;

  /** Granularité du suivi budgétaire : au jour le jour, par semaine ou par mois. */
  suiviPeriode: 'jour' | 'semaine' | 'mois';
  setSuiviPeriode: (periode: 'jour' | 'semaine' | 'mois') => void;

  validations: ValidationSuivi[];
  phaseActuelle: 'consultation' | 'analyse' | 'ajustement' | 'suivi';

  setProfile: (p: UserProfile) => void;
  setOnboardingDone: (v: boolean) => void;
  saveOnboardingData: (data: {
    solde: number;
    periodeType: PeriodeDessinType;
    dateDebut: Date;
    nbMois: number;
  }) => void;

  setSoldeActuel: (montant: number) => void;
  ajusterSolde: (nouveauSolde: number, justification?: string) => void;

  addCharge: (charge: Omit<Charge, 'id'>) => void;
  updateCharge: (id: string, charge: Partial<Charge>) => void;
  /** Budget sur une période, puis retour au réglage habituel. L’écran montre l’effet avant de confirmer. */
  passerEnBudget: (demande: import('../domain/passerEnBudget').DemandeBudget) => void;
  annulerPassageEnBudget: (chargeId: string, debutISO: string) => void;
  /** Impute un paiement d'avance sur les prochaines occurrences d'une charge. */
  payerParAvance: (chargeId: string, montant: number) => void;
  /**
   * Solde une échéance précise (paiement partiel ou sélection explicite).
   * Le montant est crédité sur cette date uniquement : la projection ne compte
   * plus que le reste dû, sans créer de dette en double.
   */
  crediterEcheance: (chargeId: string, dateISO: string, montant: number) => void;

  /** Politique par défaut pour les échéances passées sans règlement. */
  politiqueImpayes: 'auto_echeance' | 'confirmation' | 'ignorer';
  setPolitiqueImpayes: (politique: 'auto_echeance' | 'confirmation' | 'ignorer') => void;
  /** Clés « chargeId|date » des échéances volontairement ignorées. */
  impayesIgnores: string[];
  ignorerImpaye: (cle: string) => void;

  /** Échéances effectivement réglées (section « Réglé » du plan). */
  reglements: {
    id: string;
    chargeId: string;
    libelle: string;
    dateISO: string;
    montant: number;
    regleLe: string;
  }[];
  annulerReglement: (id: string) => void;
  /** Enregistre un paiement libre (sans charge associée) dans la section « Réglé ». */
  enregistrerReglementLibre: (libelle: string, montant: number, dateISO: string) => void;

  /** Écarts de solde validés sans justification complète (à traiter plus tard). */
  /** Rappels écrits par la personne, affichés derrière la cloche. */
  rappelsPerso?: { id: string; texte: string }[];
  ecartsNonJustifies: { id: string; dateHeure: string; montant: number; sens: 'entree' | 'sortie';compteId?:string;rapprochementId?:string }[];
  ajouterEcartNonJustifie: (montant: number, sens: 'entree' | 'sortie') => void;

  /** Autorise plusieurs règlements par jour pour les dépenses variables. */
  variablesRepetables: boolean;
  setVariablesRepetables: (valeur: boolean) => void;
  deleteCharge: (id: string) => void;

  // Paiement échelonné (charges & engagements)
  addEcheanceCharge: (chargeId: string, e: Omit<Echeance, 'id'>) => void;
  removeEcheanceCharge: (chargeId: string, echeanceId: string) => void;
  addEcheanceEngagement: (engagementId: string, e: Omit<Echeance, 'id'>) => void;
  removeEcheanceEngagement: (engagementId: string, echeanceId: string) => void;

  // Tranches / exceptions / exclusions
  setTranchesHebdo: (chargeId: string, tranches: TrancheHebdo[]) => void;
  addPeriodeException: (chargeId: string, pe: Omit<PeriodeException, 'id'>) => void;
  removePeriodeException: (chargeId: string, peId: string) => void;
  addPeriodeExclusion: (chargeId: string, pe: Omit<PeriodeExclusion, 'id'>) => void;
  removePeriodeExclusion: (chargeId: string, peId: string) => void;

  addEngagement: (eng: Omit<Engagement, 'id'>) => void;
  updateEngagement: (id: string, eng: Partial<Engagement>) => void;
  /** Fixe ce qui reste dû après un paiement ; zéro retire la somme si rien n’en a été payé. */
  definirResteDu: (operationId: string, reste: number, libelle: string) => void;
  deleteEngagement: (id: string) => void;

  addBesoin: (besoin: Omit<Besoin, 'id'>) => void;
  /** Marque un besoin comme réalisé : il cesse de peser sur la projection. */
  marquerBesoinRealise: (id: string) => void;
  updateBesoin: (id: string, besoin: Partial<Besoin>) => void;
  deleteBesoin: (id: string) => void;

  addEntree: (entree: Omit<EntreeFinanciere, 'id'>) => void;
  updateEntree: (id: string, entree: Partial<EntreeFinanciere>) => void;
  deleteEntree: (id: string) => void;

  // Épargne
  transfererVersEpargne: (montant: number, type: 'epargne_pure' | 'investissement', commentaire?: string, options?:OptionsTransfertEpargne) => void;
  transfererVersDisponible: (montant: number, commentaire?: string, options?:OptionsTransfertEpargne) => void;

  // Règles d'épargne régulière
  addEpargneReguliere: (regle: Omit<EpargneReguliere, 'id'>) => void;
  updateEpargneReguliere: (id: string, regle: Partial<EpargneReguliere>) => void;
  deleteEpargneReguliere: (id: string) => void;

  // Investissements
  addInvestissement: (inv: Omit<Investissement, 'id'>) => void;
  updateInvestissement: (id: string, inv: Partial<Investissement>) => void;
  deleteInvestissement: (id: string) => void;
  encaisserRetourInvestissement: (id: string, versEpargne: boolean,compteId?:string) => void;

  // Imprévus
  addImprevu: (imp: Omit<Imprevu, 'id'>) => void;
  updateImprevu: (id: string, imp: Partial<Imprevu>) => void;
  deleteImprevu: (id: string) => void;
  convertirImprevuEnCharge: (id: string) => void;

  // Journal
  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'dateHeure'>) => void;

  setPeriodeAnalyse: (p: PeriodeAnalyse) => void;
  setAnalyseEffectuee: (v: boolean) => void;

  addValidation: (v: Omit<ValidationSuivi, 'id'>) => void;
  updateValidation: (id: string, v: Partial<ValidationSuivi>) => void;

  setPhase: (phase: AppStore['phaseActuelle']) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

const defaultOnboardingData: OnboardingData = {
  soldeInitial: 0,
  periodeType: 'Fixe',
  dateDebutISO: new Date().toISOString(),
  nbMois: 5,
  dateFinISO: addMonths(new Date(), 5).toISOString(),
};

/** Trace uniforme : toute mutation métier laisse une entrée de journal. */
function tracer(
  typeObjet: JournalEntry['typeObjet'],
  libelle: string,
  ancienneValeur?: unknown,
  nouvelleValeur?: unknown,
): JournalEntry {
  return {
    id: uid(),
    dateHeure: new Date().toISOString(),
    typeObjet,
    libelle,
    ancienneValeur,
    nouvelleValeur,
    periodeDebut: new Date().toISOString(),
  };
}

/** Une copie de travail réutilise exactement les mutateurs, sans persistance ni écritures réelles. */
export const initialiserF4:StateCreator<AppStore>=(setBrut,get)=>{
 const set:typeof setBrut=((partial:Partial<AppStore>|((s:AppStore)=>Partial<AppStore>))=>setBrut(avant=>{
  let patch=typeof partial==='function'?partial(avant):partial;
  patch=synchroniserComptes(avant,patch);
  if(patch.validations||patch.suiviFinancier){let details=patch.detailsOperations||avant.detailsOperations;for(const v of patch.validations||[]){if(avant.validations.some(a=>a.id===v.id))continue;const contexte=v.programmeId||'personnel',source=v.correctionDe||v.qualificationInitiale?.affectations[0]?.source.id,ancien=source?details?.[contexte+'|'+source]:undefined;if(ancien&&!details?.[contexte+'|'+v.id])details={...details,[contexte+'|'+v.id]:{...ancien,operationId:v.id}};}for(const e of patch.suiviFinancier?.encaissements||[]){const source=e.correctionDe||e.entreeId,ancien=source?details?.['personnel|'+source]:undefined;if(ancien&&!details?.['personnel|'+e.id])details={...details,['personnel|'+e.id]:{...ancien,operationId:e.id}};}if(details!==avant.detailsOperations)patch={...patch,detailsOperations:details};}
  if(patch.validations&&patch.validations!==avant.validations)patch={...patch,...suivreReprises({...avant,...patch})};
  if(patch.validations&&patch.validations!==avant.validations||patch.programmes&&patch.programmes.operations!==avant.programmes.operations)patch={...patch,...suivreListes(avant,{...avant,...patch})};
  const journal=completerJournal(avant,patch);if(journal!==avant.journal&&journal!==patch.journal)patch={...patch,journal};
  const flux=tracerVariationsSolde(avant,{...avant,...patch});
  return flux.length?{...patch,mouvementsSolde:[...(avant.mouvementsSolde||[]),...flux]}:patch;
 })) as typeof setBrut;
 return ({
      comptabilite:undefined,executerCompte:c=>set(s=>appliquerCommandeCompte(s,c)),
      executerFenetre:c=>set(s=>appliquerFenetre(s,c)),
      creerMiniDepuisOperation:(id,finISO)=>set(s=>miniDepuisOperation(s,id,finISO)),
      suivreValidation:(cle,suivi)=>set(s=>{const v={...s.validationsListes};if(suivi)v[cle]=suivi;else delete v[cle];return{validationsListes:v};}),
      executerValidationGroupe:cle=>set(s=>executerGroupe(s,cle)),
      sauverListeModele:(cle,lignes)=>set(s=>{const l={...s.listesModeles};if(lignes?.length)l[cle]=lignes;else delete l[cle];return{listesModeles:l};}),
      sauverBrouillonListe:(contexte,b)=>set(s=>{const l={...s.brouillonsListes};if(b&&(b.lignes.length||b.titre))l[contexte]=b;else delete l[contexte];return{brouillonsListes:l};}),
      ecrireListe:(liste,id)=>set(s=>ecrireListe(s,liste,id)),cloturerListe:(liste,id,reportISO)=>set(s=>cloturerListe(s,liste,id,reportISO)),attacherListe:(contexte,operationId,b,options)=>set(s=>attacherListe(s,contexte,operationId,b,options)),
      lotsSaisie:[],enregistrerLotSaisie:(contexte,id,lignes,origine)=>set(s=>preparerLotSaisie(s,contexte,id,lignes,origine)),
      suggestionsSaisie:memoireSuggestionsVide(),
      memoriserSuggestion:(zone,texte)=>{const votes=consommerChoixSuggestions(zone);if(get().preferencesSaisie?.apprentissage===false||get().suggestionsSaisie&&get().suggestionsSaisie?.version!==1)return;set(s=>({suggestionsSaisie:apprendreSuggestion(s.suggestionsSaisie,zone,texte,votes)}));},
      effacerSuggestions:()=>set({suggestionsSaisie:memoireSuggestionsVide()}),
      preferencesSaisie:preferencesSaisieDefaut,brouillonsSaisie:{},detailsOperations:{},
      setPreferencesSaisie:v=>set(s=>({preferencesSaisie:{...preferencesSaisieDefaut,...s.preferencesSaisie,...v},journal:[...s.journal,tracer('validation','Préférences de saisie',s.preferencesSaisie,v)]})),
      sauverBrouillonSaisie:(contexte,v)=>set(s=>{const b={...s.brouillonsSaisie};if(v)b[contexte]=v;else delete b[contexte];return{brouillonsSaisie:b};}),
      sauverDetailsOperation:v=>set(s=>{const paiement=s.validations.find(x=>x.id===v.operationId),reception=s.suiviFinancier.encaissements.find(x=>x.id===v.operationId),mini=s.programmes.operations.find(x=>x.id===v.operationId&&x.programmeId===v.contexte),prevision=[...s.charges,...s.entrees].find(x=>x.id===v.operationId);validerVentilation(v.details,paiement?.montantReel??reception?.montant??mini?.montant??prevision?.montant,s.detailsOperations?.[v.contexte+'|'+v.operationId]?.details.reduce((n,d)=>n+d.montant,0));const cle=v.contexte+'|'+v.operationId;return{detailsOperations:{...s.detailsOperations,[cle]:v},journal:[...s.journal,{...tracer('validation','Détails de l’opération',s.detailsOperations?.[cle]||null,v),nouvelleValeur:{...v,contexte:v.contexte}}]};}),
      mouvementsSolde:[],revisionsPlan:[],diagnosticsPlan:[],
      integrerPrevision:id=>{if(get().engagements.some(e=>e.id===id)){get().updateEngagement(id,{planification:{etat:'confirmee'}});return;}if(get().besoins.some(b=>b.id===id)){get().updateBesoin(id,{planification:{etat:'confirmee'}});return;}const c=get().charges.find(c=>c.id===id);if(c)get().updateCharge(id,{dateEffet:c.dateEffet,planification:{etat:'confirmee'}});else{const e=get().entrees.find(e=>e.id===id);if(!e)throw Error('Prévision introuvable.');get().updateEntree(id,{planification:{etat:'confirmee'}});}},
      plansAjustement:[],
      horizonResultats:{mode:'mobile',mois:1},
      horizonsMini:{},
      setHorizonMini:(id,horizon)=>set(s=>({horizonsMini:{...s.horizonsMini,[id]:horizon}})),
      setHorizonResultats:horizon=>set({horizonResultats:horizon}),
      constatsPlacements:[],
      constaterPlacement:c=>set(s=>appliquerConstatPlacement(s,c)),
      revuesPeriodiques:[],
      executerRevue:commande=>set(etat=>appliquerRevue(etat,commande)),
      suiviFinancier:registreVide(),
      executerFinancier:(commande)=>set(etat=>appliquerCommandeFinanciere(etat,commande)),
      executerFinanciers:commandes=>set(etat=>commandes.reduce((vue,commande)=>({...vue,...appliquerCommandeFinanciere(vue,commande)}),etat)),
      reglerCourse:c=>set(s=>reglerCourse(s,c)),
      abandonnerPret:c=>set(s=>abandonnerPret(s,c)),
      programmes: programmesVides(),
      executerProgramme: (commande) => { set((etat) => appliquerCommandeProgramme(etat, commande)); },
      profile: { nom: '', telephone: '' },
      onboardingDone: trial,
      onboardingData: defaultOnboardingData,

      charges: [],
      engagements: [],
      besoins: [],
      entrees: [],
      soldeActuel: trial?320000:0,

      epargne: { solde: 0, transferts: [] },
      epargnesRegulieres: [],
      investissements: [],
      imprevus: [],
      journal: [],
      ajustementsSolde: [],

      periodeAnalyse: { valeur: 1, unite: 'mois' },
      analyseEffectuee: false,

      suiviPeriode: 'jour',
      setSuiviPeriode: (periode) => set({ suiviPeriode: periode }),

      validations: [],
      phaseActuelle: 'consultation',

      setProfile: (p) => set({ profile: p }),
      setOnboardingDone: (v) => set({ onboardingDone: v }),

      saveOnboardingData: ({ solde, periodeType, dateDebut, nbMois }) => {
        const dateFin = addMonths(dateDebut, nbMois);
        set({
          onboardingData: {
            soldeInitial: solde,
            periodeType,
            dateDebutISO: dateDebut.toISOString(),
            nbMois,
            dateFinISO: dateFin.toISOString(),
          },
          soldeActuel: solde,
          periodeAnalyse: { valeur: nbMois, unite: 'mois' },
          onboardingDone: true,
        });
      },

      setSoldeActuel: (montant) => set({ soldeActuel: montant }),

      // ── Ajustement manuel du solde (section 2 du cahier des charges) ──
      ajusterSolde: (nouveauSolde, justification) => {
        const { soldeActuel, ajustementsSolde, journal } = get();
        const difference = nouveauSolde - soldeActuel;
        const sens = difference < 0 ? 'depense_non_justifiee' : 'entree_a_justifier';
        const entry: AjustementSolde = {
          id: uid(),
          date: new Date().toISOString(),
          ancienSolde: soldeActuel,
          nouveauSolde,
          difference,
          sens,
          justification,
        };
        const journalEntry: JournalEntry = {
          id: uid(),
          dateHeure: new Date().toISOString(),
          typeObjet: 'solde',
          libelle: 'Ajustement manuel du solde',
          ancienneValeur: soldeActuel,
          nouvelleValeur: nouveauSolde,
          differenceEstimee: difference,
          commentaire: justification,
        };
        set({
          soldeActuel: nouveauSolde,
          ajustementsSolde: [...ajustementsSolde, entry],
          journal: [...journal, journalEntry],
        });
      },

      addCharge: (c) => {
        const saisie: Charge = { ...c, id: uid(), dateEffet: c.dateEffet || jourISO() };
        const charge: Charge = saisie.repere ? suivreSalaire(get(), saisie, jourISO()) : saisie;
        verifierParametrageBudget(get(),charge);
        set((s) => ({
          charges: [...s.charges, charge],
          journal: [...s.journal, tracer('charge', charge.libelle, undefined, charge)],
        }));
      },
      passerEnBudget: demande => set(s=>{const apres=preparerBudgetTemporaire(s,demande);return {charges:apres.charges,journal:apres.journal};}),
      annulerPassageEnBudget: (chargeId, debutISO) => set(s=>{const apres=annulerBudgetTemporaire(s,chargeId,debutISO);return {charges:apres.charges,journal:apres.journal};}),

      updateCharge: (id, c) => {
        const { charges, journal } = get();
        const old = charges.find(x => x.id === id);
        if(old)verifierParametrageBudget(get(),{...old,...c,dateEffet:c.dateEffet||jourISO()});
        // Un rythme ou un montant réglé à la main ne suit plus le salaire.
        if(old?.repere&&(['periode','jourDuMois','montant','dateDebut','dateSpecifique'] as const).some(k=>k in c&&c[k]!==old[k]))c={...c,repere:undefined};
        if(get().onboardingDone&&c.dateEffet&&c.dateEffet.slice(0,10)<jourISO()&&Object.keys(c).some(k=>!['dateEffet','planification'].includes(k)))throw Error('Le paramétrage s’applique seulement aujourd’hui ou dans le futur. Corrigez une saisie passée depuis son historique.');
        set((s) => ({
          // Non-rétroactivité : on ne touche jamais aux échéances déjà passées/payées,
          // on ne fait que remplacer la config à partir de la date d'effet fournie (ou maintenant).
          charges: s.charges.map((x) => x.id === id ? { ...x, ...c, dateEffet: c.dateEffet || jourISO() } : x),
          journal: [...journal, {
            id: uid(), dateHeure: new Date().toISOString(),
            typeObjet: 'charge', libelle: old?.libelle || id,
            ancienneValeur: old, nouvelleValeur: { ...old, ...c },
            periodeDebut: c.dateEffet || jourISO(),
          }],
        }));
      },

      /**
       * Paiement par avance : la somme payée en plus est imputée sur les
       * prochaines échéances de la charge, qui deviennent alors soldées
       * (réduites ou annulées) dans la projection.
       */
      payerParAvance: (chargeId, montant) => {
        if (montant <= 0) return;
        set((s) => ({
          charges: s.charges.map((charge) => {
            if (charge.id !== chargeId) return charge;

            const avances = [...(charge.avances || [])];
            const sansAvance: Charge = { ...charge, avances: [] };
            let reste = montant;

            const curseur = new Date();
            curseur.setHours(0, 0, 0, 0);

            for (let decalage = 0; decalage < 420 && reste > 0; decalage += 1) {
              const jourDate = new Date(curseur);
              jourDate.setDate(curseur.getDate() + decalage);
              if (!chargeEstApplicableLeJour(sansAvance, jourDate)) continue;

              const du = getMontantChargePourDate(sansAvance, jourDate);
              if (du <= 0) continue;

              const jour = `${jourDate.getFullYear()}-${String(jourDate.getMonth() + 1).padStart(2, '0')}-${String(jourDate.getDate()).padStart(2, '0')}`;
              const credit = Math.min(du, reste);
              const existante = avances.find((avance) => avance.date === jour);

              if (existante) existante.montant += credit;
              else avances.push({ date: jour, montant: credit });

              reste -= credit;
            }

            return { ...charge, avances };
          }),
        }));
      },

      crediterEcheance: (chargeId, dateISO, montant) => {
        if (montant <= 0) return;
        set((s) => {
          const charge = s.charges.find((item) => item.id === chargeId);
          const reglement = {
            id: uid(),
            chargeId,
            libelle: charge?.libelle || chargeId,
            dateISO,
            montant,
            regleLe: new Date().toISOString(),
          };
          return {
            reglements: [...s.reglements, reglement],
            charges: s.charges.map((item) => {
              if (item.id !== chargeId) return item;
              const avances = (item.avances || []).map(a=>({...a}));
              const existante = avances.find((avance) => avance.date === dateISO);
              if (existante) existante.montant += montant;
              else avances.push({ date: dateISO, montant });
              return { ...item, avances };
            }),
          };
        });
      },

      deleteCharge: (id) => {
        if(get().programmes.items.some(p=>p.source?.type==='charge'&&p.source.id===id))throw Error('Cette source est liée à un programme et doit être conservée.');
        const ancienne = get().charges.find((x) => x.id === id);
        set((s) => ({
          charges: s.charges.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('charge', ancienne?.libelle || id, ancienne, undefined)],
        }));
      },

      politiqueImpayes: 'confirmation',
      setPolitiqueImpayes: (politique) => set({ politiqueImpayes: politique }),
      impayesIgnores: [],
      ignorerImpaye: (cle) =>
        set((s) => ({ impayesIgnores: s.impayesIgnores.includes(cle) ? s.impayesIgnores : [...s.impayesIgnores, cle] })),

      variablesRepetables: true,
      setVariablesRepetables: (valeur) => set({ variablesRepetables: valeur }),

      reglements: [],
      ecartsNonJustifies: [],
      rappelsPerso: [],
      ajouterEcartNonJustifie: (montant, sens) => {
        if (montant <= 0) return;
        set((s) => ({
          ecartsNonJustifies: [
            ...s.ecartsNonJustifies,
            { id: uid(), dateHeure: new Date().toISOString(), montant, sens },
          ],
        }));
      },
      enregistrerReglementLibre: (libelle, montant, dateISO) => {
        if (montant <= 0) return;
        set((s) => ({
          reglements: [
            ...s.reglements,
            {
              id: uid(),
              chargeId: '',
              libelle,
              dateISO,
              montant,
              regleLe: new Date().toISOString(),
            },
          ],
        }));
      },
      annulerReglement: (id) => {
        const etat=get();
        const paiement=etat.validations.find(v=>(v.id===id||id.startsWith(v.id+'-avance-'))&&etat.suiviFinancier.commandes.includes(v.id));
        if(paiement){set(appliquerCommandeFinanciere(etat,{id:uid(),type:'annuler_paiement',validationId:paiement.id,motif:'Annulation du règlement depuis le plan'}));return;}
        const reglement = etat.reglements.find((item) => item.id === id);
        if (!reglement) return;
        set((s) => ({
          reglements: s.reglements.filter((item) => item.id !== id),
          // On retire le crédit correspondant : l'échéance revient dans le plan.
          charges: reglement.chargeId
            ? s.charges.map((charge) => {
                if (charge.id !== reglement.chargeId) return charge;
                const avances = (charge.avances || [])
                  .map((avance) =>
                    avance.date === reglement.dateISO
                      ? { ...avance, montant: avance.montant - reglement.montant }
                      : avance,
                  )
                  .filter((avance) => avance.montant > 0);
                return { ...charge, avances };
              })
            : s.charges,
          journal: [
            ...s.journal,
            tracer('charge', `Annulation règlement — ${reglement.libelle}`, reglement, undefined),
          ],
        }));
      },

      // ── Paiement échelonné ──
      addEcheanceCharge: (chargeId, e) => set((s) => ({
        charges: s.charges.map(c => c.id === chargeId
          ? { ...c, echeances: [...(c.echeances || []), { ...e, id: uid() }] }
          : c),
      })),
      removeEcheanceCharge: (chargeId, echeanceId) => set((s) => ({
        charges: s.charges.map(c => c.id === chargeId
          ? { ...c, echeances: (c.echeances || []).filter(e => e.id !== echeanceId) }
          : c),
      })),
      addEcheanceEngagement: (engagementId, e) => set((s) => ({
        engagements: s.engagements.map(en => en.id === engagementId
          ? { ...en, echeances: [...(en.echeances || []), { ...e, id: uid() }] }
          : en),
      })),
      removeEcheanceEngagement: (engagementId, echeanceId) => set((s) => ({
        engagements: s.engagements.map(en => en.id === engagementId
          ? { ...en, echeances: (en.echeances || []).filter(e => e.id !== echeanceId) }
          : en),
      })),

      // ── Tranches par défaut / exceptions / exclusions ──
      setTranchesHebdo: (chargeId, tranches) => set((s) => ({
        charges: s.charges.map(c => c.id === chargeId ? { ...c, tranchesHebdo: tranches } : c),
      })),
      addPeriodeException: (chargeId, pe) => set((s) => ({
        charges: s.charges.map(c => c.id === chargeId
          ? { ...c, periodesException: [...(c.periodesException || []), { ...pe, id: uid() }] }
          : c),
      })),
      removePeriodeException: (chargeId, peId) => set((s) => ({
        charges: s.charges.map(c => c.id === chargeId
          ? { ...c, periodesException: (c.periodesException || []).filter(p => p.id !== peId) }
          : c),
      })),
      addPeriodeExclusion: (chargeId, pe) => set((s) => ({
        charges: s.charges.map(c => c.id === chargeId
          ? { ...c, periodesExclusion: [...(c.periodesExclusion || []), { ...pe, id: uid() }] }
          : c),
      })),
      removePeriodeExclusion: (chargeId, peId) => set((s) => ({
        charges: s.charges.map(c => c.id === chargeId
          ? { ...c, periodesExclusion: (c.periodesExclusion || []).filter(p => p.id !== peId) }
          : c),
      })),

      addEngagement: (e) => {
        const engagement: Engagement = { ...e, id: uid() };
        set((s) => ({
          engagements: [...s.engagements, engagement],
          journal: [...s.journal, tracer('engagement', engagement.libelle, undefined, engagement)],
        }));
      },
      updateEngagement: (id, e) => set((s) => {
        const ancien=s.engagements.find(x=>x.id===id);if(!ancien)throw Error('Engagement introuvable.');
        const paye=s.validations.some(v=>!v.annulePar&&!v.annulationDe&&v.montantReel>0&&v.typeSource==='engagement'&&v.chargeId==='engagement:'+id);
        if(paye&&e.datePrevueRemb!==undefined&&e.datePrevueRemb!==ancien.datePrevueRemb)throw Error('Cet engagement a déjà des paiements. Reportez le reste depuis sa fiche d’échéance pour conserver les règlements passés.');
        const montantInitial=e.montant===undefined?ancien.montantInitial:Math.max(0,(ancien.montantInitial??ancien.montant)+e.montant-ancien.montant);
        const nouveau={...ancien,...e,montantInitial};
        // Une date choisie à la main remplace le repère : F4 ne la déplace plus.
        if(e.datePrevueRemb!==undefined&&e.datePrevueRemb!==ancien.datePrevueRemb)nouveau.repere=undefined;
        const engagements=s.engagements.map(x=>x.id===id?nouveau:x),journal=[...s.journal,tracer('engagement',nouveau.libelle,ancien,nouveau)];
        // La liste qui pointe cette somme suit sa nouvelle date.
        const date=e.datePrevueRemb!==ancien.datePrevueRemb&&'datePrevueRemb' in e?dateEngagement(s,nouveau)?.slice(0,10):undefined;
        return date&&s.listesDepenses?{engagements,journal,listesDepenses:Object.fromEntries(Object.entries(s.listesDepenses).map(([k,l])=>[k,l.source?.type==='engagement'&&l.source.id===id?{...l,source:{...l.source,dateISO:date}}:l]))}:{engagements,journal};
      }),
      definirResteDu: (operationId, reste, libelle) => {
        const id='du-'+operationId,du=get().engagements.find(e=>e.id===id),montant=Math.round(reste*100)/100;
        if(!(montant>=0))throw Error('Donnez un montant valide.');
        const retirer=!montant&&du&&(du.montantInitial??du.montant)<=du.montant;
        if(du&&!retirer){if(montant!==du.montant)get().updateEngagement(id,{montant});return;}
        if(!du&&!montant)return;
        const nouveau={id,libelle,montant};
        set(s=>({engagements:retirer?s.engagements.filter(e=>e.id!==id):[...s.engagements,nouveau],journal:[...s.journal,tracer('engagement',libelle,du,retirer?undefined:nouveau)]}));
      },
      deleteEngagement: (id) => {
        if(get().programmes.items.some(p=>p.source?.type==='engagement'&&p.source.id===id))throw Error('Cette source est liée à un programme et doit être conservée.');
        const ancien = get().engagements.find((x) => x.id === id);
        set((s) => ({
          engagements: s.engagements.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('engagement', ancien?.libelle || id, ancien, undefined)],
        }));
      },

      addBesoin: (b) => {
        const besoin: Besoin = { ...b, id: uid() };
        set((s) => ({
          besoins: [...s.besoins, besoin],
          journal: [...s.journal, tracer('besoin', besoin.libelle, undefined, besoin)],
        }));
      },
      updateBesoin: (id, b) => set((s) => {
        const ancien=s.besoins.find(x=>x.id===id);if(!ancien)throw Error('Besoin introuvable.');
        const paye=s.validations.some(v=>!v.annulePar&&!v.annulationDe&&v.montantReel>0&&v.typeSource==='besoin'&&v.chargeId==='besoin:'+id);
        if(paye&&b.datePrevue!==undefined&&b.datePrevue!==ancien.datePrevue)throw Error('Ce besoin a déjà des paiements. Reportez le reste depuis sa fiche d’échéance pour conserver les règlements passés.');
        const montantInitial=b.montant===undefined?ancien.montantInitial:Math.max(0,(ancien.montantInitial??ancien.montant)+b.montant-ancien.montant);
        const nouveau={...ancien,...b,montantInitial};
        if(b.datePrevue!==undefined&&b.datePrevue!==ancien.datePrevue)nouveau.repere=undefined;
        return{besoins:s.besoins.map(x=>x.id===id?nouveau:x),journal:[...s.journal,tracer('besoin',nouveau.libelle,ancien,nouveau)]};
      }),
      marquerBesoinRealise: (id) => {
        const ancien = get().besoins.find((x) => x.id === id);
        set((s) => ({
          besoins: s.besoins.map((x) => (x.id === id ? { ...x, realise: true } : x)),
          journal: [...s.journal, tracer('besoin', ancien?.libelle || id, ancien, { ...ancien, realise: true })],
        }));
      },

      deleteBesoin: (id) => {
        if(get().programmes.items.some(p=>p.source?.type==='besoin'&&p.source.id===id))throw Error('Cette source est liée à un programme et doit être conservée.');
        const ancien = get().besoins.find((x) => x.id === id);
        set((s) => ({
          besoins: s.besoins.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('besoin', ancien?.libelle || id, ancien, undefined)],
        }));
      },

      addEntree: (e) => {
        const entree: EntreeFinanciere = { ...e, id: uid() };
        set((s) => ({
          entrees: [...s.entrees, entree],
          journal: [...s.journal, tracer('entree', entree.libelle, undefined, entree)],
        }));
      },
      updateEntree: (id, e) => set((s) => {const ancienne=s.entrees.find(x=>x.id===id);if(!ancienne)throw Error('Entrée introuvable.');if(ancienne.dejaRecue)throw Error('Cette entrée est déjà reçue. Modifiez la réception depuis son historique pour corriger le solde et conserver la trace.');const nouvelle={...ancienne,...e};return{entrees:s.entrees.map(x=>x.id===id?nouvelle:x),journal:[...s.journal,tracer('entree',nouvelle.libelle,ancienne,nouvelle)]};}),
      deleteEntree: (id) => {
        const ancienne = get().entrees.find((x) => x.id === id);
        set((s) => ({
          entrees: s.entrees.filter((x) => x.id !== id),
          journal: [...s.journal, tracer('entree', ancienne?.libelle || id, ancienne, undefined)],
        }));
      },

      ecrireSerie:(cle,{ajouts=[],modifications=[],retraits=[]})=>{
        const s=get();
        const [ajouter,modifier,retirer]=cle==='entrees'?[s.addEntree,s.updateEntree,s.deleteEntree]:cle==='epargnesRegulieres'?[s.addEpargneReguliere,s.updateEpargneReguliere,s.deleteEpargneReguliere]:[s.addInvestissement,s.updateInvestissement,s.deleteInvestissement];
        for(const x of modifications)(modifier as (id:string,v:any)=>void)(x.id,x);
        for(const id of retraits)retirer(id);
        for(const x of ajouts)(ajouter as (v:any)=>void)(x);
      },

      // ── Épargne (section 3) ──
      transfererVersEpargne: (montant,type,commentaire,options) => set(s=>appliquerTransfertEpargne(s,{...options,id:options?.id||uid(),sens:'vers_epargne',montant,type,commentaire})),
      transfererVersDisponible: (montant,commentaire,options) => set(s=>appliquerTransfertEpargne(s,{...options,id:options?.id||uid(),sens:'vers_solde',montant,commentaire})),

      // ── Règles d'épargne régulière ──
      addEpargneReguliere: (regle) => set((s) => ({
        epargnesRegulieres: [...s.epargnesRegulieres, { ...regle, id: uid() }],
      })),
      updateEpargneReguliere: (id, regle) => set((s) => ({
        epargnesRegulieres: s.epargnesRegulieres.map((r) => (r.id === id ? { ...r, ...regle } : r)),
      })),
      deleteEpargneReguliere: (id) => set((s) => ({
        epargnesRegulieres: s.epargnesRegulieres.filter((r) => r.id !== id),
      })),

      // ── Investissements (section 4) ──
      addInvestissement: (inv) => set((s) => ({ investissements: [...s.investissements, { ...inv, id: uid() }] })),
      updateInvestissement: (id, inv) => set((s) => ({ investissements: s.investissements.map((x) => x.id === id ? { ...x, ...inv } : x) })),
      deleteInvestissement: (id) => set((s) => ({ investissements: s.investissements.filter((x) => x.id !== id) })),

      encaisserRetourInvestissement: (id, versEpargne,compteId) => set(s=>encaisserRetour(s,id,versEpargne,new Date().toISOString(),compteId)),

      // ── Imprévus ──
      addImprevu: (imp) => {
        const imprevu: Imprevu = { ...imp, id: uid() };
        set((s) => ({
          imprevus: [...s.imprevus, imprevu],
          journal: [...s.journal, tracer('imprevu', imprevu.libelle, undefined, imprevu)],
        }));
      },
      updateImprevu: (id, imp) => set((s) => ({ imprevus: s.imprevus.map((x) => x.id === id ? { ...x, ...imp } : x) })),
      deleteImprevu: (id) => set((s) => ({ imprevus: s.imprevus.filter((x) => x.id !== id) })),
      convertirImprevuEnCharge: (id) => {
        const imp=get().imprevus.find(x=>x.id===id);if(!imp)return;
        const lendemain=new Date();lendemain.setDate(lendemain.getDate()+1);
        const date=lendemain.getFullYear()+'-'+String(lendemain.getMonth()+1).padStart(2,'0')+'-'+String(lendemain.getDate()).padStart(2,'0');
        set(etat=>appliquerCommandeFinanciere(etat,{id:uid(),type:'prevoir_depense',imprevuId:id,charge:{id:uid(),libelle:imp.libelle,montant:imp.montant,type:'Variable',periode:'Ponctuel',dateSpecifique:date,dateEffet:date,categorie:imp.categorie}}));
      },

      addJournalEntry: (entry) => set((s) => ({
        journal: [...s.journal, { ...entry, id: uid(), dateHeure: new Date().toISOString() }],
      })),

      setPeriodeAnalyse: (p) => set({ periodeAnalyse: p }),
      setAnalyseEffectuee: (v) => set({ analyseEffectuee: v }),

      addValidation: (v) => set((s) => ({
        validations: [...s.validations, { ...v, id: uid() }],
        journal: [...s.journal, tracer('validation', v.libelle, undefined, v)],
        // §5 : une dépense validée comme imprévue alimente aussi le suivi des imprévus,
        // pour que le tableau de bord et la liste ne divergent pas.
        imprevus: v.imprévu
          ? [
              ...s.imprevus,
              {
                id: uid(),
                date: v.date,
                libelle: v.libelle,
                montant: v.montantReel,
              },
            ]
          : s.imprevus,
      })),
      // Une correction réelle passe aussi par le solde, les affectations et le journal.
      updateValidation: (id, v) => set(s=>{
        const avant=s.validations.find(x=>x.id===id);if(!avant)throw Error('Paiement introuvable.');
        const autorises=['montantReel','date','libelle'];
        if(Object.keys(v).some(k=>!autorises.includes(k)))throw Error('Ouvrez la fiche du paiement pour modifier son affectation ou sa qualification.');
        return appliquerCommandeFinanciere(s,{id:uid(),type:'corriger_paiement',validationId:id,montant:v.montantReel??avant.montantReel,dateISO:v.date??avant.date,libelle:v.libelle??avant.libelle,motif:'Correction depuis la fiche du paiement'});
      }),

      setPhase: (phase) => set({ phaseActuelle: phase }),
    });
};
const methodesPlan=['addCharge','updateCharge','deleteCharge','addEngagement','updateEngagement','deleteEngagement','addBesoin','updateBesoin','deleteBesoin','marquerBesoinRealise','addEntree','updateEntree','deleteEntree','addEpargneReguliere','updateEpargneReguliere','deleteEpargneReguliere','addInvestissement','updateInvestissement','deleteInvestissement','addEcheanceCharge','removeEcheanceCharge','addEcheanceEngagement','removeEcheanceEngagement','setTranchesHebdo','addPeriodeException','removePeriodeException','addPeriodeExclusion','removePeriodeExclusion','setHorizonResultats','setHorizonMini','integrerPrevision','convertirImprevuEnCharge','executerFinancier','executerFinanciers','executerProgramme','ecrireSerie'] as const;
/** Un besoin ou un engagement sans date, ou encore sans montant, ne change rien au plan : pas de révision à confirmer. */
function horsDuPlan(courant:AppStore,methode:string,args:any[]):boolean{
 const type=methode==='addBesoin'||methode==='updateBesoin'?'besoin':methode==='addEngagement'||methode==='updateEngagement'?'engagement':null;
 if(!type)return false;
 const ajout=methode.startsWith('add'),avant:any=ajout?undefined:(type==='besoin'?courant.besoins:courant.engagements).find(x=>x.id===args[0]);
 if(!ajout&&!avant)return false;
 const apres:any={...avant,...args[ajout?0:1]},date=(x:any)=>type==='besoin'?x.datePrevue:x.datePrevueRemb||x.echeances?.length;
 const libre=(x:any)=>!x.echelonne&&(!date(x)||x.montant===0&&!x.montantInitial);
 return libre(apres)&&(ajout||libre(avant));
}
const initialiserPersonnel:StateCreator<AppStore>=(set,get,api)=>{
 const etat=initialiserF4(set,get,api);
 const originaux={...etat};
for(const methode of methodesPlan){const origine=originaux[methode] as (...args:any[])=>unknown;
 (etat as any)[methode]=(...args:any[])=>{
  const courant=get();let contexte='personnel',planification=true;
  if(methode==='executerProgramme'){const c=args[0],p=courant.programmes.items.find(p=>p.id===c.programmeId);contexte=c.programmeId;planification=!!p&&p.statut!=='brouillon'&&['ligne','supprimer_ligne','modifier'].includes(c.type)&&!(c.type==='ligne'&&(c.ligne.planification?.etat==='a_integrer'||c.ligne.configuration?.planification?.etat==='a_integrer'));}
  if(methode==='setHorizonMini')contexte=args[0];
  if(methode==='executerFinancier'||methode==='executerFinanciers'){const cs=methode==='executerFinancier'?[args[0]]:args[0];planification=cs.some((c:any)=>['prevoir_depense','requalifier_historique'].includes(c.type));}
  if(courant.onboardingDone&&planification&&!horsDuPlan(courant,methode,args)&&demanderRevisionPlan({methode,args,contexte}))return;
  return origine(...args);
 };
}

 return etat;
};
const usePersonalStore = create<AppStore>()(
  persist<AppStore>(initialiserPersonnel,
    {
      name: invitedTrial?'f4-connect-invitation-v1':trial?'f4-connect-essai-v1':'miniF4-storage-v2',
      storage:createJSONStorage(()=>stockageSur),
      onRehydrateStorage:debutOuverture,
      merge: (persisted, current) => {
        const ancien = (persisted || {}) as Partial<AppStore>;
        return { ...current, ...ancien, programmes: normaliserProgrammes(ancien.programmes),suiviFinancier:normaliserRegistre(ancien.suiviFinancier) };
      },
    }
  )
);

export function donneesF4(s:AppStore):Partial<AppStore>{return JSON.parse(JSON.stringify(s));}
export function copieF4(s:AppStore){const copie=createStore<AppStore>()(initialiserF4);copie.setState(donneesF4(s));return copie;}

export const RacineF4Context=createContext<StoreApi<AppStore>|null>(null);
export const useRacineF4=()=>useContext(RacineF4Context)||usePersonalStore;
export const F4StoreContext = createContext<AppStore|null>(null);
function useScopedStore<T=AppStore>(selector?: (state:AppStore)=>T):T {
 const personnel=usePersonalStore();
 const transaction=useContext(RacineF4Context);
 const contexte=useContext(F4StoreContext)||transaction?.getState();
 return selector?selector(contexte||personnel):(contexte||personnel) as T;
}
export const useAppStore = Object.assign(useScopedStore, {getState:usePersonalStore.getState,setState:usePersonalStore.setState,subscribe:usePersonalStore.subscribe,persist:usePersonalStore.persist});

export {
  chargeEstApplicableLeJour,
  getMontantChargePourDate,
  calculerTotalMensuelCharge,
} from '../domain/charges';

// Les codes ne s’écrivent qu’après la relecture complète des données locales.
const completerCodes=()=>{if(etatOuverture().statut!=='prete')return;const codes=codesACompleter(useAppStore.getState());if(codes)useAppStore.setState({codesComptes:codes});};
useAppStore.subscribe(completerCodes);suivreOuverture(completerCodes);
