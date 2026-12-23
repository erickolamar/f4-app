# Fenêtre Saisir : le carnet

Branche `evolution/saisie-carnet`, à la suite de Suivi et Rapports. Non publiée. Maquette validée : `F4-Saisir-validee.html`, puis `F4-Saisir-intelligente.html`.

## Ce qui change
- **Une même place sous la phrase** : récentes saisies au repos, montant et « Il restera » pendant l’écriture.
- **Récentes saisies** : cinq lignes, défilement, résumé du jour, fenêtre à 75 % ou plein écran, filtres et statistiques fixes, dernière opération annulable.
- **Cartes** : deux lignes de trois, seulement les échéances du jour affiché ; le reste apparaît si l’échéance est entamée. L’appui long ouvre l’occurrence, puis la fiche.
- **Épingles** : ligne plus petite, épingle libre possible.
- **Ligne fine** : clavier levé, l’en-tête devient une ligne fixe avec Saisir, le logo et le solde.
- **Carte intelligente** (`src/domain/propositionSaisie.ts`) : dès la première lettre, l’opération la plus proche du premier texte, chiffres et date mis à part. Ordre : prévu ce jour-là (la plus utilisée d’abord), épingles, récentes, reste du plan. Espace prend le nom, un second espace le montant proposé, toucher la carte prend les deux. Effacer aussitôt rend les lettres. Un montant écrit n’est jamais remplacé. Le « point automatique » des téléphones compte comme second espace. Un nom qui contient une date ne se prend qu’en touchant la carte.
- **Compte et commentaire** : visibles dès la première lettre, clavier levé compris. Avec un seul compte, son nom est affiché sans choix.
- **Catégorie et Épingler** : le bouton s’élargit sur place, trois suggestions au plus flottent sans déplacer le reste. Entrée prend la ligne dorée ; toucher ailleurs referme. Appui long : liste entière. « Automatique » oublie aussi ce que le choix venait d’apprendre.
- **Très petite hauteur (moins de 380 points)** : bnk Pulse n’apparaît que s’il a une question ou une alerte.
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
- `npm run recette:carnet` : 9 contrôles, 4 pour les catégories, 10 pour la carte intelligente et les recherches discrètes.
- Scénarios web adaptés au nouveau comportement : opérations rapides 8/8, bnk Pulse 16/16, saisie intelligente 17/17, langage 6/6.
- Dans saisie épurée, catégorie-observation et listes, les échecs restants existaient avant ce travail (anciens libellés de Suivi et des fiches).
- Clavier levé simulé dans Chrome. À vérifier sur un vrai iPhone : clavier, espace et double espace, appui long sur le champ, VoiceOver.

## Retour arrière
`git revert` du commit. Aucune donnée à restaurer.
