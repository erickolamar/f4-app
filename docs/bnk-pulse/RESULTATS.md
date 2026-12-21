# Vérification BNK Pulse — 21 décembre 2026

- Contrôle TypeScript et construction web : réussis.
- 7 contrôles financiers ciblés et 418 contrôles de non-régression : réussis.
- 16 scénarios navigateur sur le build final : réussis, aucune erreur JavaScript.
- Largeurs mobiles : 320, 375 et 414 px ; viewport de clavier simulé, toucher et balayage testés en émulation mobile.
- Le passage aux validations habituelles et la réactivation conservent la saisie.
- Le risque préexistant inchangé ne déclenche pas d’alerte répétée ; un risque aggravé nécessite un accord explicite.
- Vérification sur un iPhone physique et Safari restant à réaliser.

Voir [le fonctionnement](INTEGRATION.md), [les 16 scénarios](recette-navigateur.json) et [l’empreinte de construction](construction.json).

## Publication vérifiée

Publié sur [F4](https://f4-jyo-premium.vercel.app/) le 21 décembre 2026. Le code servi est identique au build testé ; les 52 ressources publiques contrôlées sont accessibles. Cinq parcours ont été exécutés sur le site publié, avec des profils isolés et des données fictives : tous réussis.

Preuves : [publication](publication.json) et [parcours publics](publication-parcours/recette-navigateur.json).
