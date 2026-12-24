# Validation d’une liste par un proche

Parcours : liste → « Faire valider » → lien (7 jours, une réponse) → la personne coche, modifie, renvoie (connexion demandée à l’envoi) → rapport des écarts → « Exécuter » → pointage → journal.

Code : `server/connect.cjs` (valread, valshare, valanswer, valcancel, valpaid), `src/components/ValidationListe.tsx`, `src/domain/validationListe.ts`, `ListeDepenses.tsx`.
Test : `node scripts/recette-validation-liste.cjs`.

## Plusieurs besoins
Mes besoins → « Faire valider » → cocher → un seul lien. « Exécuter » passe chaque besoin validé en pointage ; non validé : inchangé ; ligne ajoutée : nouveau besoin ; besoin changé depuis l’envoi : laissé tel quel et signalé.
Liste groupée : « Payer une partie » (dans l’ordre) et « Tout payer ». Besoins réglés : ligne « Payés » repliée (`BesoinsPayes.tsx`).
Code : `src/domain/validationGroupe.ts`, `src/components/ValidationBesoins.tsx`. Test : `node scripts/recette-validation-besoins.cjs`.

## Avant toute mise en ligne
Le site public passe par un serveur Connect distant dont le code n’est pas dans ce projet. Il ne connaît pas encore ces cinq demandes : « Faire valider » échouerait en ligne. Il faut les y ajouter d’abord. Il limite aussi la taille d’une demande à 8 192 octets : à vérifier pour les longues listes.

## Non testé
iPhone, carte « liste validée » dans l’activité Connect, partage réel par WhatsApp.
