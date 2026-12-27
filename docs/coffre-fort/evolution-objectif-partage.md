# Coffre-fort : ouvertures, objectif, liste, partage

- Ouvertures au choix : trois points, combinaison (3 chiffres), 3 endroits secrets, sans code.
- Intérieur selon l'ouverture : étagères, casiers ou tiroirs. Modèles Royal et Titan.
- Objectif facultatif et « Ma liste » avec total. Payer pour l'objectif sort l'argent du coffre
  sans remettre les jours à zéro ; la dépense elle-même se note dans Saisir.
  Progression = montant au coffre + montants déjà sortis pour l'objectif.
- Partage : lien `/#coffre=…` qui porte une photo du coffre. Rien n'est envoyé au serveur.
  Lecture seule, non révocable ; le code évite l'ouverture par mégarde, ce n'est pas une sécurité.
- Non inclus : alimentation par une autre personne (F4 Connect, demande le serveur).

## Données
Champs facultatifs ajoutés au coffre (`ouverture`, `code`, `lieux`, `objectif`, `liste`,
`motif` d'un mouvement). Aucune migration.

## Retour arrière
`git revert` du commit. L'ancienne version ignore les nouveaux champs ; elle remettrait
toutefois à zéro les jours après un paiement pour l'objectif.

## Contrôles
`node scripts/recette-coffre.cjs` après `npx tsc -p tsconfig.recette.json`.
Non essayé sur un iPhone réel ; sons non essayés.
