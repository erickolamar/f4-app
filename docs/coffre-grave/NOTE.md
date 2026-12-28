# Coffre gravé et liste (branche evolution/coffre-grave, depuis 439d6a1)

- Intérieur du coffre : `src/components/coffre/interieur.ts` (gravure, mini coffres, liste sur or sablé, carnet, appui long).
- Liste : paiement partiel, « en cours » annulable, validation, rapports. Ligne : besoin ou engagement, date facultative.
- Les lignes non soldées figurent dans « À planifier » ; datées, aussi dans le Plan et les rubriques. Elles ne pèsent pas sur le solde.
- Changement de calcul : confirmer un paiement retire désormais l'argent du compte (avant, il revenait dans le disponible).
- Données : champs ajoutés seulement (nature, dateISO, paiements, lieu) ; aucune migration.
- Contrôles : `tsc --noEmit`, `scripts/recette-coffre.cjs` et recettes existantes.
- Retour arrière : revenir à 439d6a1. Les paiements déjà confirmés restent dans les écritures.

## Design final (28 déc. 2026, validé)
Intérieur bleu nuit à plaques rivetées, cadre or en profondeur, fenêtres depuis le bas sur sable marqué F4
(argent pour Titan), valeurs qui montent. Styles et matières : `src/components/coffre/interieur.ts`.
Aucune donnée ni règle de calcul changée. Retour arrière : `git revert` de ce commit.

## Gravure et montants (28 déc. 2026)
Textes des cadres gravés en dégradé ; information principale en vieil or (argent foncé pour Titan). Mini coffres : K à partir de 10 000 (montantPetit), M à partir du million. Retour arrière : git revert de ce commit.
