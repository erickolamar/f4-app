# Feuille de route sur plusieurs mois et diagnostic de départ

Maquettes validées par le propriétaire le 30 décembre 2026.

- Calculs : `src/domain/feuilleRoute.ts` (mois, écarts, IMP, propositions). « Appliquer » passe par l'ajustement habituel : prévisions seules.
- Écrans : `FeuilleDeRoute.tsx`, `components/route/`, `DiagnosticSynthese.tsx`.
- Le choix du cap apparaît dans le parcours guidé.

## Contrôles
`npx tsc --noEmit`, puis `npx tsc -p tsconfig.recette.json` et les scripts `scripts/recette-*.cjs`, dont `recette-feuille-route.cjs`.

## Retour arrière
`git revert` du commit de cette passe. Aucune donnée enregistrée ne change de format ; le serveur n'est pas modifié.
