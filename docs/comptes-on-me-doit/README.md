# Comptes, transfert dans Saisir et « On me doit »

Maquettes validées le 31 décembre 2026.

- Codes des comptes (C01, E01, T01, CF01) : nouveau champ facultatif `codesComptes`, aucune migration.
- Transfert écrit dans Saisir ; mêmes règles que les fenêtres existantes (tontine, coffre).
- Une fenêtre par compte courant depuis Mon argent.
- Remise et monnaie (« Course 2000 sur 1500 Arnaud »), retour (« Arnaud rend 200 »), coût corrigé, argent non récupéré.
- Correctif lié : un paiement ajusté conserve désormais le prêt attaché (`ajusterPaiement`).

## Contrôles
`npx tsc --noEmit`, `npx tsc -p tsconfig.recette.json`, puis `node scripts/recette-course.cjs` et les recettes existantes.

## Retour arrière
`git revert` du commit, puis publication. Les données déjà saisies restent lisibles : le champ `codesComptes` est ignoré par l’ancienne version.

## Règle « somme donnée / coût »
- « X sur Y » : X donné, Y coût. « / » ne sert qu’à diviser (et « 300/jr » veut dire « par jour »).
- 2000 sur 1500 Arnaud : Arnaud doit rendre 500 (« On me doit »).
- 1500 sur 2000 [Paul] : 1500 sortent, 500 entrent dans les engagements (supprimés si le paiement est annulé).

## Rapprochement du solde (maquette validée)
Une seule fenêtre en 3 étapes, avec ou sans comptes ; un écart peut rester à justifier. Retour arrière : `git revert` de ce commit.

## Comptes, cotisations et « À payer » (maquettes validées)

- Cotisation créée depuis Saisir (« tontine … ») ou « + Cotisation » ; elle est rangée dans Épargnes.
- « D’où vient ce solde ? » : seulement les comptes qui composent le solde.
- Compte : bouton « Options » (Transférer, Rapprocher le solde, Prévisions), onglets « Historique » (transferts) et « À justifier » ; ces écarts figurent aussi dans Rappels.
- Tontine reçue : entre dans le solde courant par défaut (case à décocher dans la fiche).
- « À payer » compte les cotisations et épargnes programmées restant dans la période.

Retour arrière : `git revert` du commit correspondant ; aucune migration de données (champ facultatif `tontine.entree`).

## Clic sur le solde d’un compte (maquette validée)

La fenêtre du compte affiche les derniers transferts puis, en bas, « Rapprocher · corriger et justifier ». C’est le seul chemin : « Rapprocher » a quitté « Options » et « Changer le montant » a quitté Saisir. Dans Saisir, le solde d’un compte ouvre cette fenêtre ; « Afficher un autre solde » change le solde visible. Le solde de Focus garde son parcours.

Retour arrière : `git revert` du commit.
