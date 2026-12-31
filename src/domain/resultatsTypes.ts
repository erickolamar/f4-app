export type TypeSourceFinanciere='charge'|'engagement'|'besoin';
export interface ReferenceEcheance {type:TypeSourceFinanciere;id:string;dateISO:string}
/** Dépense déjà prévue, réglée par une ligne d’une autre opération. `apart` : son montant n’est pas compris dans la prévision de cette opération.
 * `regle` : part vraiment retirée de ce qui restait dû, écrite par le moteur. */
export interface LiaisonPaiement {source:ReferenceEcheance;montant:number;apart?:boolean;regle?:number}
export const montantLie=(l:LiaisonPaiement[]|undefined)=>Math.round((l||[]).reduce((n,x)=>n+(x.regle??x.montant),0)*100)/100;
export interface DecisionEcheance {id:string;source:ReferenceEcheance;type:'soldee'|'annulee'|'reportee';dateHeure:string;montantAvant:number;montantPaye:number;economieConfirmee:number;nouvelleDateISO?:string;motif:string;annulePar?:string}
export interface Encaissement {rapprochementId?:string;effetSoldeGestion?:number;compteGestionId?:string;compteEpargneId?:string;mobilisationEpargne?:number;correctionDe?:string;id:string;libelle:string;montant:number;dateISO:string;entreeId?:string;occurrenceISO?:string;soldeOccurrence:boolean;attendu:number;imprevuOrigine:boolean;annulePar?:string;annulationDe?:string}
export interface TraitementEcheance {annulePar?:string;id:string;source:ReferenceEcheance;action:'engagement'|'economie'|'attente';dateHeure:string;libelle:string;montantInitial:number;engagementId?:string}
export interface RegistreResultats {traitementsEcheances?:TraitementEcheance[];cloturesBudget?:import('./budgetsFinanciers').ClotureFinanciereBudget[];verifications?:{source:ReferenceEcheance;etat:'du'|'non_consomme';dateHeure:string}[];version:1;commandes:string[];decisions:DecisionEcheance[];encaissements:Encaissement[];observation?:{debutISO:string;finISO:string};}
export const registreVide=():RegistreResultats=>({version:1,commandes:[],decisions:[],encaissements:[]});
export const normaliserRegistre=(value?:Partial<RegistreResultats>|null):RegistreResultats=>{if(value?.version&&value.version!==1)throw Error('Version de suivi non reconnue : données conservées.');return {...registreVide(),...value};};
export type CommandeFinanciere={id:string;now?:string;compteId?:string;compteEpargneId?:string}&(
 |{type:'traiter_echeance';source:ReferenceEcheance;action:'engagement'|'economie'|'attente';motif:string}
 |{type:'cloturer_budget';chargeId:string;debutISO:string;finISO:string;mode:'automatique'|'validation'}
 |{type:'planifier';nature:'sortie'|'entree';libelle:string;montant:number;dateISO:string;certain?:boolean;rangement?:'engagement'|'besoin';categorie?:string;imprevuOrigine?:boolean;echeances?:{date:string;montant:number}[]}
 |{type:'payer';liaisons?:LiaisonPaiement[];libelle:string;montant:number;dateISO:string;source?:ReferenceEcheance;soldeOccurrence?:boolean;imprevuOrigine?:boolean;avancerSurplus?:boolean;/** Argent prêté : crée le retour attendu, avec ou sans date. */pret?:{nom:string;certain:boolean;retourISO?:string};/** Payé moins que le coût : le reste dû entre dans les engagements. */du?:{libelle:string;montant:number;datePrevueRemb?:string}}
 |{type:'encaisser';libelle:string;montant:number;dateISO:string;entreeId?:string;occurrenceISO?:string;soldeOccurrence?:boolean}
 |{type:'annuler_paiement';validationId:string;motif:string}
 |{type:'corriger_paiement';validationId:string;montant:number;dateISO:string;libelle:string;motif:string;source?:ReferenceEcheance;horsPlan?:boolean;avancerSurplus?:boolean;soldeOccurrence?:boolean}
 |{type:'prevoir_depense';validationId?:string;imprevuId?:string;charge:import('../store/useAppStore').Charge}
 |{type:'requalifier_historique';validationId:string;source:ReferenceEcheance;plafond:number;motif:string}
 |{type:'corriger_encaissement';encaissementId:string;montant:number;dateISO:string;libelle:string;motif:string;entreeId?:string;occurrenceISO?:string;horsPlan?:boolean;soldeOccurrence?:boolean}
 |{type:'annuler_encaissement';encaissementId:string;motif:string}
 |{type:'annuler_echeance';source:ReferenceEcheance;motif:string}
 |{type:'reporter_echeance';source:ReferenceEcheance;nouvelleDateISO:string;motif:string}
 |{type:'verifier_echeance';source:ReferenceEcheance;etat:'du'|'non_consomme'}
 |{type:'observer';debutISO:string;finISO:string}
);
