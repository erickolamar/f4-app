# Optimisation de la fenêtre Plan

Le titre « Mon plan », son texte d’introduction et la seconde carte « Prévu » ont été retirés. Le bandeau conserve une seule synthèse Prévu / Payé / Reste, avec un solde compact. Le rapport et la gestion des charges restent accessibles dans le menu ⋯ du bandeau.

La liste occupe toute la hauteur disponible, y compris vide ou avec une seule dépense. Les lignes restent interrogeables ; ajout, paiement, historique des règlements et défilement sont conservés. Le montant du bandeau est aussi synchronisé avec les dates d’une période libre. L’information de tenue reste dans le bandeau permanent de F4, sans répétition dans Plan.

## Vérifications

- TypeScript et compilation web : réussis.
- 8 contrôles navigateur ciblés : réussis, sans exception détectée.
- Listes de 0, 1 et 8 dépenses ; développement et défilement.
- Rapport depuis ⋯, période libre, retour à aujourd’hui, ligne détaillée, paiement et saisie.
- Largeurs 320, 390, 820 et 1440 : aucun débordement horizontal.
- Sur 390×844 : première ligne à 280 px contre 461 px avant, soit 181 px gagnés. Zone de liste : 445 px avec une ligne.
- Les neuf fichiers du moteur et du stockage restent identiques à l’archive de référence ; clé de stockage conservée.

Les captures utilisent des données de test dans des sessions isolées. Aucune donnée utilisateur n’est modifiée. Les vérifications physiques iPhone/Safari restent à faire.

Bundle : index-63e0c0b469db40c4cd730c7c6ad782cf.js
SHA-256 : 63e0c0b469db40c4cd730c7c6ad782cf3980381d9737fe70f87d0e086711a04e

Branche : optimisation/plan-compact. Référence précédente : migration/f4-jyo-premium.
