# F4 — suite validée le 29 novembre 2026

## Bloc 1 — terminer la passe en attente
Publié : commit `13ac084`, sur https://f4-jyo-premium.vercel.app/. Corrections financières et transferts épargne, ISF du plan, saisie k/M et calculs, dates pratiques et règles mensuelles guidées, retour de cotisation sans arrêt des versements futurs, montants animés du Focus et du Plan.

Le code public est identique à la construction contrôlée. Les sept scénarios mobiles du bloc 1 passent aussi sur le site public. ZIP vérifié : `../f4-bloc1-13ac084-2026-11-29.zip`. Les tests de navigateur ne constituent pas un essai sur un iPhone physique.

## Bloc 2 — comptes et budgets optionnels
Plusieurs comptes de gestion/épargne, sélection des soldes inclus, compte par défaut et remplacement ponctuel, transferts et rapprochement tracés. Migration explicite, historique ancien non affecté à une banque inventée.

Budget = enveloppe de période, fréquence = calendrier d'utilisation. Solde seul ou suivi des occurrences. Exceptions/exclusions et marge facultative ; prévisualiser avant validation. Ne pas créer une dette par occurrence ni confirmer une économie avant clôture. Analyse aussi des dépenses hors budget, sans leur inventer une enveloppe.

## Bloc 3 — revues de période et échéances
Revue facultative jour/semaine/mois : rapprocher le solde, gérer les restes, apprécier la situation globale. Rapports versionnés ; modification historique = rapport à revérifier. Fixes dus conservés sans doublon, variables non consommées à confirmer, besoins à replanifier, date persistante sans clonage. Cotisations multiples avec réception indépendante des versements restant dus. Courbes de cash et capital réellement constitué.

## Invariants
Action courante d'abord ; options et explications à la demande ; au plus trois groupes principaux par étape. Bleu/or F4 et reliefs existants. Historique et Prévision conservent leur présentation à deux lignes. Modifications de planning futures via consultation et diagnostic. Mini F4 isolées. Aucune donnée fictive ni revenu créé par transfert interne.

Les pourcentages annoncés décrivent du travail vérifié, jamais une publication supposée.

## Avancement local après publication du bloc 1
Estimations : bloc 1 **100 %**, bloc 2 **60 %**, bloc 3 **5 %**. Le bloc 2 n'est pas publié ; la version publique ne présente donc pas les comptes multiples ni les budgets comme disponibles.

La branche `integration/suivi-modulable-20261129` reprend la publication et conserve le travail suivant :

- Correction et annulation sur le compte d'origine, même depuis exclu ; pas de crédit fictif du solde inclus. Montant de l'opération et effet sur le solde suivis séparément, contre-écritures conservées.
- Même affectation datée dans les formulaires, l'écriture et la projection ; compte par défaut facultatif dans charges, engagements, besoins et entrées ; remplacement ponctuel dans paiement/réception et correction historique.
- Les prévisions ponctuelles et répétitions créées dans `+` conservent également le compte choisi ; elles ne créent aucun mouvement réel de trésorerie.
- Virements internes et changements de périmètre distingués des revenus et de la consommation. Transfert épargne depuis/vers un compte exclu sans mouvement fictif du solde suivi. Compte de gestion négatif possible, épargne négative refusée.
- Sauvegarde : vérification des totaux et des références de comptes, effets de corrections incohérents refusés.
- Budget optionnel raccordé dans la Consultation, le Plan, la saisie, les échéances, la projection, l'ISF et les écarts. Enveloppe semaine/mois/période ; fréquence réservée aux utilisations ; solde seul ou suivi des occurrences, exceptions/exclusions et marge distincte. Les dépenses ordinaires restent ordinaires tant que le mode budget n'est pas choisi.
- Une fiche d'enveloppe montre son solde et l'action courante. Le rythme, la marge, les paiements et les réglages sont accessibles ensuite. La modification rejoint la Consultation puis le diagnostic, sans paiement pendant la préparation. Les étapes suivantes de la consultation ne rouvrent plus la dépense ciblée.
- Paiement budgétaire unique dans le registre commun : pas de dette quotidienne, d'avance automatique ni d'économie anticipée. La saisie propose l'enveloppe entière, y compris si elle est épuisée ; elle ne confond pas son solde avec une fraction journalière. Une alerte précède un dépassement du plafond.
- Clôture automatique ou vérifiée selon le choix : journal et versions conservés, aucun crédit de trésorerie. Une correction ou un paiement tardif invalide l'économie et demande une nouvelle vérification. Import/export conservent les enveloppes, affectations de paiements et bilans.
- Les paiements ordinaires d'une enveloppe ne changent ni sa base d'ISF ni le solde final projeté. Les sommes sont arrondies au centime à chaque cumul de projection pour éviter un faux écart flottant.

## Reste avant publication du bloc 2
1. Compléter l'analyse des dépenses budget/hors budget et l'accès aux bilans des périodes précédentes. L'analyse de rythme ne doit jamais transformer un repère de consommation en dette.
2. Finaliser les migrations de calendriers complexes. Actuellement, une enveloppe utilisée conserve ses bornes ; une révision future du budget commence à la prochaine enveloppe, avec un message indiquant la date. Les avances ordinaires déjà payées interdisent une conversion qui recouvrirait leurs dates. Ces protections sont intentionnelles ; pas de découpage financier inventé.
3. Rapprochement par compte : intégrer la qualification détaillée des écarts et les reliquats à justifier, sans double trésorerie. Vérifier les comptes sources d'une mobilisation prévue et la correction de celle-ci, ainsi que les comptes effectifs des financements Mini F4 et des retours de cotisation.
4. Analyse des dépenses budget/hors budget, migration et import/export complets ; revue mobile des nouveaux parcours avant publication. Réduire les corrections de paiement/réception à des étapes courtes : montant et date d'abord, motif et compte ensuite, rattachement et libellé à la demande. La justesse financière vérifiée ne vaut pas validation finale de leur ergonomie.

## Bloc 3 à réaliser
Revues périodiques validables et rapports versionnés, intégration des bilans de budget à ces revues, retards fixes/variables/besoins et dates persistantes, fiabilité des échéances, courbes du solde et du capital constitué. La clôture budget fonctionne déjà séparément ; aucun rapport périodique complet nouveau n'est annoncé comme terminé.

## Preuves
La passe budget réussit : 28 scénarios d'intégration, 18 contrôles du modèle budget, 35 scénarios comptes, 326 contrôles de cohérence et 21 suites de régression (nombres se recoupant), vérification des types et construction web. Six parcours budget vérifient le Plan, le paiement, la saisie, le dépassement avant écriture, la Consultation jusqu'à la confirmation, la clôture automatique, les largeurs 320/375/414 et le texte doublé. Les huit parcours comptes sont revérifiés séparément. Le bloc 1 public dispose de ses sept scénarios distincts. Pas d'essai sur téléphone physique annoncé.

`docs/suivi-modulable-20261129/comptes-financiers.json`, `budgets-preparation.json`, `budgets-integration.json`, `regressions-budgets.json`, `budgets-mobile/verification.json`, `navigateur/verification.json`. Les recettes utilisent des données fictives isolées ; les contrôles de cohérence communs restent dans `docs/coherence-20261129/financiers.json`. Les nombres de tests se recoupent et ne sont pas additionnés en un total global.
