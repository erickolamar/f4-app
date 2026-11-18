# Mini-F4 : le même F4, dans le contexte d’un projet

Publication vérifiée, source 30746259ad530ae02307ced03de8bf69706d6844, déploiement dpl_6tV5UWj7X8bKbPpfeQTMXc6wKqd6.

Version de validation du 18 novembre 2026. Branche `evolution/mini-f4-contexte`.

Publication de validation : https://f4-mini-validation.vercel.app/

Le F4 personnel quotidien reste sur son projet de publication distinct. Le projet original fourni en ZIP et les fichiers source de JYO Lecture ne sont pas modifiés.

## Parcours livré

Une Mini-F4 utilise les véritables composants de F4 : ConsultationScreen, ComposerRapide, formulaires ChargeForm / EngagementForm / BesoinForm / EntreeForm, ParcoursScreen, EcranISF, EcranJours, récapitulatif adapté, ajustement, rapport d’amélioration, feuille de route, HomeScreen, PlanScreen, PrevuPeriode et navigation commune NavigationF4. Les fonds, opérations, imprévus, rapports figés et corrections sont conservés dans le registre des programmes déjà livré.

Un contexte React fournit à ces écrans les données du seul projet. Les méthodes personnelles sont bloquées dans ce contexte ; les actions de saisie utilisent les commandes du programme. Le F4 personnel conserve sa fenêtre et sa position pendant le basculement. Le cadre immersif JYO, le plein écran, les fenêtres, la typographie et les styles existants sont réutilisés.

Le parcours commence par les dépenses du projet : charges, engagements et besoins. Il passe ensuite aux entrées financières et au solde réellement disponible, puis lance directement le diagnostic sur la durée du projet. Il réutilise les écrans ISF, jours difficiles et ajustement de F4, sans étape de train de vie personnel. Le Focus, le Plan, la saisie, le suivi des opérations et les rapports restent accessibles avec la navigation F4.

## Deux types de projets

- **Lié à mon F4** : départ depuis une ligne de charge, engagement ou besoin. La ligne reste identifiable dans F4, avec un accès à l’aperçu puis à la Mini-F4. L’affectation est distincte des dépenses internes.
- **Indépendant** : création depuis Mes programmes. Les dépenses et revenus restent dans le projet et n’ajoutent pas d’obligation, d’imprévu ni de consommation personnelle. Un transfert personnel éventuel est une action financière explicite.

Les widgets et filtres de Mes programmes distinguent ces deux périmètres et affichent les fonds détenus, les dépenses réalisées, la part de l’enveloppe consommée, l’ISF et les difficultés détectées. La progression de l’enveloppe et la santé du calendrier sont deux informations distinctes.

## Mission de 50 000 FCFA

Les chiffres suivants sont des données de recette, jamais des valeurs initiales injectées dans l’application publiée.

1. Une ligne Mission de 50 000 FCFA existe dans F4 et a été payée. Sa conversion reprend le paiement documenté comme fonds disponibles du projet. Aucun second débit personnel n’a lieu.
2. Sans paiement documenté, le disponible du projet reste à zéro. L’action « Régler l’affectation prévue dans F4 » débite F4 et crédite le projet dans une seule commande. Les affectations partielles sont possibles.
3. Les dépenses saisies dans la consultation du projet ne dupliquent pas les charges personnelles. Les opérations sur les fonds du projet réduisent ce solde uniquement.
4. L’enveloppe est un plafond, et peut conserver une marge non dépensée. Le diagnostic ne prétend pas couvrir une liste vide ou non datée. Une entrée future ne devient pas un solde réel.
5. La restitution retire le reliquat du projet, augmente le solde F4 et ajoute une entrée reçue identifiable « Retour · Mission ». Cette entrée n’est pas projetée une deuxième fois comme un revenu futur.

## Conservation des données et règles

La clé locale `miniF4-storage-v2`, la copie de sauvegarde avant programmes, les commandes idempotentes, les rapports figés et les corrections par contre-écriture sont conservés. Les anciens projets et leurs modes de paiement restent lisibles. Les configurations F4 de charges variables, périodicités, échéances, besoins et engagements sont conservées dans les lignes du projet ; le planning utilise leurs montants et dates, avec déduction des opérations réelles une seule fois.

Les transferts ne deviennent pas des dépenses de consommation. Les indicateurs du Plan, du Suivi et des rapports utilisent une vue de consommation qui exclut l’affectation source ; le registre historique et ses montants restent intacts. Les paiements source déjà repris dans une Mini-F4 ne sont pas additionnés une deuxième fois aux dépenses détaillées dans le rapport personnel. Les projets indépendants sont exclus de ce rapport personnel.

## Vérifications et limites

Résultats : 92 scénarios financiers, 300 comparaisons historiques et 33 scénarios navigateur réussis, sans erreur JavaScript dans ces recettes. Le contrôle de provenance des sept fichiers JYO passe.

Les preuves de cette évolution sont dans `docs/contextes/`. Les recettes historiques et les 300 comparaisons du moteur personnel restent dans `docs/passe1/`. Les empreintes de référence financières et les sept fichiers JYO d’origine restent contrôlés ; les modifications financières intentionnelles sont documentées dans `docs/passe1/integration-financiere.json`.

Commandes utiles : `npm run typecheck`, `npm run recette`, `npm run recette:programmes`, `npm run recette:contextes`, `npm run build:web`, `npm run verify:migration`.

La recette navigateur utilise des profils temporaires isolés. Elle couvre le parcours Mission, la reprise de fonds, un besoin saisi avec le formulaire F4, le diagnostic et l’ajustement réels, le paiement, le rapport et son export, la clôture et le retour, l’aperçu depuis F4, le projet indépendant, le rechargement, le plein écran et les largeurs 320, 390, 820 et 1440 pixels. Les parcours personnels sont rejoués séparément.

La validation sur un téléphone physique, notamment Safari sur iPhone, reste à effectuer. Le partage natif et la génération d’un APK ne sont pas couverts par cette livraison web. Les données restent locales au navigateur, sans synchronisation entre appareils.
