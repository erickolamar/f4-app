# Coffre-fort (27 décembre 2026)

- Le coffre protège une partie d'un compte, sans déplacer d'argent : le disponible baisse, « Tout mon argent » ne change pas.
- Création : Mes comptes › Ajouter un compte › Coffre-fort (porte Royal ou Titan).
- Ouverture : Mon argent › Coffres-forts. Aucun montant sur les cartes ; la porte choisie y est dessinée.
- Données : `comptabilite.coffres` (facultatif, aucune migration).
- La porte est un effet visuel, pas une protection de sécurité.

Contrôle : `npx tsc -p tsconfig.recette.json && node scripts/recette-coffre.cjs`.

## Retour arrière
`git revert` du commit, puis mise en ligne. Attention : une ancienne version ignore les coffres et recompte
l'argent protégé comme disponible au prochain mouvement de compte.
