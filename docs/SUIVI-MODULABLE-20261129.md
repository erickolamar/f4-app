# F4 — suite validée le 29 novembre 2026

## Bloc 1 — terminer la passe en attente
Corrections financières et transferts épargne : commit 8360d27, vérifications locales réalisées. Montants animés et Plan : commit 6a6993f. Pas encore publiés.

Compléter k/M, dates pratiques et règles mensuelles de calendrier ; tests, construction et revue mobile avant publication.

## Bloc 2 — comptes et budgets optionnels
Plusieurs comptes de gestion/épargne, sélection des soldes inclus, compte par défaut et remplacement ponctuel, transferts et rapprochement tracés. Migration explicite, historique ancien non affecté à une banque inventée.

Budget = enveloppe de période, fréquence = calendrier d'utilisation. Solde seul ou suivi des occurrences. Exceptions/exclusions et marge facultative ; prévisualiser avant validation. Ne pas créer une dette par occurrence ni confirmer une économie avant clôture. Analyse aussi des dépenses hors budget, sans leur inventer une enveloppe.

## Bloc 3 — revues de période et échéances
Revue facultative jour/semaine/mois : rapprocher le solde, gérer les restes, apprécier la situation globale. Rapports versionnés ; modification historique = rapport à revérifier. Fixes dus conservés sans doublon, variables non consommées à confirmer, besoins à replanifier, date persistante sans clonage. Cotisations multiples avec réception indépendante des versements restant dus. Courbes de cash et capital réellement constitué.

## Invariants
Action courante d'abord ; options et explications à la demande ; au plus trois groupes principaux par étape. Bleu/or F4 et reliefs existants. Historique et Prévision conservent leur présentation à deux lignes. Modifications de planning futures via consultation et diagnostic. Mini F4 isolées. Aucune donnée fictive ni revenu créé par transfert interne.

Les pourcentages annoncés décrivent du travail vérifié, jamais une publication supposée.

## Séparation avant publication
La branche `integration/suivi-modulable-20261129` conserve la base multicomptes en cours. Ses parcours ordinaires ont été essayés, mais elle n'est pas prête à être publiée : il reste notamment la correction historique sur un compte depuis exclu, les affectations datées de compte, la qualification détaillée des rapprochements et l'intégration du budget.

Une publication distincte doit partir de la passe de cohérence `8360d27` et reprendre seulement la saisie k/M, les dates pratiques, les règles mensuelles et la correction du retour de cotisation. Les comptes et budgets n'y seront pas présentés comme terminés.

Les revues périodiques, la clôture des budgets, les dates persistantes et les graphiques de capital restent à réaliser. Le traitement historique des comptes exclus doit préserver simultanément le solde du compte, le total des comptes inclus et les contre-écritures de l'historique ; aucune compensation fictive sur le compte par défaut.
