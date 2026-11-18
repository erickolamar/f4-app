# F4 — Résultats, Mini-F4 et confort mobile

Version publiée le 18/11/2026. Les quatre volets validés sont réunis dans la publication principale.

**Ouvrir F4 : [f4-jyo-premium.vercel.app](https://f4-jyo-premium.vercel.app/)**

Le socle React Native / Expo 54 et l’export React Native Web sont conservés, sans mise à jour de dépendances.

La version précédente est conservée. Les données restent dans le navigateur de l’utilisateur, sur la même origine. Le ZIP original et JYO Lecture n’ont pas été modifiés.

## Fonctions conservées

Focus, Plan, Saisir, Suivi et Rapports ; consultation ; parcours guidé ; diagnostic avec train de vie, ISF et jours difficiles ; ajustements et feuille de route ; charges, engagements et besoins ; revenus, épargne et investissements ; justification du solde, impayés, avances et paiements partiels ; historique, exports et rapports.

Les Mini-F4 liées et indépendantes conservent la consultation et les fenêtres F4 partagées, les fonds réels, le diagnostic propre au projet, les imprévus, les ajustements, les rapports figés et la clôture. Une affectation déjà payée devient disponible dans le projet sans second débit. Une restitution explicite devient une entrée réellement reçue dans F4.

## Les quatre volets réalisés

| Volet | Résultat |
| --- | --- |
| Fenêtres | Une ligne mobile avant les valeurs, suppression des titres redondants, place de liste préservée, menu au bas visible. |
| Mini-F4 | Module intégré à la publication principale ; distinction des projets liés et indépendants et basculement conservés. |
| Orientation résultat | Capacité à tenir, santé à l’horizon choisi, tenue des échéances et résistance aux imprévus expliquées à partir des données réelles. |
| Ergonomie | Retouches ciblées à 480 px et moins : lisibilité, cibles tactiles, contraste, texte agrandi et défilement. |

Les cinq entrées de navigation et la charte existante sont conservées. Les nouveaux résultats financiers sont aussi disponibles sur ordinateur ; les retouches de confort mobile sont limitées aux petits écrans.

## Calculs et explications

- La formule de l’ISF personnel reste celle du moteur F4 : part des entrées conservée après dépenses, placements et épargne, bornée entre −100 et +100. En l’absence de ressources adaptées au calcul, l’interface indique que l’indice n’est pas calculable. La définition propre aux Mini-F4 est conservée.
- Le court terme va jusqu’à la prochaine entrée certaine, y compris si elle est prévue aujourd’hui. Si cette date est inconnue, un horizon explicite de 92 jours est utilisé ; aucune date de revenu n’est inventée.
- La santé utilise 1, 3 ou 6 mois, ou une fin personnalisée. Un solde négatif ou une rupture dans la période prime sur un bon ISF global. Les causes affichées proviennent des sorties du premier jour difficile.
- Le suivi rapproche les occurrences : prévu, payé, partiel, encore dû, reporté et non dû restent distincts. Un écart favorable de montants n’est pas automatiquement une économie.
- Les économies sont uniquement des montants explicitement confirmés non dus. Un impayé ou un report ne crée aucune économie.
- Les scénarios d’imprévus nécessitent une période déclarée complète d’au moins 28 jours et 4 événements. Le calendrier observé est réutilisé comme hypothèse ; le scénario prudent majore explicitement les montants de 50 %. Ces hypothèses ne créent jamais d’écritures réelles.
- Une alerte précède une décision qui change l’appréciation, avance une rupture, divise par deux une marge positive ou aggrave un manque de plus de 20 %. Les petites opérations sans effet significatif évitent une alerte supplémentaire.

## Corrections financières nécessaires

Les écritures sont désormais atomiques et idempotentes. La simulation ne persiste rien. Un paiement confirmé débite le disponible une seule fois et réduit les bonnes occurrences ; une correction garde une trace contraire.

Les entrées reçues sont rapprochées de la prévision correspondante. Un versement partiel laisse son complément attendu ; un versement déclaré terminé clôt seulement cette occurrence. Une entrée inattendue reste identifiée comme telle. Une justification de solde déjà comprise dans le disponible n’est plus projetée une seconde fois.

Les fractions d’échéancier dues le même jour sont cumulées, les paiements déjà déclarés sont respectés et les reprises d’anciennes validations ne les effacent pas. Les obligations ponctuelles anciennes explicitement datées restent visibles dans le risque. Les opérations indépendantes restent hors des finances personnelles, sauf transfert explicitement choisi.

## Vérifications

- 133 scénarios financiers réussis : 41 historiques, 35 programmes, 16 contextes et 41 nouveaux scénarios de résultats/écritures.
- 300 comparaisons avec le moteur antérieur, sans échec.
- 14 contrôles de résultats et de mobile, rejoués sur la publication principale ; 13 parcours Mini-F4 publiés réussis.
- Parcours personnel complet, justification du solde, annulation sans écriture, rechargement, périodes, paiement depuis le plan, exports et plein écran contrôlés.
- Largeurs 320 / 375 / 414 px, texte doublé, hauteur réduite et fenêtres principales contrôlés. La cible de saisie mesurée fait 48 × 48 px ; le contraste sombre/doré mesuré est d’environ 11,87:1.
- Comparaison desktop avant/après : en-tête à 1440 px avec mêmes dimensions, typographie, espacements, couleurs et bordure.
- Vérification des ressources : 7 fichiers JYO d’origine intacts, 3 sources financières inchangées et 6 intégrations financières revues ; 19 polices publiques et clé de stockage conservées.

Les contrôles utilisent des données de recette dans des contextes de navigateur isolés. Aucune donnée de recette ne peuple une installation normale et aucune donnée de l’utilisateur n’a été réinitialisée.

## Captures

Captures de recette, avec des exemples explicitement isolés des données utilisateur.

![Plan compact à 375 px](./plan-375.png)

![Paiement partiel et simulation cohérente](./calculateur-paiement-partiel.png)

![Rapport et économies confirmées](./rapport-economies.png)

## Fichiers et code des retouches

[Liste des fichiers modifiés, avec une justification par fichier](./FICHIERS-MODIFIES.md).

[Audit mobile, points à arbitrer et mini-plan de test](./AUDIT-ERGONOMIE-MOBILE.md).

[Code CSS des retouches, commenté](../../src/jyo/f4.css). Les micro-adaptations indispensables de structure sont dans PlanScreen, JyoHeader et les composants identifiés dans la liste.

## Limites et retour d’essai attendu

La validation effectuée est une validation web dans Edge/Chromium sur Windows. Un essai sur iPhone réel reste nécessaire pour Safari, l’ouverture depuis l’écran d’accueil, les zones système, la rotation et le clavier. Les applications natives iOS/Android n’ont pas été compilées dans cette passe.

Les adresses principale et de validation gardent chacune leur stockage de navigateur : la publication des fonctions ne fusionne pas automatiquement les données de deux domaines. Les projets créés sur la validation y restent conservés. Les projections restent dépendantes des informations saisies et calculées à la journée. L’ordre précis des mouvements dans une journée et les anciennes opérations absentes de l’historique ne sont pas reconstitués artificiellement. Les choix de risque sur les imprévus restent des hypothèses à ajuster après usage ; ils ne garantissent pas l’avenir.

Pour l’essai, vérifier d’abord le menu au bas de l’iPhone, le passage personnel/projet, un paiement partiel et la consultation d’un risque puis de ses échéances. Si l’application était déjà ouverte, la recharger suffit ; ne pas effacer les données du navigateur.

Le développement de cette passe s’arrête après publication pour attendre votre retour. F4 Connect n’a pas été développé.

## Traçabilité et retour arrière

Branche : evolution/resultats-mobile. Révision publiée : 709f98972dae6fe39f0d5f5682cfcfab5d9189aa. Déploiement principal : dpl_4WwDfSN7MtgdiNAqcibUUc61i8Mr.

Empreinte du programme web : afc2a4be32f18aaada331cc3e190a1e14543e01a548b45e851f01bbafc8f504e.

Les fichiers publication-principale.json, publication-validation.json et construction.json lient la source, le paquet local vérifié et les fichiers réellement servis. Le déploiement principal antérieur est consigné dans publication-principale-avant.json pour permettre une remise en ligne de cette version.

Une copie locale miniF4-before-resultats-v1 protège l’état de stockage antérieur à l’évolution. La clé active reste miniF4-storage-v2. Les originaux et les archives précédentes sont conservés.
