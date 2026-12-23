# Fenêtre Saisir : le carnet

Branche `evolution/saisie-carnet`, à la suite de Suivi et Rapports. Non publiée. Maquette validée : `F4-Saisir-validee.html`.

## Ce qui change
- **Une même place sous la phrase** : récentes saisies au repos, montant et « Il restera » pendant l’écriture.
- **Récentes saisies** : cinq lignes, défilement, résumé du jour, fenêtre à 75 % ou plein écran, filtres et statistiques fixes, dernière opération annulable.
- **Cartes** : deux lignes de trois, seulement les échéances du jour affiché ; le reste apparaît si l’échéance est entamée. L’appui long ouvre l’occurrence, puis la fiche.
- **Épingles** : ligne plus petite, recherche au fil de l’écriture, épingle libre possible.
- **Catégorie** : un toucher sur la pastille ouvre une recherche à sa place. Choisir, écrire une nouvelle, ou revenir à l’automatique (ce que le choix venait d’apprendre est alors oublié). Entrée ne retient que s’il n’y a pas de doute. Appui long : liste entière. Une nouvelle catégorie n’existe que par l’opération et l’association locale.
- **bnk Pulse** : place fixe, jamais au-dessus des cartes. Une réponse enregistre directement ; l’alerte d’impact sur le plan demande toujours une confirmation.
- **Type, état et compte** : bascule en un toucher quand il n’y a que deux choix.
- **Zone de saisie en haut ou en bas** : appui long sur le champ, ou Options de saisie.

## Erreurs corrigées
- Après une vente, la dépense suivante restait « Entrée » et augmentait le solde. Le type suit maintenant la phrase, sauf choix manuel.
- Le montant d’une carte restait après l’effacement du texte.
- En passant d’un champ à l’autre, le clavier levé n’était plus reconnu.
- Après un enregistrement, la date revient à aujourd’hui et l’état à « Effectuée ».

## Calculs (`src/domain/saisieCarnet.ts`, lecture seule)
- Éco = (économies confirmées − dépassements) ÷ prévu des mêmes échéances, avec les écarts existants de F4. Un paiement partiel et un achat hors plan ne comptent ni en plus ni en moins.
- Reste : occurrence choisie uniquement, avec ses versements.

## Données
- Aucune migration. Seul ajout, facultatif : `preferencesSaisie.epinglesLibres`. Une version antérieure l’ignore.
- Position, zones repliées et filtre : clé `f4-saisie-vue` de l’appareil, hors des sauvegardes.

## Recette
- `npm run recette:carnet` : 9 contrôles, plus 4 pour les catégories.
- Scénarios web adaptés au nouveau comportement : opérations rapides 8/8, bnk Pulse 16/16, saisie intelligente 17/17, langage 6/6.
- Dans saisie épurée, catégorie-observation et listes, les échecs restants existaient avant ce travail (anciens libellés de Suivi et des fiches).
- Clavier levé simulé dans Chrome. À vérifier sur un vrai iPhone : clavier, appui long sur le champ, VoiceOver.

## Retour arrière
`git revert` du commit. Aucune donnée à restaurer.
