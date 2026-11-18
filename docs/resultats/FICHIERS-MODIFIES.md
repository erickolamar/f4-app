# Fichiers de la passe validée

Une ligne par fichier de code concerné. Les preuves et captures sont conservées séparément dans docs/resultats, docs/contextes et docs/passe1.

| Fichier | Changement et raison |
| --- | --- |
| App.tsx | Repères de cadre et suppression du doublon d’objectif sur mobile. |
| package.json | Commande de recette des nouveaux résultats. |
| scripts/recette-resultats.cjs | 41 scénarios spécifiques aux résultats et écritures. |
| src/components/AjustementScreen.tsx | Résultats communs, horizon partagé et train de vie cohérent. |
| src/components/BilanEcheances.tsx | Détail, paiement partiel, report, non-dû et correction des échéances. |
| src/components/ComposerPlan.tsx | Ajout au plan distinct du paiement ; origine imprévue explicite. |
| src/components/ConsultationScreen.tsx | Accès aux entrées reçues et petites cibles tactiles identifiées. |
| src/components/EntreesReelles.tsx | Réception prévue, partielle ou inattendue et correction tracée. |
| src/components/FicheInfo.tsx | Détails pouvant ouvrir leurs échéances ; explications lisibles sur mobile. |
| src/components/HomeScreen.tsx | Conclusions communes, capacité et santé expliquées progressivement. |
| src/components/NavigationF4.tsx | Repère de menu permettant l’ancrage mobile sans nouvel onglet. |
| src/components/ObjectifPermanent.tsx | Même capacité à tenir que Focus, sans définition parallèle. |
| src/components/PlanHeader.tsx | Montants interrogés, composition et couverture période / suite. |
| src/components/PrevuPeriode.tsx | Paiements atomiques, détail par échéance et rapport complet. |
| src/components/RapportPeriode.tsx | Périodes et conclusions ; encore dû et économies séparés. |
| src/components/RapprochementSolde.tsx | Une recette justifiant le disponible n’est plus projetée une seconde fois. |
| src/components/StudioAjustement.tsx | Simulation avant / après avec les résultats communs. |
| src/components/SuiviScreen.tsx | Paiements réels, aperçu commun, arrondis lisibles et reste dû sans dette doublée. |
| src/components/SyntheseResultats.tsx | Santé, tenue du plan et risques avec explications et actions. |
| src/components/useValidationFinanciere.tsx | Simulation non persistante puis confirmation d’une écriture atomique. |
| src/domain/bilan.ts | Rapport par occurrence ; aucun écart assimilé automatiquement à une économie. |
| src/domain/diagnostic.ts | Formule ISF conservée ; reliquats reçus et fractions à date commune corrigés. |
| src/domain/echeances.ts | Rapprochement unique du prévu, payé, encore dû, reporté et non dû. |
| src/domain/impayes.ts | Paiement partiel et contre-écritures traités correctement. |
| src/domain/operations.ts | Commandes idempotentes, écritures et corrections tracées. |
| src/domain/periode.ts | Prise en compte des échéanciers dans les listes prévues. |
| src/domain/resultats.ts | Interprétation commune, risques, chronologie, qualité et impact. |
| src/domain/resultatsTypes.ts | Registre versionné et références d’échéances explicites. |
| src/hooks/useResultatsFinanciers.ts | Horizon partagé et calcul commun aux écrans. |
| src/jyo/JyoHeader.tsx | Contrat de contexte commun ; rendu natif conservé. |
| src/jyo/JyoHeader.web.tsx | Contexte compact mobile et mêmes actions existantes. |
| src/jyo/f4.css | Retouches commentées et limitées à 480 px. |
| src/programmes/EspaceMiniF4.tsx | Même espace F4, contexte compact et fonctions du projet préservées. |
| src/programmes/ProgrammesScreen.tsx | Correction du cumul de zones sûres mobile. |
| src/programmes/finance.ts | Exclusion des contre-écritures des consommations effectives. |
| src/programmes/ui.tsx | Repère ciblé pour la lisibilité mobile des messages. |
| src/programmes/vueF4.ts | Résultats et historique du projet isolés des données personnelles. |
| src/screens/ParcoursScreen.tsx | Diagnostic et scénarios communs ; décisions reliées au suivi. |
| src/screens/PilotageScreen.tsx | Économies confirmées, historique explicite et journal enrichi. |
| src/screens/PlanScreen.tsx | Défilement mobile compatible avec texte agrandi ; desktop conservé. |
| src/screens/PrevoirScreen.tsx | Horizon choisi et projection réelle ; ancien solde non reconstruit artificiellement. |
| src/screens/resultats/EcransResultat.tsx | Train de vie cohérent et rupture visible malgré un bon ISF. |
| src/store/useAppStore.ts | Ancienne clé conservée, sauvegarde, registre et écritures atomiques. |
