export interface VentilationOperation {id:string;libelle:string;montant:number;categorie?:string;/** Dépense existante liée à cette ligne. */lien?:string}
export interface DetailsOperation {heure?:string;quantite?:number;calcul?:string;contexte:string;operationId:string;categorie?:string;details:VentilationOperation[];origine?:'saisie'|'liste'|'photo'|'collage';lotId?:string;programmeId?:string;commentaire?:string}
export interface AssociationSaisie {id:string;expression:string;categorie:string;validee:boolean;nature?:'entree'|'sortie'}
/** Raccourci écrit à la main, sans poste dans le plan. */
export interface EpingleLibre {contexte:string;nature:'entree'|'sortie';libelle:string;montant:number;categorie?:string}
export interface PreferencesSaisie {positionZone?:'haut'|'bas';epinglesLibres?:EpingleLibre[];intelligente?:Partial<import('./saisieIntelligente').OptionsSaisieIntelligente>;bnkPulse?:boolean;mode:'rapide'|'guide';clavierAuto:boolean;cartes:boolean;epingles:string[];masquees:string[];associations:AssociationSaisie[];gestes:boolean;apprentissage:boolean}
export const preferencesSaisieDefaut:PreferencesSaisie={bnkPulse:true,mode:'rapide',clavierAuto:true,cartes:true,epingles:[],masquees:[],associations:[],gestes:false,apprentissage:true};
export interface BrouillonSaisie {texte:string;montant:string;nature:'sortie'|'entree';prevue:boolean;dateISO:string;categorie?:string;observation?:string;texteLitteral?:boolean}
