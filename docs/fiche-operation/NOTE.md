# Fiche d’opération (maquette validée le 31/12)

## Contenu
- Saisie « 2000 sur 3000 nom pour motif » ; le reste sans date compte dans « À payer ».
- Fiche d’une dépense personnelle payée : montant, champs modifiables sur place, « + » pour les champs vides.
- Détail : liste de Saisir pour une dépense simple ; pointage contrôlé pour un achat payé en partie
  (les coches doivent égaler la somme déjà payée, aucun argent ne bouge).
- Question bnk Pulse masquée quand une liste est ouverte depuis Saisir.

## Données
Champs ajoutés, tous facultatifs : `tiers` (détails d’opération), `controle` et `figees` (listes).
Aucune migration.

## Contrôles
`scripts/recette-protocole.cjs` (PRO-01 à 07) et les recettes existantes.

## Non pris en charge
« emprunté 5000 à Paul » est lu comme une dépense ; « reçu 2000 sur 5000 de Paul » ne crée pas de reste.
La fiche ne s’applique ni aux entrées, prévisions, Mini F4, rapprochements, coffre ni cotisations.

## Retour arrière
`git revert` des commits « Saisie « 2000 sur 3000 … » » et « Fiche d’opération … » (locaux, non publiés).
Les champs ajoutés sont ignorés par la version précédente.
