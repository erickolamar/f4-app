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
Estimations : bloc 1 **100 %**, bloc 2 **45 %**, bloc 3 **5 %**. Le bloc 2 n'est pas publié ; la version publique ne présente donc pas les comptes multiples ni les budgets comme disponibles.

La branche `integration/suivi-modulable-20261129` reprend la publication et conserve le travail suivant :

- Correction et annulation sur le compte d'origine, même depuis exclu ; pas de crédit fictif du solde inclus. Montant de l'opération et effet sur le solde suivis séparément, contre-écritures conservées.
- Même affectation datée dans les formulaires, l'écriture et la projection ; compte par défaut facultatif dans charges, engagements, besoins et entrées ; remplacement ponctuel dans paiement/réception et correction historique.
- Les prévisions ponctuelles et répétitions créées dans `+` conservent également le compte choisi ; elles ne créent aucun mouvement réel de trésorerie.
- Virements internes et changements de périmètre distingués des revenus et de la consommation. Transfert épargne depuis/vers un compte exclu sans mouvement fictif du solde suivi. Compte de gestion négatif possible, épargne négative refusée.
- Sauvegarde : vérification des totaux et des références de comptes, effets de corrections incohérents refusés.
- Modèle budget pur dans `src/domain/budgets.ts` : enveloppes semaine/mois/période, calendrier existant, répartition exacte, marge, exceptions et exclusions, suivi du rythme, clôture versionnée et invalidation après correction tardive. **Ce modèle de préparation n'est pas encore activé dans les formulaires ni dans le moteur financier commun.** Il ne modifie aucune dépense existante.

## Reste avant publication du bloc 2
1. Brancher le budget sur la consultation puis la saisie, le Plan, la projection, l'ISF et les écarts. Les occurrences donnent le rythme : elles ne doivent jamais devenir des impayés quotidiens. L'excédent d'une utilisation n'est pas l'excédent de l'enveloppe.
2. Présenter distinctement les montants d'utilisation et la marge non affectée ; conserver une explication cohérente de leur couverture sur la période. Ne pas affecter arbitrairement une date à une dépense inconnue.
3. Rapprochement par compte : intégrer la qualification détaillée des écarts et les reliquats à justifier, sans double trésorerie. Vérifier les comptes sources d'une mobilisation prévue et la correction de celle-ci, ainsi que les comptes effectifs des financements Mini F4 et des retours de cotisation.
4. Analyse des dépenses budget/hors budget, migration et import/export complets ; revue mobile des nouveaux parcours avant publication. Réduire les corrections de paiement/réception à des étapes courtes : montant et date d'abord, motif et compte ensuite, rattachement et libellé à la demande. La justesse financière vérifiée ne vaut pas validation finale de leur ergonomie.

## Bloc 3 à réaliser
Revues périodiques validables et rapports versionnés, clôture effective des budgets, retards fixes/variables/besoins et dates persistantes, fiabilité des échéances, courbes du solde et du capital constitué. Le modèle de clôture budget est prêt à être relié à ce parcours, mais aucun rapport périodique complet nouveau n'est annoncé comme terminé.

## Preuves
La passe courante réussit : 35 scénarios comptes, 18 contrôles du modèle budget, 326 contrôles de cohérence, vérification des types et construction web ; huit parcours de navigateur mobile, dont correction sur compte exclu, prévision `+` visible au Plan, largeurs 320/375/414 et texte agrandi. Le bloc 1 public dispose de ses sept scénarios distincts. Pas d'essai sur téléphone physique annoncé.

`docs/suivi-modulable-20261129/comptes-financiers.json`, `budgets-preparation.json`, `navigateur/verification.json`. Les recettes utilisent des données fictives isolées ; les contrôles de cohérence communs restent dans `docs/coherence-20261129/financiers.json`. Les nombres de tests se recoupent et ne sont pas additionnés en un total global.
