> Version actuelle du 19 novembre 2026 : écarts fiables et expérience Essentiel. Branche `evolution/ecarts-fiables-ux-v3`. Voir le [compte rendu actuel](docs/ecarts/IMPLEMENTATION.md), les recettes et les preuves de construction dans `docs/ecarts`. Les rapports ci-dessous décrivent les étapes précédentes.

> Migration visuelle JYO : voir [LIRE-AVANT-OUVRIR.md](LIRE-AVANT-OUVRIR.md), [audit](docs/AUDIT-MIGRATION-JYO.md) et [vérifications](docs/VERIFICATION.md). Travail isolé dans la branche migration/f4-jyo-premium.

# Mini-f4 — application de gestion financière personnelle (FCFA)

Application mobile **Expo / React Native** (exportable en web) qui accompagne un utilisateur
dans un parcours guidé : déclarer ses finances → diagnostic → résultats → ajustement →
feuille de route, puis un cockpit quotidien (Focus, Finances, Prévoir, Mon plan).

> Document destiné à un développeur qui reprend le projet. Il décrit ce qui existe,
> comment le faire tourner, où sont les règles métier, et ce qui reste à faire.

---

## 1. Démarrer en 3 minutes

```bash
# prérequis : Node 20+, pnpm (ou npm)
pnpm install

# développement
pnpm start            # Expo : QR code pour Expo Go, ou « w » pour le web

# vérification de types
pnpm typecheck

# recette du moteur (tests automatiques)
pnpm recette
```

**Build web** (ce qui est déployé) :

```bash
node node_modules/expo/bin/cli export --platform web --output-dir dist --clear
node scripts/patch-web-html.cjs      # correctif OBLIGATOIRE (voir §7)
node scripts/serve-web.cjs           # sert dist/ sur http://localhost:8080
```

**Déploiement** : `node scripts/deploy-vercel.cjs <nom-du-projet>` avec `VERCEL_TOKEN` en variable
d'environnement. Le script envoie `dist/` via l'API Vercel (v2/files + v13/deployments).

---

## 2. Ce que fait l'application

### Parcours guidé (onboarding)
1. **Bienvenue** → intro « Parlons de vos finances »
2. **Consultation** en deux phases : sorties (charges, engagements, besoins) puis entrées
   (solde + revenus). Saisie rapide ancrée en bas (`Loyer 85000` + Entrée).
3. **Synthèse** (filtres Semaine / Mois / Année) puis choix de l'**horizon** (1, 3, 6 mois)
4. **Diagnostic** animé
5. **Résultats** : train de vie (anneau), indice de sécurité (jauge), jours difficiles, récap
6. **Ajustement** → **Rapport** → **Feuille de route** imprimable

### Cockpit (après le parcours)
| Onglet | Rôle |
|---|---|
| **Focus** | solde, « vais-je pouvoir tenir ? », prévu du jour/semaine/mois, échéances non réglées, ISF, projection |
| **Finances** | saisie des charges / engagements / besoins / entrées (le financement est dans Réglages) |
| **+** | saisie rapide d'une dépense avec alertes (imprévu, paiement partiel, avance) |
| **Prévoir** | courbe passé + futur, rapports, décisions récentes |
| **Mon plan** | ajustement, journal, imprévus, économies, historique |

**Réglages** (roue dentée sur Focus) : profil, financement (épargne / placements), politique des
échéances manquées, dépenses variables répétables.

---

## 3. Structure du code

```
App.tsx                        navigation racine (splash → parcours → cockpit), sidebar responsive
index.ts                       point d'entrée Expo

src/domain/                    ⭐ CŒUR MÉTIER — aucune dépendance React
  diagnostic.ts                  projection jour par jour, ISF, train de vie, jours difficiles,
                                 capacité à tenir, simulateur d'achat
  charges.ts                     périodicité, tranches, exceptions, exclusions, avances,
                                 description du paramétrage (filigrane)
  periode.ts                     dépenses prévues par période (jour/semaine/mois)
  rapport.ts                     prévu vs réel, taux de respect, imprévus
  impayes.ts                     échéances passées non réglées

src/store/useAppStore.ts       état global (Zustand + AsyncStorage), modèle de données, actions

src/screens/
  ParcoursScreen.tsx             parcours guidé complet (étapes, transitions, formulaires)
  PrevoirScreen.tsx             projection & rapports
  ReglagesScreen.tsx            profil, financement, politique des impayés
  PilotageScreen.tsx            journal / imprévus / économies / historique
  resultats/EcransResultat.tsx  4 écrans de résultat

src/components/
  ConsultationScreen.tsx        saisie entrées/sorties (contient aussi les formulaires exportés)
  HomeScreen.tsx                Focus
  SuiviScreen.tsx               saisie rapide + alertes décisionnelles
  PrevuPeriode.tsx              planning filtrable groupé
  FicheInfo.tsx                 fiche d'explication d'un chiffre (courbe + détails + actions)
  RapportPeriode.tsx            rapport de période
  StudioAjustement.tsx          simulation avant/après d'une réduction de charge
  RapprochementSolde.tsx        justification de solde en 2 modes
  ImpayesSheet.tsx              traitement des échéances manquées
  FinancementSection.tsx        épargne / placements (dans Réglages)
  ComposerRapide.tsx            zone de saisie rapide + pastilles
  Icone.tsx                     icônes vectorielles (famille unique, noms sémantiques)
  Charts.tsx                    Donut, Jauge, Echelle (SVG)

src/hooks/useBreakpoint.ts     tel / tablette / ordi (<600 / <1024 / ≥1024)
src/constants/theme.ts         jetons de design (couleurs, typo, espacements, ombres, rayons)
src/utils/finance.ts           adaptateur historique (délègue au moteur)

scripts/                       build web, patch HTML, serveur local, déploiement Vercel, recette
tools/                         utilitaires de développement (seed, captures, patchs ponctuels)
```

---

## 4. Modèle de données (extrait de `src/store/useAppStore.ts`)

| Type | Champs principaux |
|---|---|
| `Charge` | `libelle`, `montant`, `type: Fixe \| Variable`, `periode`, `jourDuMois`, `dateSpecifique`, `dateEffet`, `tranchesHebdo`, `periodesException`, `periodesExclusion`, `echeances`, `avances[]`, `moment?` |
| `EntreeFinanciere` | `montant`, `periode`, `jourDuMois`, `dateSpecifique`, `certain?: boolean` |
| `Engagement` | `libelle`, `montant`, `datePrevueRemb`, `echelonne` |
| `Besoin` | `libelle`, `montant`, `datePrevue?` (sans date → hors calcul) |
| `Epargne` | `solde`, `transferts[]` · `EpargneReguliere` (règle récurrente) |
| `Investissement` | `cotisation` (sortie + retour daté) ou `epargne_programmee` (alimente l'épargne) |
| `ValidationSuivi` | `date`, `libelle`, `montantPrevu`, `montantReel`, `imprévu` |
| `AjustementSolde` | `date`, `ancienSolde`, `nouveauSolde`, `justification` |

Paramètres : `politiqueImpayes` (`auto_echeance` \| `confirmation` \| `ignorer`),
`variablesRepetables`, `impayesIgnores[]`.

---

## 5. Règles métier (à ne pas casser)

- **Train de vie** = dépenses récurrentes / revenus récurrents.
- **ISF** = `(entrées − (dépenses + investissements + épargne)) / entrées`, borné à ±100.
- **Jour difficile** = jour où le solde projeté devient négatif.
- **Capacité à tenir** = horizon jusqu'à la prochaine entrée **certaine** (90 j si aucune).
- **Simulateur d'achat** : date la plus proche où le besoin reste finançable **sans solde négatif
  et avec ISF ≥ 20 %**.
- **Avance** : un surplus payé est imputé sur les prochaines échéances de la charge
  (`payerParAvance`) ; une échéance entièrement couverte disparaît de la projection.
- **Épargne programmée** → alimente l'épargne, pas les placements.
- **Besoin sans date** → hors calcul. **Revenu incertain** (`certain: false`) → exclu.
- **Non-rétroactivité** : toute modification de charge porte une `dateEffet` = aujourd'hui.
- **Dates** : toujours parser `AAAA-MM-JJ` avec `parseJourLocal` (sinon décalage UTC → 1 jour).

---

## 6. Tests

```bash
pnpm recette
```

Le domaine est compilé en CommonJS (`tsconfig.recette.json` → `.recette/`) puis exécuté par
`scripts/recette.cjs`. **38 scénarios** couvrent : périodicités, exclusions, non-rétroactivité,
revenus incertains, épargne, avances, simulateur, imprévus, filigrane.

Ajouter un test = ajouter un bloc `verifier('ID', 'description', condition, detail)`.

---

## 7. Pièges connus (déjà rencontrés)

1. **`scripts/patch-web-html.cjs` est obligatoire** après chaque export web : sans lui le bundle
   est chargé en script classique et `import.meta.env` provoque une page blanche.
2. **Règles des hooks** : ne jamais appeler un hook après un `return` conditionnel
   (a déjà provoqué une page blanche avec `useBreakpoint`).
3. **Ne pas éditer les fichiers source avec PowerShell** (`Set-Content`) : l'encodage UTF-8 a déjà
   été corrompu. Utiliser l'éditeur ou un script Node explicite.
4. **Dates** : voir `parseJourLocal` (§5).
5. Sur web, la largeur minimale des captures headless est 512 px.

---

## 8. État d'avancement et suite

Voir `docs/ETAT-ET-SUITE.md` : ce qui est terminé, ce qui est partiel, et les prochaines étapes
proposées (comptes + synchronisation, dégroupage complet, parcours d'ajustement complet).
