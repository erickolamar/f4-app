# Coffre interrogeable, liste du coffre, rappels

Branche `evolution/coffre-liste-rappels`, partie de `3d6fbe8` (version en ligne). Aucun serveur modifié, aucune migration.

## Contrôles (29 décembre 2026)
`npx tsc --noEmit` ; recettes coffre, non-regression, fenetre-suivi, mon-argent, listes, motif-pret,
validation-besoins, validation-liste ; `node scripts/recette.cjs` (41 scénarios, 0 échec).
Écrans vérifiés dans le navigateur à 390 × 844. Non essayé sur iPhone.

## Mast-Plan et paiements par le coffre
- Une ligne prise par le coffre reste dans le Mast-Plan, avec la mention du coffre ; la part couverte ne pèse plus
  sur le compte courant.
- Un paiement par le coffre est une dépense : récentes saisies, analyse, « Réglé », avec le nom du coffre.
  Il se corrige depuis le coffre uniquement.
- Une ligne écrite dans la liste du coffre est ajoutée aux investissements du Mast-Plan et y reste si on la retire.
- « Payé hors coffre » est supprimé : on paie avec le coffre ou avec le compte courant.

## Limites
- Les paiements de coffre faits avant cette version ne sont pas ajoutés après coup aux saisies.
- Le coffre ne prend que les lignes ponctuelles, pas encore entamées.
- Les rappels listent les dates passées des dépenses prévues une fois, pas celles des dépenses périodiques.
- Les investissements ponctuels sont désormais comptés dans la projection.

## Retour arrière
Avant publication : ne pas pousser la branche. Après publication : annuler (`git revert`) les commits
de la branche, puis publier. Les données ajoutées (lignes de coffre, paiements, mentions) restent enregistrées.
L'ancienne version ne connaît pas les lignes de coffre de nature « investissement » : les retirer des listes avant
le retour arrière.

## Mon argent et carnet par compte

- Mon argent : « + Ajouter un compte » ouvre la création existante (`ComptesFenetre ajout`) et revient ensuite.
- Coffre : avec un ou plusieurs mini coffres ouverts, le Carnet ne montre que leurs comptes ; « Tout voir » montre tout.
- Retour arrière : annuler le commit qui ajoute cette section.
