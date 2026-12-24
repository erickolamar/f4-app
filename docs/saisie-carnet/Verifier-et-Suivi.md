# « Vérifier ma saisie » et filtres de Suivi

## Fiche « Vérifier ma saisie » (`VerifierSaisie.tsx`)
- Deux colonnes : date et heure, libellé, catégorie, montant (total), quantité (1 par défaut), compte, commentaire.
- Un toucher met la case en modification. L'icône de liste, en haut, ouvre le détail et revient à la fiche.
- L'heure et la quantité sont gardées avec l'opération ; elles ne changent pas les calculs.

## Suivi
- Total en haut : sans filtre, entrées moins sorties.
- Toucher un jour ou un mois filtre ; toucher de nouveau retire le filtre.
- Semaine et Mois : période en cours, en historique comme en prévision.
- Calendrier : appui long pour plusieurs dates, glisser pour une plage.
- « Filtrer » : nom ou montant, type, raccourcis, dépense ou catégorie. Une ligne de liste liée compte
  pour le montant payé par l'opération (ou le reste à payer en prévision).
- Les 10 plus grosses dépenses : hors épargne, virements et ajustements.

## Contrôles
`npx tsc --noEmit -p .` ; `npx tsc -p tsconfig.recette.json && node scripts/recette-filtres-suivi.cjs`.
Parcours à l'écran joués sur le site exporté (320 à 390 px), pas sur un iPhone réel.

## Revenir en arrière
`git revert` du commit de cette passe. Aucune donnée migrée ; les champs `heure` et `quantite` ajoutés
sont ignorés par l'ancien code.
