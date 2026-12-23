# Listes de dépenses (liste calculée et pointage)

## Ce qui change
- Étoiles de la saisie (ou menu) : la dépense devient une liste, ligne par ligne (« Bière 4 500 » = 4 × 500, correction proposée).
- Avec un titre : une seule dépense. Sans titre : une dépense par ligne.
- Total différent du budget : « Enregistrer le total » ou « Garder le budget ».
- Pointage : cocher une ligne, payer une partie (sans validation), payer tout ; une seule opération par liste et par jour.
- Une ligne peut être liée à une dépense existante : elle reste dans la liste, sans seconde opération, et compte comme payée dans le plan.
- Le lien est proposé pendant l'écriture.
- La liste s'ouvre depuis les fiches d'une dépense et depuis Suivi.

## Données
- Aucune migration. Ajouts facultatifs : `listesDepenses`, `brouillonsListes`. Une version antérieure les ignore.

## Contrôles
- `npx tsc -p tsconfig.recette.json && node scripts/recette-listes.cjs` : 28 contrôles.
- Parcours à l'écran à 390, 375 et 320 de large (Chrome, clavier simulé). À vérifier sur un vrai iPhone.
- `recette-saisie-carnet`, contrôle SCA-05 : échoue pendant l'heure qui suit minuit, car le test date ses paiements une heure plus tôt (déjà le cas avant ce travail).

## Limite connue, déjà présente avant ce travail
- Après avoir reporté le reste d'une dépense, F4 refuse de corriger le paiement déjà fait.

## Retour arrière
`git revert` des deux commits « Listes de dépenses ». Aucune donnée à restaurer.
