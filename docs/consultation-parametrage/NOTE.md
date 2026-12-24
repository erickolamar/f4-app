# Consultation : mes dépenses habituelles (branche evolution/consultation-parametrage)

Départ : branche evolution/saisie-carnet, commit 25ef514. Rien n'est publié.

## Fait
- Écran « Mes dépenses habituelles » : zone de saisie flottante (dessus ou dessous), phrase + Entrée,
  totaux semaine / mois / année / période, fiche résumé avec modification au toucher, simulation.
- Moteur : plusieurs fréquences, plusieurs jours du mois, fin, exceptions et exclusions récurrentes
  avec priorité, total par période. Champs facultatifs, aucune migration de données.
- Montants à partir d'un million écrits en M.

## Pas encore fait
- Dettes, besoins, investissements, épargne, entrées : écrans inchangés.
- Le budget se règle toujours dans l'ancienne fiche.
- « Dont marge » absent de la simulation.
- Recettes navigateur (*-web.cjs) non relancées.

## Contrôles
- scripts/recette-parametrage.cjs : 12/12.
- tsc : aucune erreur (tsconfig.json) ; tsconfig.recette.json garde son erreur antérieure (connect/native.ts).
- Autres recettes hors navigateur : mêmes résultats avant et après (47 réussites, 5 échecs déjà présents).

## Retour arrière
Revenir à la branche evolution/saisie-carnet. Les champs ajoutés (joursMois, dateFin, règles) sont
ignorés par l'ancienne version : une dépense réglée avec eux y serait calculée sans ces réglages.
