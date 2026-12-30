# Simplification des parcours

## Lot 1, maquette 1 : « Ma situation » (validée le 30/12/2026)
- La ligne de verdict de Focus (« Marge à renforcer », « Risque le… ») et « Comprendre ma situation » ouvrent la même fenêtre (`src/components/MaSituation.tsx`).
- Elle montre les faits ; le diagnostic s'ouvre par « Voir mon diagnostic ».
- Le menu « Explorer ma situation » et ses sous-menus sont supprimés. Leurs accès existent ailleurs : Réglages (informations financières), Rapports (rapports d'ajustement), Mes progrès financiers, logo F4 (Mes programmes), Suivi (Réévaluer mon plan).
- Les anciens scripts web `recette-ajustement-*-web.cjs` utilisent encore l'ancien menu : à réécrire.

Contrôles : `tsc`, les recettes `scripts/recette-*.cjs` citées dans la procédure, et `scripts/recette.cjs`.
Retour arrière : `git revert` du commit de ce lot (aucune donnée modifiée).

## Lot 1, maquette 2 : « Tenue du plan » (validée le 30/12/2026)
- La carte ouvre l'analyse des écarts de la feuille de route (`src/components/EcartsPlan.tsx`). « Reste à payer » reste accessible par « À payer ».
- Appliquer et annuler une décision : une seule logique, `src/components/route/useDecisions.ts`.
