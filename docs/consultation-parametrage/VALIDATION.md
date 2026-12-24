# Validation d’une liste par un proche

Parcours : liste → « Faire valider » → lien (7 jours, une réponse) → la personne coche, modifie, renvoie (connexion demandée à l’envoi) → rapport des écarts → « Exécuter » → pointage → journal.

Code : `server/connect.cjs` (valread, valshare, valanswer, valcancel, valpaid), `src/components/ValidationListe.tsx`, `src/domain/validationListe.ts`, `ListeDepenses.tsx`.
Test : `node scripts/recette-validation-liste.cjs`.

## Avant toute mise en ligne
Le site public passe par un serveur Connect distant dont le code n’est pas dans ce projet. Il ne connaît pas encore ces cinq demandes : « Faire valider » échouerait en ligne. Il faut les y ajouter d’abord.

## Non testé
iPhone, carte « liste validée » dans l’activité Connect, partage réel par WhatsApp.
