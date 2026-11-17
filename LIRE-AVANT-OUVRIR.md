# F4 avec le socle JYO Lecture

Double-cliquez sur **Ouvrir-F4.cmd**. Le lanceur ouvre la version compilée dans votre navigateur et garde un serveur local dans sa fenêtre. Fermer cette fenêtre arrête le serveur. Aucun déploiement en production n’est effectué.

Adresse à conserver : http://127.0.0.1:18085/ . Utiliser une autre adresse, même localhost, donne accès à un stockage de navigateur distinct.

Le bouton dans l’en-tête active le plein écran système lorsque le navigateur l’autorise. Échap permet d’en sortir. Sur iPhone, utilisez Ajouter à l’écran d’accueil pour le mode autonome ; les barres de Safari ne peuvent pas être supprimées par une simple feuille de style.

F4 conserve ses fenêtres, son Focus et ses fonctionnalités. Les détails chiffrés se consultent toujours par appui ; la saisie se ferme avec la commande de retour ajoutée au callback existant.

## Données
Le projet fourni ne contient pas les données enregistrées dans votre navigateur sur les sites F4 existants. Elles n’ont été ni modifiées ni effacées. Cette copie locale utilise son propre stockage. La clé F4 reste miniF4-storage-v2 pour conserver la compatibilité lors d’un éventuel remplacement sur la même origine. Il n’existe pas de synchronisation entre appareils dans l’archive.

## Développement
- Branche actuelle : optimisation/plan-compact ; base : migration/f4-jyo-premium ; référence intacte : f4-original.
- Dépendances : pnpm install --frozen-lockfile --node-linker=hoisted --store-dir=node_modules/.cache/pnpm-store --package-import-method=copy
- Contrôle des types : pnpm typecheck
- Recette financière : pnpm recette
- Compilation web : pnpm build:web
- Vérification des sources et du livrable web : pnpm verify:migration
- Serveur : node scripts/serve-web.cjs 18085

Le dossier dist contient la version déjà compilée. Ne pas l’ouvrir avec file:// : utiliser le serveur local.

Voir docs/AUDIT-MIGRATION-JYO.md et docs/VERIFICATION.md pour la provenance, les fonctionnalités conservées, les vérifications et leurs limites. Les captures étiquetées test relèvent d’une session de recette isolée ; aucune donnée de test n’est initialisée pour l’utilisateur.
