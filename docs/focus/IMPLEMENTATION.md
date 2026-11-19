# Focus Essentiel — modifications ciblées
Branche : evolution/focus-periode-essentiel.

## Présentation
- Focus mobile : période cliquable, solde disponible, risque daté, action principale et trois indicateurs.
- Détails directs dans les fenêtres F4 : solde, ISF, projection, échéances, jours difficiles, imprévus et économies.
- La composition desktop reste conservée. Le nouveau Focus web est limité aux largeurs ≤ 480 px.
- Les chiffres des captures proviennent uniquement de contextes de recette isolés.

## Période et préservation
- Le mode mobile (1 / 3 / 6 mois) et le mode fixe sont conservés explicitement.
- Une ancienne date de fin reste fixe ; aucune ancienne intention de période mobile n’est inventée.
- Changer de période recalcule depuis le solde actuel et les flux déclarés, sans paiement ni nouvelle saisie.
- La référence avance au changement de jour et au retour dans l’application.
- Les mini F4 conservent chacune leur période, sans modifier la période personnelle, le budget ou la durée du projet.
- Une copie locale miniF4-before-focus-v1 précède la première écriture ; la clé de données existante est conservée.

## Cohérence financière
- L’analyse principale et les scénarios futurs utilisent la période affichée.
- La tenue à court terme jusqu’au revenu reste disponible avec son propre horizon indiqué.
- Le premier manque et le manque maximal restent distincts.
- La formule ISF personnelle et les commandes financières sont conservées.
- Imprévus observés et hypothèses futures sont séparés. Une observation future n’est pas déclarée complète.
- Les économies du Focus concernent les échéances de sa période ; les impayés connus restent inclus dans le reste à payer.

## Menu mobile
- Position fixe au bord inférieur du viewport visible, au lieu d’un simple empilement flexible.
- Réservation de la hauteur réelle mesurée du menu ; maintien des cinq onglets.
- Une seule marge de sécurité basse ; aucun grand remplissage arbitraire.
- Styles de fixation commentés et limités au mobile.
- La saisie plein écran garde son comportement existant.

## Vérifications
Résultats détaillés dans recette-financiere.json et recette-navigateur.json.
La recette navigateur mesure les largeurs 320 / 375 / 414 / 480 px, les hauteurs réduites, le texte à 200 %, les détails et l’isolation Mini F4.
Le décalage de viewport est un contrôle de géométrie simulé, pas un clavier physique.
La validation sur iPhone réel, Safari et application installée reste nécessaire. Aucun test physique n’est prétendu.

## Fichiers concernés
- src/domain/horizon.ts : résolution pure des périodes.
- src/domain/resultats.ts : analyse principale commune et imprévus sur la période choisie.
- src/hooks/useResultatsFinanciers.ts : changement de jour et reprise.
- src/store/useAppStore.ts : paramètres, isolation par projet et sauvegarde.
- src/screens/ParcoursScreen.tsx : réutilisation du sélecteur de période.
- src/components/FocusEssentiel.tsx et HomeScreen.tsx : nouvelle composition mobile.
- src/components/NavigationF4.tsx et src/jyo/f4.css : ancrage et espace réservé au menu.
- src/components/StudioAjustement.tsx, SuiviScreen.tsx, useValidationFinanciere.tsx : cohérence des résultats et simulations.
- src/components/BilanEcheances.tsx : rappel de la période dans les détails.
- src/components/SyntheseResultats.tsx : modes explicites des réglages existants.
- src/programmes/projection.ts et vueF4.ts : projection limitée à l’horizon choisi sans changer le projet.
- scripts/recette-focus.cjs : contrôles financiers supplémentaires.

## Résultats finaux avant publication
- Vérification TypeScript et construction web : réussies.
- 151 contrôles financiers : 133 existants et 18 spécifiques au Focus, tous réussis.
- 300 comparaisons avec la référence financière : aucun écart.
- 15 parcours et contrôles du Focus en navigateur : tous réussis.
- Parcours guidé personnel complet : 14 actions, toutes réussies.
- 7 sources JYO originales vérifiées inchangées.
- Code testé : empreinte et fichiers dans construction.json.

## Publication vérifiée
- Lien : https://f4-jyo-premium.vercel.app/
- Source publiée : 128c6c37dcf528e5482d19f65a8c3d485351d433
- Déploiement : dpl_5Nob7igu2fyZLygjWCRBkqQFQqL4
- Empreinte de l’application publiée : 79f0ea20e1e38f636c9ab7446dbbafbe6e83ad880915c6af6465ee53bbc111c7
- Vérification en ligne : 2026-11-19T05:59:59.641Z
- Fichiers publiés identiques aux fichiers testés ; aucune erreur navigateur.
- Le menu mesuré se termine à 844 px pour un écran visible de 844 px.
- Safari sur iPhone physique et mode installé restent à confirmer.
