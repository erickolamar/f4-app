// ─────────────────────────────────────────────────────────────
// SuiviTypes.ts
// Types et interfaces pour le module Suivi (Phase 4)
// ─────────────────────────────────────────────────────────────

export interface DuJourPrevu {
  id: string;
  libelle: string;
  categorie?: string;
  montantPrevu: number;
  chargeId: string;
  ordre: number;          // Pour l'ordre chronologique
  heureEstimee?: string;  // ex: "09:30"
  validated: boolean;     // Déjà validée ou non?
  validations: ValidationJour[]; // Validations multiples du même libellé
}

export interface ValidationJour {
  id: string;
  montantReel: number;
  heure: string;         // Heure de validation (HH:mm)
  estImprevu: boolean;   // False pour validation, true pour imprévu ajouté
}

export interface TransactionAffichee {
  id: string;
  heure: string;
  libelle: string;
  categorie?: string;
  montantReel: number;
  soldeApres: number;
  imprevu: boolean;
  ordre: number;
}

export interface ResumJournalier {
  dateISO: string;
  totalPrevu: number;
  totalReel: number;
  totalImprevu: number;
  economiesRealisees: number; // totalPrevu - totalReel (positif = économie)
  isfAvant: number;
  isfApres: number;
  jdAvant: string;
  jdApres: string;
  transactions: TransactionAffichee[];
}

export interface ModalState {
  type: 'none' | 'search_libelle' | 'choose_label' | 'alert_imprevu' | 'alert_superieure' | 'resume_jour';
  data?: any;
}

export interface AlerteImprevuData {
  libelle: string;
  categorie?: string;
  montant: number;
  chargeId?: string;
  isfAvant: number;
  isfApres: number;
  jdAvantLabel: string;
  jdApresLabel: string;
}

export interface AlerteSuperieureData {
  libelle: string;
  categorie?: string;
  montant: number;
  montantHabituel: number;
  chargeId?: string;
}

export interface ChoixDuLivre {
  libelle: string;
  categorie: string;
  montantHabituel: number;
  chargeId?: string;
  estImprevu: boolean; // true si créé on-the-fly
}

// États du flux de saisie
export type FluxSaisie = 'idle' | 'montant_saisi' | 'libelle_choisi' | 'validation_en_cours';

// Modes d'entrée des dépenses
export type ModeEntree = 'montant_libelle' | 'validation_prevue';