# F4 — passe corrective du 20 novembre 2026

F4 — Dessinons le futur de vos finances.

Version de travail : correction/saisie-plan-dates, basée sur f9de306. L’application originale F4 et JYO Lecture restent conservées. La palette bleu nuit/doré, le socle immersif, les cartes Focus et la clé miniF4-storage-v2 sont conservés.

## Résultat attendu dans cette livraison

L’action courante passe en premier. Une ligne du Plan ouvre le paiement, un poste de consultation ouvre sa modification, et une opération historique ouvre sa correction. Les analyses, ajustements, rattachements et traces restent accessibles sur demande. PRIORITES.md détaille les accès dans tous les espaces.

Le + utilise un formulaire commun : entrée/sortie et réel/prévu, avec montant, libellé et calendrier. La saisie naturelle propose son montant, son type et sa date avant de les enregistrer. Une prévision ne déplace jamais le solde réel. La réalisation se rapproche du poste identifiable ; les homonymes nécessitent un choix explicite. Les raccourcis montrent le facteur réellement calculé et se réinitialisent sur saisie manuelle. Le clavier est celui du téléphone.

Une dépense libre s’enregistre sans créer de charge récurrente. La possibilité de prévoir à l’avenir reste dans les autres actions du paiement ; le passé reste imprévu sans requalification explicitement confirmée. Les avances FIFO, restes partiels, économies confirmées et petits dépassements sont conservés. Une réduction temporaire d’un poste mensuel conserve maintenant les seules échéances mensuelles.

Les corrections des dépenses et des recettes conservent les écritures précédentes, leur annulation et leur remplacement. Seule la différence nette modifie le solde. Les vues courantes se recalculent à partir du registre partagé ; les rapports clôturés restent des photographies historiques. Les Mini F4 utilisent le même formulaire et leurs propres commandes et fonds.

Les alertes de la saisie et des corrections restent courtes : date critique, manque, Continuer/Ajuster. Les calculs normaux ne forcent pas une fenêtre d’analyse. Les simulations et rapports d’ajustement existants restent accessibles dans leur parcours explicite.

## Listes de dépenses — ajout validé en cours de passe

Le Plan mobile suit la référence fournie : bandeau de solde au dégradé discret, filtres textuels soulignés, cartes arrondies au dégradé bleu F4 plus marqué, montants dorés et métadonnées secondaires. Les entrées financières sont après la liste. Le bouton Ajouter une dépense est doré et le calendrier du plan reste natif. Les formes et dégradés sont partagés avec les dépenses de consultation, et sont disponibles en SVG sur web et natif. Le Focus conserve ses cartes. Les nombres de l’image ne sont jamais utilisés comme données.

Les libellés de statut sont courts : Période couverte / Période non couverte. Un résultat incomplet reste Couverture à vérifier. La couverture s’explique sur demande ; la part des imprévus vient du moteur commun et comprend aussi les dépassements. Un badge ×n n’est employé que pour des occurrences de même montant ; sinon il indique le nombre de dates.

## Réutilisation

Moteurs de projection, ISF, échéances, écarts, budget Mini, rapprochement intelligent, commandes financières atomiques, store, historique, fenêtres JYO, composants Action/Champ/Choix et DateTimePicker existants. Aucun nouveau moteur financier parallèle, compte connecté ou service de synchronisation distant n’est simulé.

SuiviScreen devient l’hôte du formulaire commun SaisieOperation. Les raccourcis réutilisent suiviEngine ; les anciennes confirmations obligatoires d’imprévu et les interfaces de saisie distinctes sont remplacées par les quatre modes demandés. L’historique reste accessible dans Plus d’options, avec pagination et correction.

## Fichiers et objectifs

| Fichier | Retouche et problème résolu |
|---|---|
| src/components/SaisieOperation.tsx | Formulaire commun, sélection du montant, quatre modes, rapprochement, historique paginé et Mini ; saisie sans diagnostic imposé. |
| src/components/SuiviScreen.tsx | Hôte de la saisie commune ; supprime la duplication de parcours du bouton +. |
| src/domain/saisieRapide.ts | Interprétation contrôlée des montants/dates et facteur des raccourcis. |
| src/shared/ExpenseList.tsx | Formes et dégradés partagés, plus marqués pour les listes que pour le solde, avec les jetons F4 existants. |
| src/screens/PlanScreen.tsx | Entrées déplacées après les dépenses sur mobile, pour dégager le haut de liste. |
| src/components/PlanHeader.tsx | Solde hiérarchisé, statut court et détails repliés ; imprévus issus du moteur commun. |
| src/components/ComposerPlan.tsx | Ajout doré mobile et calendrier natif de la dépense du plan. |
| src/components/PrevuPeriode.tsx | Paiement au premier clic, analyse/ajustement dans les options ; calendriers de période libre. |
| src/components/BilanEcheances.tsx | Paiement prioritaire, report/analyse dans les autres actions ; calendrier du report. |
| src/components/ConsultationScreen.tsx | Fiche courte du poste avec modification prioritaire ; analyse conservée en option. |
| src/components/FichePaiement.tsx | Correction avant explications ; calendriers pour correction et prévision future, validation du risque. |
| src/components/FicheEncaissement.tsx | Correction de réception avec historique et rapprochement facultatifs. |
| src/components/EntreesReelles.tsx | Accès aux réceptions actives et aux versions corrigées sans doubler le crédit. |
| src/components/EntreesPlan.tsx | Modification d’une réception depuis son détail ; calendriers aux deux bornes du filtre. |
| src/components/CorrectionOperationMini.tsx | Correction des deux types d’opération du projet ; conserve le rapprochement lorsqu’il n’est pas changé. |
| src/components/useValidationFinanciere.tsx | Validation partagée des risques personnels et Mini ; alerte courte et détails sur demande. |
| src/domain/operations.ts | Commandes de prévision et correction atomique des recettes, traçabilité et rejouabilité. |
| src/domain/resultatsTypes.ts | Types additionnels pour les deux commandes et la provenance de correction. |
| src/programmes/EspaceMiniF4.tsx | Ouvre la saisie commune dans le contexte réel du projet. |
| src/programmes/FenetresProgramme.tsx | Historique du projet relié à la correction d’opération. |
| src/programmes/commands.ts | Rapprochement modifiable lors d’une correction Mini sans perte de qualification par défaut. |
| src/programmes/types.ts | Champs optionnels de correction du rapprochement Mini. |
| src/programmes/DateProgramme.tsx | Calendrier natif, raccourcis, limites et validation explicite de la date sur iOS. |
| src/programmes/DateProgramme.web.tsx | Champ date natif du navigateur, raccourcis et bornes accessibles. |
| src/programmes/ui.tsx | Champ réutilisable avec mode calendrier et sélection initiale des montants. |
| src/components/AjustementSpecifique.tsx | Calendriers de la mesure et conservation de la cadence lors d’une réduction de période. |
| src/domain/ajustements.ts | Exceptions temporaires sur les échéances existantes, sans transformer le mensuel en quotidien. |
| src/components/ExplorationEcarts.tsx | Calendriers pour la période d’observation. |
| src/components/FicheDepense.tsx | Calendriers de comparaison locale, sans changer l’horizon ISF. |
| src/components/PlanAjustementFenetre.tsx | Calendriers de simulation, règles et fractions. |
| src/components/RapportPeriode.tsx | Calendriers de début et de fin du rapport. |
| src/components/SyntheseResultats.tsx | Calendrier pour la fin de projection. |
| src/screens/ParcoursScreen.tsx | Calendriers du besoin et de la période diagnostiquée. |
| src/screens/PilotageScreen.tsx | Calendriers de la période observée. |
| scripts/recette-correctifs-saisie.cjs | Contrôles de prévisions, corrections, facteurs, petits écarts et cadence mensuelle. |
| scripts/recette-listes-depenses-web.cjs | Vérifie formes/dégradés, place de quatre cartes, ordre des entrées, unités, statuts, calendriers et desktop. |
| scripts/recette-correctifs-saisie-web.cjs | Parcours de saisie, corrections, périodes, Mini et mobile sur données fictives. |
| scripts/recette-ajustement-intelligent-web.cjs | Parcours d’analyse désormais ouvert explicitement depuis les autres actions. |
| scripts/recette-focus-web.cjs | Vérifie le refus natif des dates impossibles puis la validation d’une date vide. |
| scripts/recette-presentation-bloc3.cjs | Même couverture métier avec les libellés du formulaire commun. |
| scripts/recette-ecarts-web.cjs | Parcours de saisie adapté au formulaire commun ; contrôles des écarts conservés. |
| scripts/recette-exploration-web.cjs | Déclare l’objectif et le poste avant l’essai global, conformément au parcours progressif déjà publié. |
| scripts/recette-presentation-bloc2.cjs | Vérifie le report en option, le calendrier et la saisie atteignable sur petit écran. |

## Vérification et publication

Publication vérifiée : https://f4-jyo-premium.vercel.app/
Source publiée : fef5c13df06b5d6e2d5559d0b65670dec7a4f76e
Déploiement : dpl_kC5W33AmhE9wRS1MMio85xfEJATw

273 contrôles financiers, 300 comparaisons de référence, 95 parcours navigateur cumulés et 23 parcours rejoués sur le site public : aucun échec. Les états avant/après de la dernière retouche d’espacement sont conservés.


Les 95 parcours de la recette globale sont passés. Le dernier changement est limité à l’espacement entre cartes mobiles, passé de 4 à 8 px ; comparaison-sources.json vérifie par empreintes qu’aucune autre source ne diffère. Les six contrôles de listes sont rejoués sur cette dernière construction, puis les parcours de saisie et de listes sont rejoués sur la publication.

Voir BILAN-TESTS.json pour les résultats finaux de cette révision, construction.json pour l’empreinte du code construit et publication.json pour le contrôle du site réellement publié. Les sources financières d’origine et les sept fichiers JYO d’origine sont vérifiés par scripts/verify-migration.cjs. Les preuves financières de cette passe sont copiées dans preuves-financieres ; les preuves des anciennes publications restent inchangées.

Les captures du nouveau Plan sont dans regression-recette-listes-depenses-web : plan-reference-375.png, plan-reference-320-700-texte-200.png, plan-non-couvert.png et badges-exacts.png.

Captures : plan-action-courante.png, saisie-simple.png, prevision-demain.png, correction-depense-calendrier.png, correction-recette.png, mini-correction-historique.png, calendrier-projection.png, calendrier-entrees.png, calendrier-rapport.png, saisie-320.png, saisie-375.png, saisie-414.png. Ce sont des données fictives de recette, dans des profils isolés.

## Limites et contrôle iPhone restant

Les tests Edge simulent les dimensions, le texte agrandi et la géométrie de viewport ; ils ne prouvent pas le comportement du clavier iOS physique, du sélecteur natif iOS, de Safari mobile ou de VoiceOver. Sur iPhone : toucher un montant rempli puis remplacer et déplacer le curseur ; ouvrir/fermer le clavier ; choisir/valider/annuler une date ; vérifier le bouton d’enregistrement et le menu en bas, en portrait et en petit écran. La compréhension en trois secondes reste un objectif de conception, sans étude utilisateur chronométrée.

L’audit des champs date est consigné dans calendriers.json. Les sélecteurs déjà présents dans la consultation, les programmes et les réglages sont réutilisés. Les périodes invalides doivent rester signalées et aucune opération invalide ne doit être enregistrée. La simulation de clavier est distinguée de l’essai réel dans les preuves Focus.

## Travaux précédents conservés

Le programme guidé d’ajustement du bloc 2, en cours au commit caf22aa, reste sur ajustement/intelligent-trois-blocs. Il n’est pas publié par cette passe corrective et est conservé dans l’historique Git de l’archive. La correction ciblée de cadence mensuelle est reprise sans importer ce programme inachevé. La suite nécessite votre validation après livraison, conformément au cahier de passe corrective.

## Ouvrir le projet

Publication : https://f4-jyo-premium.vercel.app/

Dans l’archive décompressée, lancer Ouvrir-F4.cmd avec Node.js installé, ou node scripts/serve-web.cjs 18085 depuis le dossier f4-jyo, puis ouvrir http://127.0.0.1:18085/. Le dossier dist fonctionne sans node_modules. Pour développer : pnpm install --frozen-lockfile, puis pnpm run typecheck et pnpm run build:web.

Les données personnelles du navigateur ne sont pas incluses dans l’archive. Le site garde son origine et sa clé de stockage ; la version locale a un stockage distinct. Les fichiers .env, identifiants privés et dépendances installées sont exclus du paquet.
