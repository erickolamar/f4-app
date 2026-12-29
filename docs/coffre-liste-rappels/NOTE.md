# Coffre interrogeable, liste du coffre, rappels

Branche `evolution/coffre-liste-rappels`, partie de `3d6fbe8` (version en ligne). Aucun serveur modifié, aucune migration.

## Contrôles (29 décembre 2026)
`npx tsc --noEmit` ; recettes coffre, non-regression, fenetre-suivi, mon-argent, listes, motif-pret,
validation-besoins, validation-liste ; `node scripts/recette.cjs` (41 scénarios, 0 échec).
Écrans vérifiés dans le navigateur à 390 × 844. Non essayé sur iPhone.

## Limites
- Les paiements faits par le coffre n'apparaissent ni dans les récentes saisies ni dans l'analyse des dépenses.
- Le coffre ne prend que les lignes ponctuelles, pas encore entamées.
- Les rappels listent les dates passées des dépenses prévues une fois, pas celles des dépenses périodiques.
- Les investissements ponctuels sont désormais comptés dans la projection.

## Retour arrière
Avant publication : ne pas pousser la branche. Après publication : annuler (`git revert`) les commits
de la branche, puis publier. Les données ajoutées (lignes de coffre, dépenses prises au plan) restent
enregistrées : retirer d'abord les lignes des listes de coffre pour les rendre au plan : l'ancienne version ne
connaît pas les lignes d'investissement.
