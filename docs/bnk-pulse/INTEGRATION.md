# BNK Pulse — saisie « + » et paiements du Plan

Intégration du 21 décembre 2026, branche `integration/bnk-pulse-saisie-plan-20261221`. Publié et vérifié sur [F4](https://f4-jyo-premium.vercel.app/). La preuve de publication est dans `publication.json`.

## Utilisation

Pulse accompagne la saisie et reprend le poste déjà connu depuis le Plan. Les choix effectués dans son aperçu restent dans le brouillon ; Entrée/Terminer ou l'action d'enregistrement déclenche les contrôles financiers habituels. Une exception ne devient une économie qu'après une décision explicite et l'enregistrement.

La capsule se place au-dessus du clavier, ou des actions du bas lorsqu'il est fermé. Son en-tête peut être balayé horizontalement ; la pastille permet de la rappeler. La croix est une alternative accessible au geste. Masquer Pulse n'autorise aucune opération et la capsule ne réapparaît pas à chaque frappe.

Au toucher de l'en-tête, les explications deviennent accessibles, trois éléments à la fois. Une conséquence importante conserve une action explicite « Enregistrer avec cet impact ». Le bouton d'enregistrement de l'écran est alors masqué pour éviter deux validations concurrentes.

## Aide facultative

- Depuis les détails de Pulse : **Utiliser les validations habituelles**. Le brouillon et les décisions explicites déjà prises sont conservés.
- Dans **Réglages de saisie → Intelligence et associations → Activer BNK Pulse · aide facultative** : activer ou désactiver l'aide. Ce choix persiste après rechargement.
- Pulse désactivé : les fenêtres existantes restent le parcours de validation.

## Comportements financiers

- 300 payés sur 500 : **partiel** conserve 200 dus ; **exception définitive** confirme 200 d'économie. Aucun choix n'est fait automatiquement à la place de l'utilisateur.
- 1 700 sur une dépense quotidienne de 500 : **avance** affecte 500 + 500 + 500 + 200 dans l'ordre des échéances ; **dépassement réel** conserve le traitement existant.
- Une source unique reconnue n'est pas redemandée. Plusieurs postes homonymes nécessitent un seul choix de rattachement. Les rapprochements approximatifs restent explicites.
- Une entrée attendue unique est reconnue sans seconde question de rattachement. La certitude d'une entrée à prévoir peut être précisée dans Pulse.
- Un budget affiche le solde de son enveloppe ; il ne déclenche pas les choix partiel/exception d'une échéance ordinaire et ne confirme pas une économie avant la clôture appropriée.
- Une dépense conforme au plan ne provoque pas une nouvelle alerte pour un risque déjà présent et inchangé. L'aperçu et la confirmation comparent les résultats avant/après.
- Changer le montant, la date, le compte ou les échéances concernées invalide les choix devenus inadaptés. Modifier la saisie annule une ancienne demande de confirmation sans enregistrer son ancien contenu.
- Les commandes et identifiants existants restent responsables de l'écriture atomique, du journal et de la synchronisation Plan/solde/projection/indicateurs.

## Périmètre technique

Le moteur financier et les couleurs F4 existants sont réutilisés. Aucun service BNK externe, nouvelle dépendance ou nouvelle source de données n'est introduit. L'interprétation repose sur le parseur de saisie F4 et les échéances réelles.

Les points d'intégration sont `SaisieOperation`, `PrevuPeriode`, `BilanEcheances`, `ComposerPlan`, `usePaiementIntelligent` et `useValidationFinanciere`. `pulsePaiement` partage la résolution des échéances entre aperçu et validation. `useApercuPulse` calcule une simulation différée en mémoire, sans écriture financière.

Le portail et les boutons web dédiés assurent les interactions dans les dialogues existants et maintiennent le clavier pendant les choix. Cette première surface flottante concerne le **site/PWA**. Les applications natives Expo conservent les validations habituelles. Les autres espaces de l'application ne reçoivent pas d'assistant global dans cette passe.

## Vérifications

Les recettes utilisent exclusivement des profils de navigateur isolés et des données fictives. Le rapport détaillé est dans `recette-navigateur.json`, les non-régressions financières dans `regressions-financieres.json`.

Commandes reproductibles :

```sh
npm run typecheck
npm run recette:pulse
npm run build:web
npm run recette:pulse:web
```

La recette navigateur démarre et arrête son propre serveur local si aucune adresse n'est passée. Les captures `01-*` à `04-*` et `mobile-*` montrent la saisie, l'avertissement, la fiche Plan conservée et les formats mobiles. Le clavier est simulé par le viewport dans les vérifications automatisées ; un essai sur iPhone physique reste à effectuer.
