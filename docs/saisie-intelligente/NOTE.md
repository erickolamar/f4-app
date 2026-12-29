# Saisie intelligente et création de la tontine

Branche `evolution/saisie-intelligente` (depuis `evolution/compte-et-plan`, 6e6e6f6).

## Contenu
- Tournures et raccourcis : `src/domain/tournures.ts` (volontairement non affichés dans l'application).
- Repères (salaire, cotisation, situation) : `src/domain/reperes.ts`, `reperesCalcul.ts`, `src/hooks/useReperes.ts`. F4 date, il ne paie jamais.
- Tontine depuis Mon argent : `src/components/fenetres/CreationTontine.tsx`, `FicheCotisation.tsx`.
- Champs ajoutés, tous facultatifs : `cadence`, `repere` (dépenses), `planning` (cotisation). Aucune migration.

## Vérifications
`tsc`, les dix recettes et `recette.cjs` (41 scénarios) réussissent ; essais dans le navigateur. Non essayé sur un iPhone réel.

## Retour arrière
Avant publication : rester sur `evolution/compte-et-plan`. Après : `git revert` du commit puis publication.
Les données saisies restent lisibles par l'ancienne version, qui ignore les champs ajoutés : un « un sur deux » y deviendrait hebdomadaire.

## Plan : une seule saisie
Le « + » du Plan ouvre « Saisir » sur « À prévoir » ; `ComposerPlan.tsx` est supprimé. « lundi et mardi » prévoit une fois chacun, partout.
Non essayé à l'écran dans un Mini F4. Les scripts navigateur SIW-11 et L06, écrits pour l'ancienne saisie du Plan, sont à réécrire.
