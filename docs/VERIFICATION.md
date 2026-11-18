> Historique de la version Accompagné précédente. Pour la passe Mini-F4, voir ../README-PASSE-1.md et le dossier passe1. Les affirmations de fichiers financiers inchangés ci-dessous décrivent cette version précédente.

# Vérifications F4 / JYO — direction Accompagné

Version du 18 novembre 2026, branche design/ux-accompagne.

## Résultat local

- TypeScript : aucune erreur sur les sources finales. Diff Git sans erreur d’espacement.
- Recette financière fournie : **41 scénarios réussis, 0 échec**.
- Intégrité : **9 fichiers financiers inchangés octet pour octet** ; **7 sources JYO originales inchangées**. Clé de stockage miniF4-storage-v2 conservée.
- Export Expo web réussi, puis assemblage JYO, chargement ES module et chemins publics des 19 polices vérifiés.
- Bundle : /_expo/static/js/web/index-29e4a2772dfab0249fa14c402931a835.js ; 2684604 octets ; SHA-256 29e4a2772dfab0249fa14c402931a8351f49e342dea626ef6404d2d49443b407.
- **20 contrôles navigateur ciblés réussis** : 8 Accompagné, 8 Plan, 3 écritures/annulation/persistance, 1 grand montant. Aucune exception JavaScript dans les sessions de recette.

## Parcours vérifiés

1. Focus Accompagné : solde issu du stockage, diagnostic À compléter sans plan déclaré, données inchangées par consultation.
2. Solde, indice de sécurité et flux mensuel : fiches réelles conservées, fermeture Échap et retour du focus.
3. Déclarer, Comprendre et Ajuster : accès aux fenêtres existantes ; détails du diagnostic repliables ; journal accessible.
4. Diagnostic guidé toujours accessible, sans suppression des données financières.
5. Entrée depuis la saisie : ouverture de la déclaration existante, revenu de recette enregistré par le vrai formulaire, disponible non modifié artificiellement.
6. Plein écran système : document.fullscreenElement réellement actif, puis sortie. Préférence de mouvement réduit respectée.
7. Rechargement conservant le revenu et le solde.
8. Focus, Plan, Suivi et Rapports à 320, 390, 820 et 1 440 px : aucune largeur de document supérieure au viewport ; aucun texte visible inférieur à 12 px hors icônes.
9. Plan : synthèse unique, liste utile avec 0, 1 et 8 dépenses, filtres et période libre, rapport détaillé, paiement et ajout de dépense. À 390×844 avec une ligne : début de liste à 270 px, hauteur 434 px ; première ligne à 283 px.
10. Paiement de recette : disponible de 10 000 à 8 500 FCFA, règlement et validation réels enregistrés.
11. Rapprochement de recette : 0 à 100 000 FCFA avec entrée justifiée et journal ; annulation suivante strictement sans mutation ; données conservées après rechargement.
12. Grand montant saisi au clavier F4 : 9 999 999,99 entièrement visible à 320×700. Largeur du texte et du conteneur : 215 px.

Les montants ci-dessus sont exclusivement des données de recette dans des contextes navigateur isolés. Ils ne sont pas livrés comme données initiales et ne modifient pas les finances de l’utilisateur.

## Provenance et présentation

Les sources réelles de JYO sont conservées dans src/jyo/vendor. Leur cascade est chargée dans une couche CSS pour préserver les styles des contrôles F4. L’application JYO originale et l’archive F4 d’origine ne sont pas modifiées.

La comparaison initiale avec JYO Lecture aux mêmes dimensions reste disponible dans docs/preuves. Aucun contenu de lecture n’est introduit dans F4. La direction approuvée et ses adaptations sont décrites dans UX-ACCOMPAGNE.md.

## Publication et limites

Projet dédié : f4-jyo-premium. Adresse conservée : https://f4-jyo-premium.vercel.app/ . Les projets mini-f4 et mini-f4-stable restent inchangés. La vérification de la publication figure dans verification-publication.json : HTTP 200, empreintes du bundle, styles et police, ouverture des fenêtres et absence d’exception JavaScript.

Aucun test physique sur iPhone/Safari ou Android natif. Les contrôles navigateur ne constituent pas une recette exhaustive de toutes les combinaisons métier. Les fonctions partielles de l’archive d’origine restent décrites dans l’audit ; cette mise à jour ne les présente pas comme terminées.

Les données restent dans le navigateur, sur la même origine et avec la même clé ; aucun transfert depuis les anciennes adresses F4 n’a été effectué.

## Reproduction

- pnpm typecheck
- pnpm recette
- pnpm build:web
- pnpm verify:migration
- node scripts/serve-web.cjs 18085

Les preuves ciblées sont conservées dans docs/preuves et dans les livrables de vérification. Les sources, le build web et l’historique Git sont inclus dans l’archive de livraison.
