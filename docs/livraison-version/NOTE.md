# Version de livraison (25 décembre 2026)

## Ajouté
- Entrée : chargement, fenêtre de connexion (ligne à dessiner, Apple et Google « Bientôt », essai sans compte, restauration), trois pages interactives, puis consultation (src/entree ; `node scripts/generer-entree.cjs` après modification de entree.html).
- Prise en main en 5 étapes après le premier parcours (GuidePrise).
- « Passer en budget » : depuis Ajuster et depuis Plan > Que faire ? (domain/passerEnBudget, recette-passer-en-budget : 5/5).

## Corrigé
- Restauration proposée au seul accueil ; diagnostic sans difficulté conduit à la feuille de route ; compteurs d'étapes en doublon retirés ; ancien OnboardingScreen supprimé.

## Vérifié
- TypeScript sans erreur ; 52 recettes sans navigateur réussies.
- Les recettes navigateur du dépôt n'ont pas été rejouées (module Playwright introuvable depuis le dépôt). Parcours contrôlés par scripts séparés à 390 x 844. iPhone réel non testé.

## Pas fait
- Connexion Apple / Google : boutons affichés désactivés avec « Bientôt » ; aucun compte n’existe tant que les accès et un serveur ne sont pas configurés.
- Entrée animée hors navigateur (versions natives) : passage direct au parcours.
- Deux boutons « + » en consultation ; blocs « Non calculable » sur un compte vide.
- Budget à partir de dépenses avec avances, ponctuelles ou échelonnées : non proposé.
- « Passer » sur les trois pages mène au parcours (la maquette revenait à la bienvenue).
