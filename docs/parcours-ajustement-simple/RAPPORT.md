# F4 — Ajustement simplifié et paramétrage cohérent

Version du 27 novembre 2026. Branche : integration/acces-ajustement-fiches-20261127.

## Les chemins livrés

Depuis Focus : Corriger → Comprendre → Trouver une solution → Ajuster mes dépenses → choisir une dépense → Réduire / Décaler / Suspendre → Voir l’effet → Simulation et résultat. La liste est filtrable ; les regroupements restent consultables à la demande.

Depuis une fiche : Ajuster cette dépense ouvre le même éditeur. L’accès est visible dans le Plan, le dossier de consultation, les explications, la projection, les échéances, l’historique et la fiche du paiement. Le Plan conserve Payer en premier. Les fiches de poste gardent une action accessible en bas sur petit écran. Les archives figées restent en lecture seule.

Après Voir l’effet, l’écran intermédiaire Effet de mon essai et le détour Revenir à mon défi ne sont plus imposés. Le scénario cumulé apparaît directement. Modifier un choix conserve son identifiant, son paramétrage et le reste du scénario. Valider et appliquer demande toujours une confirmation ; rapport, diagnostic et feuille de route sont conservés par le mécanisme existant.

## Actions et détails

- Réduire : échéance concernée et nouveau montant. Une application sur une période est un choix explicite, accessible à la demande.
- Décaler : échéance concernée et nouvelle date ; montant dû conservé.
- Suspendre : début et fin, puis confirmation que la somme ne sera pas due sur ces dates. Le planning habituel reprend ensuite.
- Autres possibilités : trois familles, puis seulement les outils applicables. Fractionnement, recherche de date favorable, pourcentage, moyenne, maximum, exception et révision durable restent présents.

Un paiement passé reste une écriture réelle. Pour un poste lié, l’ajustement concerne ses échéances futures non réglées. Pour un imprévu sans prévision liée, la fiche propose corriger le paiement ou prévoir à l’avenir ; aucun ajout automatique aux charges. Les garde-fous existants sur les échéances partiellement payées ou échues restent conservés.

## Paramétrage et visuel

La charge utilise trois étapes : Quoi et combien ? → Quand prévoir cette dépense ? → Vérifier cette dépense. Exceptions et exclusions sont facultatives, dans une feuille séparée. Elles ne forment plus une étape obligatoire du parcours quotidien.

Les formulaires réutilisent ModaleCorrection et le dialogue JYO : mêmes couleurs F4, cartes arrondies, icônes vectorielles, transitions et action principale en bas. Les fenêtres des trois références et le Focus sont conservés. Le détail du résultat et les indicateurs se déplient à la demande. Le rougeâtre reste réservé aux situations défavorables.

Les anciennes fenêtres enveloppant ChargeForm ont été retirées uniquement pour ce formulaire : la nouvelle feuille ne doit pas être masquée par un second dialogue vide. Les autres formulaires continuent d’utiliser leur enveloppe existante.

## Principaux fichiers

- FeuilleGuidee.tsx / ModaleCorrection.tsx : présentation commune, cartes et pied d’action.
- AjustementSpecifique.tsx / RegleDepenseGuidee.tsx : choix courants, avancés progressifs, dates et montants, résultat direct.
- EspaceExplication.tsx / ProgrammeAjustement.tsx : navigation commune et sélection directe de la dépense.
- VuesCorrection.tsx : détails de calcul à la demande et modification des choix conservés.
- FicheInfo.tsx / FicheDepense.tsx : action visible et accessible sans défiler sur téléphone.
- PrevuPeriode.tsx / BilanEcheances.tsx : accès Ajuster, après l’action de paiement.
- ExplorationFinanciere.tsx / ProjectionChronologique.tsx : lancement depuis les montants et mouvements.
- HistoriqueOperations.tsx / FichePaiement.tsx : lancement depuis les opérations, sans réécrire le passé.
- ConsultationScreen.tsx : charge en trois étapes et accès Ajuster dans le dossier.
- SaisieOperation.tsx / SuggestionsConsultation.tsx / ParcoursScreen.tsx : suppression de la double enveloppe du formulaire de charge.
- f4.css : relief discret des cartes, palette F4 existante.

Aucun fichier du moteur financier n’est modifié dans cette passe. Les commandes, journaux, calculs et règles de validation existants restent utilisés.

## Vérification et livraison

La recette valide 408 contrôles financiers, 300 comparaisons de référence et 34 scénarios navigateur locaux : 14 nouveaux, 12 des trois modales, 6 d’historique/projection et 2 de saisie rapide. Les résultats effectifs sont dans BILAN-TESTS.json. Les profils sont isolés et les montants sont des données fictives de test. Aucun test ne modifie les données du téléphone de l’utilisateur.

La publication est attestée par publication.json : commit, déploiement, empreinte du JavaScript et contrôle de démarrage. Sept scénarios ciblés passent également sur le site public, sans erreur navigateur. Le ZIP contient les sources, le web construit, les preuves et l’historique Git ; les archives précédentes restent conservées.

Limite : vérifications sous Edge avec dimensions mobiles320/375/414 et petit écran320x568, texte200 %, Échap et mouvements réduits. Aucun essai physique iPhone/Safari n’est attesté. Les données continuent d’utiliser le stockage existant ; le ZIP du projet ne constitue pas une sauvegarde des données personnelles du navigateur.
