# F4 — intégration de la saisie intelligente

21 décembre 2026 · branche integration/saisie-intelligente-20261221

## Avancement

| Passe | Livré | Avancement |
| --- | --- | --- |
| 1 — gestionnaire commun et Smart Zero | Arbitrage, décimales exactes, protection des autres valeurs, limites, annulation | 100 % |
| 2 — suggestions et apprentissage | Filigrane unique, classement local, mémoire par F4 et champ, réglages | 100 % |
| 3 — intégration et recette | Champs raccordés, construction et recette automatisée terminées ; claviers physiques à vérifier | 95 % |

La version est publiée et vérifiée sur https://f4-jyo-premium.vercel.app/ depuis le 21 décembre 2026. Le code servi correspond exactement à la construction testée.

## Comportement livré

- Le design F4, les couleurs, les tailles, les cartes d’opérations rapides et les validations financières existantes sont conservés. Le filigrane occupe le champ existant ; l’ancienne liste de trois suggestions a été remplacée par cette proposition unique, conformément au PDF.
- Smart Zero : deux espaces rapides après un montant simple font × 1 000 ; le geste se répète. Exemple : Transport 25 → Transport 25 000 → Transport 25 000 000. La virgule décimale est calculée avec des centimes entiers. Le curseur reste après le montant. Aucun paiement n’est créé par un espace.
- Un point volontaire, un collage, une composition IME, une date, un téléphone, une référence, une quantité ou un calcul incomplet ne déclenchent pas la multiplication. Les événements de clavier ambigus restent une saisie normale. Le remplacement automatique par un point n’est interprété que si la preuve des deux espaces est disponible.
- Le suffixe gris ne fait jamais partie du texte enregistré avant acceptation. Une seule proposition suffisamment fiable est affichée, actualisée pendant la frappe. Une sélection, un curseur au milieu du texte, une composition et la perte du focus masquent la proposition.
- L’acceptation par espace est facultative, désactivée par défaut. Sur ordinateur, lorsqu’elle est activée, un deuxième espace rapide restaure exactement le texte initial et ajoute un seul espace. Cette annulation prime sur Smart Zero. La suggestion rejetée n’est pas reproposée immédiatement.
- Sur les navigateurs tactiles iOS/Android non vérifiés, l’acceptation par espace reste inactive même si la préférence est activée. Le réglage l’explique. Le clavier habituel demeure utilisable.
- L’apprentissage a lieu après une validation effective de l’opération ou du formulaire, jamais à chaque frappe. La mémoire est séparée par contexte personnel/Mini F4 et par champ ; les montants et données détectées comme sensibles ne sont pas appris. Une acceptation annulée compte comme rejet.
- La mémoire est bornée : 60 zones, 300 entrées par zone, 32 contextes par entrée. Son effacement est indépendant des soldes, opérations, associations et journaux financiers. Aucun service de suggestion distant et aucune dépendance supplémentaire.
- La correction des prénoms n’est pas ajoutée. Les mots personnalisés exacts sont protégés.

## Champs raccordés

Saisie + rapide et guidée ; composition du Plan ; saisie rapide et libellés/montants des charges, engagements, besoins, entrées et investissements de la consultation ; montants d’ajustement/fractionnement et nouvelle ressource de correction.

Les champs de dates, références, notes libres et pourcentages ne reçoivent pas Smart Zero. Aucun nouvel écran de recherche n’a été inventé. L’adaptateur conserve le TextInput natif en repli ; les gestes et le filigrane web ne sont pas revendiqués dans une application native Expo non testée.

Les phrases Chaque premier/deuxième dimanche et Chaque fin du mois sont reliées aux règles mensuelles de charges déjà existantes. Fin du mois seul reste une date ponctuelle. Les entrées ne prennent pas en charge cette règle ordinale : elles gardent leur paramétrage existant, avec un message explicite au lieu d’une récurrence inventée. Les syntaxes k, M, dates proches et calculs existants sont conservées.

## Réglages

Saisir → roue dentée → Intelligence et associations → Complétion et Smart Zero.

Trois points principaux : Smart Zero, suggestions en filigrane, puis Acceptation/délai/mémoire. Délai initial 350 ms ; choix 250/350/500 ms. L’effacement des suggestions demande une confirmation et ne touche pas aux finances.

## Vérification

| Ensemble | Résultat |
| --- | --- |
| Gestionnaire, suggestions, mémoire et grammaire | 31 contrôles réussis |
| Interactions navigateur de saisie intelligente | 17 scénarios réussis |
| Régression BNK Pulse, paiements Plan, budget, parcours habituel | 16 scénarios réussis |
| Cohérence financière, résultats, contextes, Mini F4 et BNK pur | 425 contrôles réussis |
| Langage de saisie existant | 6 scénarios réussis |
| TypeScript complet et export web Expo | Réussis |

Profils de navigateur isolés et données fictives uniquement. Aucun profil utilisateur ni donnée personnelle de production n’a été manipulé.

La suggestion locale est mesurée sur cette machine à 6.57 ms au percentile 95, maximum 9.00 ms sur 200 évaluations. Il ne s’agit pas d’une mesure sur téléphone.

La recette vérifie le double espace, l’acceptation/annulation, les données exclues, les décimales, le point automatique simulé avec preuve, les compositions, le curseur, l’effacement mémoire, les zones distinctes, l’enregistrement d’un montant exact et l’absence de validation implicite. Les largeurs 320/375/414 px, le défilement horizontal interne du champ et le texte du champ agrandi à 200 % ont été vérifiés. Ce dernier contrôle est une simulation CSS ciblée, pas un test du zoom système de l’iPhone.

## Compatibilité réelle et limites

| Plateforme / clavier | Vérification réalisée | Comportement retenu |
| --- | --- | --- |
| Windows / Edge / événements de frappe ordinateur | Recette réelle du navigateur, 17 scénarios | Filigrane, Smart Zero et acceptation/annulation optionnelle vérifiés |
| Affichage mobile Chromium 320/375/414 | Émulation de dimensions, contrôle visuel des captures | Présentation conservée, pas de débordement parasite constaté |
| Safari iPhone / clavier Apple | Appareil physique non disponible ; seul le repli via identification iPhone a été testé | Acceptation par espace inactive ; aucun support universel revendiqué |
| Android / Gboard | Appareil physique non testé | Acceptation par espace inactive ; gestes monétaires seulement avec événements fiables |
| Android / clavier constructeur | Appareil physique non testé | Même repli conservateur |
| Application native Expo iOS/Android | Compilation des types seulement, pas de build natif ni appareil testé | TextInput habituel ; aides web non activées |

Pour terminer la recette physique : essayer 25 + deux espaces avec et sans point automatique ; 2,5 ; une date ; Trans ; une sélection ; collage ; Entrée/Terminer ; vérifier montant final, une seule écriture et clavier accessible. Ne pas activer l’acceptation par espace sur ces plateformes avant validation de l’annulation.

## Fichiers de code

- package.json
- src/components/AjustementSpecifique.tsx
- src/components/ComposerPlan.tsx
- src/components/ComposerRapide.tsx
- src/components/ConsultationScreen.tsx
- src/components/NouvelleRessourceCorrection.tsx
- src/components/ReglagesSaisie.tsx
- src/components/RegleDepenseGuidee.tsx
- src/components/SaisieOperation.tsx
- src/domain/langageSaisie.ts
- src/domain/saisieAvancee.ts
- src/domain/saisieTypes.ts
- src/programmes/ui.tsx
- src/store/useAppStore.ts
- scripts/recette-saisie-intelligente-web.cjs
- scripts/recette-saisie-intelligente.cjs
- src/components/TextInputIntelligent.tsx
- src/components/TextInputIntelligent.web.tsx
- src/domain/reglesSaisie.ts
- src/domain/saisieIntelligente.ts
- src/domain/saisieSessions.ts
- src/domain/suggestionsSaisie.ts

Les scripts de recette sont disponibles dans package.json : recette:saisie-intelligente et recette:saisie-intelligente:web. Les résultats JSON et captures de cette passe se trouvent dans ce dossier et pulse-regression/. Les anciens rapports ont été conservés ; les nouveaux résultats financiers sont copiés dans finances/.

## Publication vérifiée — 21 décembre 2026

Site : https://f4-jyo-premium.vercel.app/

Source publiée : 2806e19249e798f9052fc0307bbb9e25139791c0. Déploiement : dpl_BVw7XAUeRDfWZ5T38wWA9shMDx1s.

Les 52 ressources publiques contrôlées sont accessibles. Les 5 scénarios de saisie exécutés sur le site publié passent : filigrane, acceptation désactivée par défaut, activation/annulation facultative sur ordinateur, Smart Zero et paiement exact, montant guidé exact. Les 6 scénarios de démarrage passent également, y compris stockage inaccessible, sauvegarde saturée, JSON invalide et versions de données inconnues. Aucun profil utilisateur réel n’a été modifié.

Preuves : [publication](publication.json), [parcours publics](publication-parcours/recette-navigateur.json), [démarrage public](publication-demarrage/recette.json). Les essais sur claviers physiques restent à réaliser ; les protections décrites plus haut restent actives.
