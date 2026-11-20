# Destinations de la vision F4 dans la nouvelle présentation

Les 36 concepts du document COUVERTURE.md restent le contrat. Cette liste lie les familles aux accès effectifs, y compris les concepts peu quotidiens.

| Besoin | Accès effectif | Composants réutilisés / source de calcul |
| --- | --- | --- |
| Solde actuel et justification | Focus → Solde → Mouvements / Actualiser | SoldeDisponibleFenetre, FichePaiement, RapprochementSolde |
| Horizon, ISF, épisodes difficiles, tenue courte | Date du Focus ; cartes ; Comprendre ma situation | EtapePeriode, useResultatsFinanciers, ExplorationFinanciere, détails des jours dans FocusEssentiel |
| Prévu, payé, dû et opérations | Plan → valeur / ligne ; + ; Suivi | PlanHeader, PrevuPeriode, BilanEcheances, EntreesReelles, SuiviScreen ; opérations originales |
| Charges, engagements, besoins, revenus | Mes informations financières / Mes postes | DossierFinancier → ConsultationScreen ciblée ; formulaires existants et leur validation |
| Habitudes, semaines/mois/année, regroupements | Mes progrès financiers → Train de vie → Comprendre | Helpers originaux de diagnostic ; groupes → postes → déclaration |
| Répartition consommation / épargne / placements | Mes progrès financiers → Où vont mes ressources ? | Totaux du diagnostic de la période → exploration des flux sources |
| Épargne actuelle, transferts et programmation | Mes progrès financiers → Réserve → actions et options | EpargneTransfertForm ; EpargneRegleForm existant reconnecté aux méthodes du store ; programmation sans transfert réel |
| Placements et retours | Mes progrès financiers → Investissements et retours → Gérer | ConsultationScreen ciblée INVESTISSEMENT ; actions existantes d’encaissement |
| Dates des besoins à préparer | Diagnostic → Quand financer mes besoins ? | diagnostic.besoinsPlanifies ; limites et absence de date sûre explicites |
| Imprévus, économies, taux et écart net | Focus / Suivi / Bilan → Imprévus ou Économies | ExplorationEcarts, calculerEcartsPeriode ; paiements et décisions sources |
| Hypothèses futures et observation | Imprévus → Voir les hypothèses futures | Scénarios F4 existants, dates, provenance, historique à confirmer |
| Ajustement et calendrier | Ajuster → objectif → poste → essai → rapport | PlanAjustementFenetre, usePlanAjustement, snapshots d’archives ; aucune réécriture des moteurs |
| Rapport final et feuille de route | Fin du plan ; Rapports → Mes rapports / Ma feuille de route | Archives avant/après, calendrier conservé, échéances réelles, version imprimable existante |
| Mini F4 liée / indépendante | Mes programmes, ligne F4 ou sélecteur de contexte | EspaceMiniF4 et vueF4 ; même consultation/diagnostic ; pas de train de vie personnel |
| Financement Mini, opérations et reliquat | Projet → Fonds / + / Clôturer | FinancementForm, OperationForm, ClotureForm ; commandes de programme originales |
| Journal, anciennes déclarations et exports | Rapports → Journal / Plus d’archives ; Réglages → Données | Panneaux existants, exports CSV, sauvegarde JSON et rapports imprimables conservés |
| Profil et règles de suivi | Réglages → sujet choisi | Méthodes existantes de profil, impayés et variables |

Les formules de diagnostic et d’ISF, la clé de stockage et les sept fichiers vendor JYO sont conservés. À la demande explicite de l’utilisateur, les commandes Mini F4 ont été complétées pour répartir une avance sur plusieurs échéances et conserver cette répartition lors d’une correction. Le bilan inclut maintenant les restes partiellement payés dans les impayés. Les engagements affichent ces restes depuis leur échéance d’origine, sans créer une dette ni un débit en double. Les anciens tableaux détaillés ne constituent plus les écrans d’accueil. Les fonctions futures (compte connecté, synchronisation, stockage de factures, F4 Connect) ne sont pas annoncées actives.


## Compléments validés : synchronisation et paiements intelligents

- Entrée reçue via + : visible dans Plan → Entrées, avec reçu et encore attendu séparés, puis détail de la source et correction sur demande.
- Paiement 1 700 / échéance quotidienne 500 : choix avance puis affectations automatiques 500, 500, 500, 200 ; un débit réel et réduction des sorties futures correspondantes.
- Paiement 300 / dû 500 : paiement partiel laisse 200 dus dans Engagements et dans la projection ; exception définitive confirme 200 d’économie.
- Plan, + et échéances partagent la même décision et la même commande financière personnelle. Mini F4 utilise ses propres opérations et fonds, avec les mêmes choix ; aucun mélange avec le solde personnel.
- Projection : option de consulter les échéances déjà couvertes par des paiements ; détail du paiement : répartition datée et modification.
- Clavier de + : champ numérique natif, sans pavé personnalisé ; fermeture par validation ou action dédiée. Le clavier réel doit encore être vérifié sur iPhone.

La synchronisation décrite concerne les vues d’un même F4 et son stockage local ; elle ne constitue pas une synchronisation entre appareils.


## Densité des fenêtres

Entrées : reçu / encore attendu en premier, liste choisie ensuite, réception détaillée au troisième niveau. Paiement : choix partiel/exception ou dépassement/avance, répartition dans une étape séparée. Fiche paiement : montant/date/qualification, puis échéances réglées ou modification sur demande. Répartition et listes d’entrées : cinq lignes maximum, navigation précédent / suivant. Une alerte d’impact montre le risque et le manque, la comparaison avant/après étant repliée.
