import type {Planification} from '../domain/revisionTypes';
import type {Charge, Engagement, Besoin, EntreeFinanciere} from '../store/useAppStore';
export type SourceProgramme = { type: 'charge' | 'besoin' | 'engagement'; id: string; dateISO: string };
export type StatutProgramme = 'brouillon' | 'planifie' | 'en_cours' | 'suspendu' | 'termine';
export type ModeProgramme = 'reserve' | 'transfert' | 'plus_tard';
export interface Programme {
 reportsConnect?:Record<string,string>;
 origineOperationId?:string;operationSourceCouranteId?:string;
 observation?:{debutISO:string;finISO:string};
 id: string; titre: string; budget: number; debutISO: string; finISO: string;
 mode: ModeProgramme; statut: StatutProgramme; reserve: number; source?: SourceProgramme;
 liaison?: 'lie' | 'independant'; interfaceF4?: boolean;
 createdAt: string; updatedAt: string;
}
export interface LigneProgramme {
 versionsPlanning?:{dateEffet:string;avant:unknown}[];
 verifications?:{dateISO:string;etat:'du'|'non_consomme'}[];
 planification?:Planification;
 id: string; programmeId: string; nature: 'depense' | 'entree'; libelle: string; montant: number;
 dateISO?: string; finISO?: string; frequence: 'Ponctuel' | 'Mensuel' | 'Tous les jours' | 'Hebdomadaire';
 payeur: 'principal' | 'programme'; certain: boolean; categorie?: string; annulee?: boolean;
 rubrique?: 'charge'|'engagement'|'besoin'|'entree'; configuration?: Charge | Engagement | Besoin | EntreeFinanciere;
}
export interface MouvementProgramme {
 compteGestionId?:string;
 id: string; programmeId: string; nature: 'transfert' | 'apport' | 'restitution';
 source: 'principal' | 'externe' | string; destination: 'principal' | string;
 montant: number; dateISO: string; statut: 'prevu' | 'confirme'; certain: boolean; commentaire?: string;
 sourceF4?: boolean; reglementsSource?: string[];
}
export interface OperationProgramme {
 compteGestionId?:string;effetSoldeGestion?:number;
 origineReprise?:boolean;
 qualificationInitiale?:import('../domain/ecarts').QualificationPaiement;
 qualificationCourante?:import('../domain/ecarts').QualificationPaiement;
 correctionDe?:string;
 avancerSurplus?:boolean;
 /** Lignes d’une liste réglant d’autres postes du projet, sans second mouvement. */
 liaisons?:import('../domain/resultatsTypes').LiaisonPaiement[];
 id: string; programmeId: string; nature: 'depense' | 'entree'; compte: 'principal' | 'programme';
 libelle: string; montant: number; dateISO: string; ligneId?: string; occurrenceISO?: string;
 soldeOccurrence: boolean; reserveConsommee?: number; imprevuOrigine: boolean; createdAt: string; annulationDe?: string;
}
export interface EvenementProgramme {
 id: string; programmeId: string; dateHeure: string; action: string; commentaire?: string;
 avant?: unknown; apres?: unknown;
}
export interface RapportProgramme {
 id: string; programmeId: string; generatedAt: string; calculVersion: 1;
 debutISO: string; finISO: string; snapshot: Record<string, any>; cloture: boolean;
}
export interface ProgrammesState {
 connect?:{uid:string;anterieures?:string[];attentes:{id:string;dateISO:string;montant:number;libelle:string}[]};
 schemaVersion: 1; items: Programme[]; lignes: LigneProgramme[]; mouvements: MouvementProgramme[];
 operations: OperationProgramme[]; evenements: EvenementProgramme[]; rapports: RapportProgramme[]; commandes: string[];
}
export interface OccurrenceProgramme { ligne: LigneProgramme; dateISO: string; originalDate?:string; prevu: number; paye: number; reste: number; soldee: boolean }
export type CommandeProgramme = { id: string; programmeId: string; now?: string;compteGestionId?:string } & (
 | {type:'financer';mode?:ModeProgramme;action:{type:'reserver'|'liberer';montant:number}|{type:'mouvement';mouvement:Omit<MouvementProgramme,'id'|'programmeId'>}}
 | { type: 'creer'; titre: string; budget: number; debutISO: string; finISO: string; mode: ModeProgramme; source?: SourceProgramme; interfaceF4?: boolean }
 | { type: 'payer_source'; montant: number }
 | { type: 'synchroniser_source' }
 | { type: 'modifier'; titre: string; budget: number; debutISO: string; finISO: string }
 | { type: 'ligne'; ligne: Omit<LigneProgramme, 'programmeId'> }
 | { type:'verifier_echeance';ligneId:string;dateISO:string;etat:'du'|'non_consomme' }
 | { type: 'supprimer_ligne'; ligneId: string }
 | { type: 'mode'; mode: ModeProgramme }
 | { type: 'reserver'; montant: number }
 | { type: 'liberer'; montant: number }
 | { type: 'mouvement'; mouvement: Omit<MouvementProgramme, 'id' | 'programmeId'> }
 | { type: 'confirmer_mouvement'; mouvementId: string; dateISO: string }
 | { type: 'supprimer_mouvement'; mouvementId: string }
 | { type: 'operation'; operation: Omit<OperationProgramme, 'id' | 'programmeId' | 'createdAt'> }
 | { type: 'annuler_operation'; operationId: string; motif: string }
 | { type: 'corriger_operation'; ligneId?:string;occurrenceISO?:string;horsPlan?:boolean;operationId:string; montant:number; dateISO:string; libelle:string; motif:string }
 | { type: 'requalifier_historique'; operationIds:string[]; ligneId:string; plafond:number; motif:string }
 | { type: 'observer'; debutISO:string; finISO:string }
 | { type: 'rapport'; debutISO: string; finISO: string }
 | { type: 'reouvrir' }
 | { type: 'statut'; statut: StatutProgramme }
 | { type: 'clore'; confirmerRestants?: boolean; reliquat: 'restituer' | 'garder' | 'reaffecter'; destinationId?: string }
);
