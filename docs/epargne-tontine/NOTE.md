# Fenêtres Épargne et Tontine (29 décembre 2026)

Maquettes validées reproduites (web) : `src/components/fenetres/`. Calculs : `src/domain/fenetresArgent.ts`, vues : `fenetresVue.ts`.
Données nouvelles, toutes facultatives (aucune migration) : `investissements[].tontine`, `comptabilite.comptes[].fenetre`, `epargne.fenetre`, `validations[].cotisation`.
Ajout non montré sur la maquette : la confirmation d’un versement arrivé à sa date (courant / déjà compté / pas encore), et l’appui long sur une ligne non payée pour la retirer.
Sur application native : le détail simple d’avant reste.

## Tests
`npx tsc -p tsconfig.recette.json; node scripts/recette-fenetres-argent.cjs` (12 contrôles).

## Retour arrière
Annuler le commit (`git revert`). Les champs ajoutés sont ignorés par l’ancienne version ; un versement déjà confirmé avec le courant reste débité du solde.
