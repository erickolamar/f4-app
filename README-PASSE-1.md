> Version antérieure conservée pour l’historique. La livraison actuelle et son parcours F4 partagé sont décrits dans [README-CONTEXTES-MINI-F4.md](README-CONTEXTES-MINI-F4.md).

# F4 Programmes / Mini-F4 — passe 1

[Ouvrir la version de validation Mini-F4](https://f4-mini-validation.vercel.app/)

Publication vérifiée, code 45b7b625bd8fcfbca13b864a5e2597c7cf1bc670, déploiement dpl_4yMJv7sc11mun7fbK3YbRdF3EfBV.

Version de validation du 18 novembre 2026. Branche : passe-1/mini-f4. Référence personnelle conservée : e5284978e7159422feb75776822121fb2bfdc153, branche design/ux-accompagne.

Le module est intégré dans le véritable cadre JYO existant. La publication de validation utilise un projet distinct ; l’adresse quotidienne f4-jyo-premium.vercel.app reste sur la version précédente. Le reçu de publication donne l’URL effectivement déployée et vérifiée.

## Parcours livré

Depuis le logo F4, ouvrir Mes programmes. Créer un programme indépendant ou utiliser Suivre comme programme depuis une charge, un besoin ou un engagement. La source est reprise par référence et n’est pas transformée en une seconde charge.

Le parcours permet de nommer le besoin, préciser l’enveloppe et les dates, détailler les postes avec leurs dates de paiement, choisir le financement, puis consulter le diagnostic. La saisie accepte le libellé et le montant dans les deux ordres ; Entrée ajoute la ligne. Date manquante ou budget non ventilé : diagnostic partiel explicite.

Focus programme : fonds détenus, réserve personnelle, verdict, minimum, ISF Mini et jours difficiles. Plan : lignes datées, répétitions, compte payeur, échéances, reste dû, paiements partiels, clôture d’une échéance et ajustements avec minimum avant/après. Les listes longues restent accessibles par pagination.

Financement : réserver, libérer, transférer, recevoir un apport externe, prévoir un financement certain/incertain, confirmer sa réalisation, retirer une prévision ou restituer des fonds. Une réserve ne débite pas le solde réel ; un transfert n’est pas une consommation.

Opérations : dépense ou entrée réelle, compte personnel ou programme, rattachement à une échéance et conservation de l’origine imprévue. Une entrée reçue dans F4 pour le programme y est réservée ; elle n’est pas aussi créditée au compte programme. Corrections par contre-écriture, sans réécriture des rapports figés.

Rapports : programme entier, jour, semaine, mois ou période libre. Ils conservent leurs sources et leurs chiffres. La période des opérations est distinguée de l’horizon de projection. Impression / enregistrement PDF via la fenêtre d’impression du navigateur, export JSON, détails des opérations et risques. Sur plateforme native : partage textuel prévu par le code ; non testé physiquement.

Clôture : restitution, réaffectation à un autre programme ou conservation explicite des fonds. Confirmation obligatoire des dépenses non réalisées ; financements encore prévus à traiter avant clôture. Historique et bilan conservés ; réouverture explicite et tracée pour correction.

## Règles financières

- Une seule commande met à jour le solde personnel éventuel, la réserve, le mouvement du programme, le suivi et le journal. Identifiant de commande empêchant son application en double.
- Fonds Mini calculés à partir des mouvements confirmés et opérations réelles. Les prévisions ne les augmentent pas.
- Un achat sur fonds transférés ne redébite pas le principal. Un achat direct débite une fois le principal et réduit sa réserve.
- Une occurrence source récurrente est reliée par date ; les autres occurrences restent dans F4.
- La projection personnelle et les rapports distinguent financement et consommation. L’ISF personnel garde sa formule.
- ISF Mini : 100 × (ressources sur horizon − dépenses restantes datées) / ressources ; non calculable sans ressources. Les réserves et leur transfert ne sont pas comptés deux fois.
- La couverture exige calendrier complet, aucun déficit quotidien et compte payeur financé. Un financement personnel prévu est aussi contrôlé contre la projection du F4 personnel. Les ressources incertaines sont exclues.
- Horizon effectif affiché ; au-delà de 730 jours, la projection est déclarée partielle.

## Préservation des données

Clé existante miniF4-storage-v2 conservée. Namespace programmes avec version de schéma propre, sans effacer les anciennes collections. Copie locale avant première écriture de la passe dans miniF4-before-programmes-v1. Export complet proposé depuis la bibliothèque.

Cette copie locale n’est pas une synchronisation cloud ni une restauration automatique des mouvements postérieurs. Avant une promotion sur l’adresse quotidienne, conserver l’export récent et prévoir un retour arrière qui tient compte des nouvelles opérations.

Six fichiers financiers existants ont reçu des extensions nécessaires, décrites et contrôlées par empreinte dans docs/passe1/integration-financiere.json. L’ancien manifeste d’intégrité reste intact. Trois sources financières et les sept fichiers JYO vendoriés restent identiques. Les 300 comparaisons avec la référence vérifient les calculs sans programmes.

## Démonstration reproductible

À exécuter uniquement avec des données fictives dans la version de validation isolée. Aucun de ces montants n’est injecté comme état initial de l’application.

1. Initialiser un disponible de recette de 1 000 000 FCFA via le rapprochement justifié existant, ou préparer seulement le programme sans mouvement.
2. Déclarer le besoin Anniversaire 300 000 avec sa date ; ouvrir Suivre comme programme.
3. Ajouter Salle 100 000 aujourd’hui, Traiteur 150 000 à la date choisie et Décoration 50 000 à cette même date.
4. Réserver 300 000 : le disponible réel reste 1 000 000 ; les fonds détenus du Mini restent 0.
5. Payer Salle depuis F4 : disponible 900 000, réserve 200 000.
6. Transférer 200 000 : disponible 700 000, réserve 0, fonds Mini 200 000.
7. Régler Traiteur depuis les fonds Mini : disponible toujours 700 000, fonds Mini 50 000.
8. Enregistrer un rapport, puis un imprévu Urgence 10 000 depuis le Mini : le rapport précédent reste inchangé ; la couverture future se dégrade.
9. Clôturer en confirmant les 50 000 de décoration non réalisés et restituer les 40 000 détenus : disponible 740 000, fonds Mini 0. Le bilan conserve prévu, réalisé, imprévu et non-réalisé.
10. Recharger et consulter le programme terminé et ses rapports.

## Vérifications

- TypeScript sans erreur ; export Expo web assemblé avec les feuilles JYO, les modules ES et les polices publiques.
- 41 scénarios financiers historiques conservés.
- 35 tests Mini-F4, dont T01–T14 et réserves multiples, financements mixtes, compte payeur, annulation, clôture contrôlée, source récurrente et financement personnel impossible.
- 300 comparaisons de calculs avec la référence, sur 60 cas sans programmes.
- Recettes navigateur : parcours Mini complet, risque et refus de transfert sans mutation, rapports périodiques, impression, export, clavier simulé, retour, plein écran, persistance et dimensions 320/390/820/1440.
- Parcours guidé personnel exercé jusqu’à la feuille de route avec ajustement appliqué ; Plan, Focus et rapprochement personnels recontrôlés.

Les preuves et captures sont dans docs/passe1 et docs/preuves. Une tentative du parcours personnel a rencontré le délai de 6 secondes du chargeur de police Expo ; la reprise isolée complète a réussi sans erreur et sans changement du code de polices.

## Limites et périmètre

Version web de validation. Aucun APK publié, aucun test physique iPhone/Safari ou Android natif. Les tests simulés ne garantissent pas tous les comportements clavier et système sur appareil réel. Le stockage reste local au navigateur et à l’origine ; les données de l’ancienne adresse ne sont pas transférées automatiquement.

F4 Connect, comptes partagés et fonds familiaux ne sont pas implémentés dans cette passe. Les limites des fonctions historiques figurant dans l’audit initial ne sont pas présentées comme réparées par ce module.

## Reproduire

- pnpm typecheck
- pnpm recette
- pnpm recette:programmes
- pnpm build:web
- pnpm verify:migration
- pnpm serve:premium
