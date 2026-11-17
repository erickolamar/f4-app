# Vérifications de la version F4 / JYO

## Résultat
- TypeScript : aucune erreur sur les sources finales.
- Recette financière fournie : **41 scénarios réussis, 0 échec**.
- Intégrité : **9 fichiers financiers inchangés octet pour octet**, y compris le store, la projection, les règles de charges, les rapports et le suivi.
- Provenance : **7 sources JYO originales inchangées** ; source JYO et archive F4 d’origine toujours identiques à leurs empreintes initiales.
- Export Expo web : réussi. Bundle : index-63e0c0b469db40c4cd730c7c6ad782cf.js ; 2679752 octets ; SHA-256 63e0c0b469db40c4cd730c7c6ad782cf3980381d9737fe70f87d0e086711a04e.
- Assemblage HTML/CSS et manifeste : validés par scripts/verify-migration.cjs.
- **15 contrôles navigateur de la migration initiale réussis** ; aucune erreur JavaScript détectée dans ces sessions de recette.

## Parcours réellement testés dans Edge isolé
1. Bienvenue → accès au cockpit Focus, avec l’état initial vide de F4.
2. Appui sur le solde → fiche réelle avec courbe, détails et action de mise à jour.
3. Boucle de navigation au clavier dans la fenêtre, fermeture par Échap.
4. Activation du **plein écran système** : document.fullscreenElement devient effectivement actif, puis sortie du plein écran.
5. Plan → options (accès à la gestion des charges/revenus visible) et fermeture de la fenêtre.
6. Saisie plein écran : clavier numérique F4 et retour vers Focus.
7. Accès aux écrans Suivi, Rapports et Réglages.
8. Stockage conservé après rechargement.
9. Focus à **390×844, 820×1180 et 1440×900** : aucune largeur de document supérieure à celle du viewport ; cadre mobile à la hauteur du viewport.
10. Comparaison visuelle du JYO Lecture publié, une fois son interface chargée, aux **mêmes trois dimensions**. Captures dans docs/preuves. Les familles de couleurs, contours, surfaces et habillage proviennent des feuilles réelles ; F4 conserve son organisation financière.
11. Rapprochement réel dans une session de test : 0 → 100 000 FCFA, entrée justifiée, journal enregistré, **un seul ajustement de solde**. Aucun initialiseur de données de démonstration n’est livré à l’utilisateur.
12. Saisie de 95 000 puis annulation : **stockage strictement inchangé**.
13. Rechargement : solde, entrée et journal de test conservés.

La valeur de test est saisie par les formulaires dans un navigateur isolé. Elle ne correspond pas aux finances de l’utilisateur et ne figure pas dans l’état initial de l’application livrée.

## Comparaison visuelle
JYO de référence : https://arcanum-recits.clark-banaken.chatgpt.site/ . La première tentative n’avait capturé que son écran d’ouverture ; la comparaison finale attend sa disparition et utilise l’interface chargée. Captures de référence : jyo-reference-390.png, jyo-reference-820.png et jyo-reference-1440.png.
Les vues F4 et JYO restent différentes par leur fonction : aucune couverture, bibliothèque ou autre contenu de lecture n’a été introduit dans F4.

## Limites pratiques
- Aucun test physique sur iPhone/Safari ni sur Android natif. Clavier système iOS, zones sûres réelles, installation depuis Safari, changement d’orientation et gestes sur appareil restent à valider.
- Les écrans ont été exercés et une écriture financière complète a été testée ; tous les formulaires, toutes les mutations et toutes les combinaisons métier n’ont pas fait l’objet d’une recette exhaustive.
- L’archive F4 possède déjà des fonctions partielles décrites dans l’audit. Cette migration ne les présente pas comme terminées.
- Les données des sites F4 existants ne sont pas présentes dans l’archive et n’ont pas été importées dans cette nouvelle origine locale. Aucune donnée existante n’a été effacée.
- Aucune publication ni modification des sites F4/JYO existants n’a été faite.

## Reproduction
- pnpm typecheck
- pnpm recette
- pnpm build:web
- pnpm verify:migration
- node scripts/serve-web.cjs 18085

Le dépôt et l’archive contiennent les sources, le build web, la provenance, les preuves et un historique Git exporté. La validation finale sur le téléphone habituel de l’utilisateur reste nécessaire avant d’en faire sa version quotidienne.

## Export pour publication Vercel
Les 19 références de polices Expo ont été déplacées de /assets/node_modules/ vers /assets/fonts/ après constat d’erreurs 404 sur le premier déploiement. Une comparaison du JavaScript avant/après confirme que seules ces URL ont changé. Le script de vérification contrôle leur présence, et le nom du bundle porte sa nouvelle empreinte. Le moteur financier et les sources JYO restent intacts.

## Optimisation suivante de Plan
Voir OPTIMISATION-PLAN.md : huit contrôles ciblés supplémentaires, titre et montant redondants retirés, liste conservant une hauteur utile même avec une seule dépense.
