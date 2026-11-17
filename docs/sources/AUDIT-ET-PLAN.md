# Mini-f4 — Audit et plan de reprise

Date : 12 novembre 2026 · Périmètre : `minif4-master/` (archive `minif4.zip`)

---

## 1. Méthode et limites

- 17 fichiers TypeScript/TSX, ~10 700 lignes, 5 écrans, 2 moteurs de calcul, un store Zustand persisté.
- Trois revues détaillées en parallèle (Reporting / Projection / Suivi-Ajustement), plus des vérifications automatisées écrites pour l'occasion :
  - `tools/check-imports.cjs` — résolution des imports relatifs ;
  - `tools/check-tokens.cjs` — tokens `Colors.*` / `Typography.*` réellement définis ;
  - `tools/check-deps.cjs` — paquets importés vs `package.json`.
- **Limite importante : je n'ai pas pu compiler ni lancer l'app.** L'installation des dépendances est impossible depuis cet environnement (le registre npm répond en TCP mais la connexion TLS est fermée). Les erreurs ci-dessous viennent donc d'une analyse statique et de scripts, pas d'un `tsc` exécuté. À reconfirmer avec un `npx tsc --noEmit` local.

---

## 2. Verdict

L'application est **fonctionnellement riche** (onboarding, reporting, projection, suivi quotidien, ajustement) mais :

1. elle **ne compile pas** telle quelle (3 causes, dont une seulement sur Windows) ;
2. elle affiche **le même indicateur calculé de trois façons différentes** — c'est le vrai sujet ;
3. plusieurs fonctionnalités annoncées dans l'UI **ne sont pas branchées** (période d'onboarding, journal, export PDF, non-rétroactivité).

Autrement dit : le chantier n'est pas cosmétique. Tant que le calcul n'est pas unifié, tout ajout d'écran produira de nouveaux écarts.

---

## 3. Bloquants — à corriger avant toute autre chose

| # | Problème | Emplacement | Effet |
|---|----------|-------------|-------|
| 1 | Import d'un fichier inexistant | `src/components/suiviEngine.ts:16` → `'./useAppStore'` | `TS2307`, build cassé. Vérifié par script : seul import non résolu du projet. |
| 2 | `Colors.gray50` utilisé 6 fois, jamais défini | `src/components/ConsultationScreen.tsx:2062, 2077, 2096, 2103, 2110, 2252` | `TS2339` × 6 en `strict`. Vérifié par script sur les 23 tokens du thème. |
| 3 | Casse de fichier incohérente | `src/components/SaisieRapideScreen.tsx:10` → `'./NumericKeyPad'` (réel : `NumericKeypad.tsx`) | Passe sur Windows (FS insensible à la casse), **échoue sur EAS / Linux / CI**. |

Corollaire : ajouter `tsc --noEmit` en garde-fou (script `typecheck` + CI), sans quoi ces trois erreurs reviendront.

---

## 4. Le problème central : trois moteurs, trois vérités

| Moteur | Fichier | Prend en compte | Ignore |
|---|---|---|---|
| `genererProjection`, `montantChargePeriode` | `src/utils/finance.ts:25-136` | périodicité simple (jour, semaine, mensuel, ponctuel) | tranches, exceptions, exclusions, `dateEffet`, échéances échelonnées |
| `getMontantChargePourDate`, `calculerTotalMensuelCharge` | `src/store/useAppStore.ts:582-661` | tranches, exceptions, exclusions | `dateEffet`, échéances |
| `isApplicableToday` | `src/components/suiviEngine.ts:65-77` | périodicité simple | tout le reste (3e copie de la même logique) |
| Somme brute `charges.reduce(montant)` | `HomeScreen.tsx:136-140`, `ConsultationScreen.tsx:1454-1457` | rien | périodicité, tranches, échéances |

Conséquences chiffrées :

- Une charge « Lun-Ven, 1 000 FCFA/jour » est affichée **1 000 FCFA** sur l'accueil et dans un des totaux du Reporting, et **~22 000 FCFA** dans l'autre total du même écran.
- Une charge mensuelle au **31** est comptée deux fois sur certains intervalles (`finance.ts:37-41` part d'une date qui déborde sur le mois suivant).
- Un paiement échelonné en 3 × 40 000 est projeté à **120 000 au premier jour** (échéances ignorées) ou **0** s'il tombe hors fenêtre.
- `dateEffet` est écrit par `updateCharge` mais lu par **aucun** moteur : modifier un montant réécrit silencieusement l'historique, alors que le formulaire promet le contraire (`ConsultationScreen.tsx:740`).
- **ISF** : trois définitions (`finance.ts:183`, `suiviEngine.ts:83`, `HomeScreen.tsx:143`) et trois barèmes (20/40/60, 20, 5). Le même jour, deux écrans peuvent afficher « BON » et « FAIBLE ».
- `finance.ts:184` renvoie **−100 %** sans entrée, `HomeScreen.tsx:143` renvoie **0 %** : deux valeurs pour le même cas.

C'est ce point qui doit être traité en priorité : un module de domaine unique, pur, testé, consommé par tous les écrans.

---

## 5. Fonctionnalités annoncées mais non branchées

| Fonctionnalité | Constat | Emplacement |
|---|---|---|
| Période d'onboarding (dates + nombre de mois + type Fixe/Mobile) | Collectée puis jetée : `saveOnboardingData` n'est **jamais appelé** ; seul `setSoldeActuel` est utilisé | `OnboardingScreen.tsx:296-312`, store `:316` |
| Non-rétroactivité (`dateEffet`) | Libellé « non-rétroactif » affiché, moteur absent | `ConsultationScreen.tsx:740`, `useAppStore.ts:49` |
| Ajustement de solde + journal | `ajusterSolde` jamais appelé : l'accueil écrit une **fausse validation** à la place | `HomeScreen.tsx:159-170` |
| Journal des modifications | `addJournalEntry` n'est appelé nulle part ; seules quelques actions du store l'alimentent | `useAppStore.ts:530` |
| Export PDF | `Print` et `Sharing` restent `null` en permanence ; `expo-print` n'est pas une dépendance ; `expo-sharing` est déclaré mais jamais importé | `AnalyseScreen.tsx:23-24, 1289` |
| Suivi quotidien | Écran monté **deux fois** (phase `suivi` + overlay plein écran) → deux minuteurs, deux jeux de modales | `App.tsx:240-242` et `276-280` |

Code mort (supprimable ou à réintégrer sciemment) :

- `src/components/Projection.tsx` — 1 132 lignes, **jamais importé** (sa logique est recopiée dans `AnalyseScreen.tsx:29-598`) ;
- `src/components/SuiviTypes.ts` — jamais importé (types dupliqués dans `suiviEngine.ts`) ;
- `src/components/SaisieRapideScreen.tsx` + `NumericKeypad.tsx` — orphelins, maquette non intégrée ;
- phase `results` de `AnalyseScreen.tsx:1436-1608` jamais atteinte ;
- `theme.ts:41-48` : `Spacing` intégralement à **2** — tout le design system est neutralisé (paddings de 2 px), et c'est contourné par des valeurs en dur un peu partout.

---

## 6. Dette structurelle

- **Écrans monolithes** : `AnalyseScreen.tsx` 2 292 lignes, `ConsultationScreen.tsx` 2 263 lignes, 9 composants et 9 `StyleSheet` par fichier. Les formulaires (`ChargeForm`, `InvestissementForm`, éditeurs d'échéances/tranches) devraient être des fichiers séparés.
- **Aucun test**, aucun lint, aucun CI, **pas d'historique Git** (l'archive n'en contient pas). À faire dès le premier commit.
- 38 `any` (dont 16 dans `AnalyseScreen`), des `parseFloat` sans garde (`NaN` propagé dans les totaux), et une saisie de montants qui casse sur la virgule française ou les espaces (`« 20 000 »`, `« 12,5 »`).
- Dates : mélange de dates locales et de `new Date('yyyy-MM-dd')` interprété en UTC → les exclusions de période glissent d'un jour en UTC+1.
- `useAppStore()` consommé en entier dans des écrans de 2 000 lignes : chaque frappe re-rend tout l'écran.
- Aucun `accessibilityLabel` / `testID` : ni accessible, ni testable en E2E.
- `eas.json` : build Android en `apk` en production (le Play Store exige un `.aab`) ; pas d'identifiant de bundle iOS.

---

## 7. Plan de reprise proposé

### Lot 0 — Débloquer et sécuriser (≈ 0,5 jour)
1. `npm install` puis `npx tsc --noEmit` pour obtenir la liste réelle des erreurs.
2. Corriger les 3 bloquants du §3.
3. Trancher le sort du code mort (`Projection.tsx`, `SuiviTypes.ts`, `SaisieRapideScreen`, phase `results`) : suppression ou réintégration assumée.
4. `git init` + premier commit + `.gitignore` déjà présent ; ajouter scripts `typecheck` et `lint`.

**Critère de sortie** : `tsc --noEmit` vert, `expo start` démarre, l'onboarding mène à l'accueil.

### Lot 1 — Un seul moteur de calcul (≈ 2-3 jours) — le cœur
1. Créer `src/domain/budget.ts` : fonctions pures, dates injectées, aucune dépendance React.
   - `montantDu(charge, date)` : exclusion > exception > tranches > montant simple, **et** `dateEffet` ;
   - `prevuEntre(debut, fin)` : charges + entrées + engagements (échéances incluses) + besoins ;
   - `projeter(debut, fin, soldeInitial)` : une seule journée par ligne, totaux **dérivés** de la projection ;
   - `isf(prevu, reel, cutoff)` : une seule définition, bornée à [−100, 100].
2. Supprimer `finance.ts`, `suiviEngine.isApplicableToday` et les sommes brutes des écrans : tout passe par ce module.
3. Tests unitaires (Jest) sur les cas qui font mal aujourd'hui : 31 janvier, février bissextile, charge démarrant en cours de période, échelonné à cheval sur deux mois, exclusion traversant le nouvel an, TZ UTC / Europe-Paris, revenus nuls, période d'un seul jour.
4. Invariants vérifiés par test : `Σ entrées = totalEntrees − soldeInitial`, `dernier.solde = soldeInitial + ΣE − ΣS`, `Σ jours = total du mois`.

**Critère de sortie** : deux écrans différents ne peuvent plus afficher deux totaux différents, et c'est prouvé par des tests.

### Lot 2 — Reconnecter l'UI à la vérité (≈ 2 jours)
1. Figer `debut`/`fin` depuis la sélection de l'utilisateur et les propager partout (aujourd'hui l'écran Projection affiche trois périodes différentes).
2. Appeler `saveOnboardingData` pour de vrai (dates, nombre de mois, type de période) et supprimer les valeurs par défaut implicites.
3. Actions de store atomiques : `validerDepense()` (validation + solde + journal + imprévu en un seul `set`) et `ajusterSolde()` utilisé par l'accueil à la place de la fausse validation.
4. Supprimer le double montage de `SuiviScreen` et l'orphelin `SaisieRapideScreen` (ou l'intégrer proprement).

### Lot 3 — Structure et design system (≈ 2 jours)
1. Découper les écrans : `ChargeForm`, `InvestissementForm`, `EcheancesEditor`, `TranchesEditor`, `ItemRow`, `KPICard`.
2. Restaurer une échelle d'espacements réelle (4/8/12/16/24) et supprimer les valeurs en dur ; ajouter `gray50` ou retirer ses usages.
3. Sélecteurs Zustand ciblés + `useMemo` sur les agrégats.
4. Export : soit l'implémenter avec `expo-print` (et écrire le fichier avec `expo-file-system`), soit le retirer de l'UI — pas d'entre-deux.

### Lot 4 — Qualité produit (en continu)
- Saisie de montants : `TextInput` avec formatage FCFA, virgule et espaces normalisés, `NaN` impossible.
- Accessibilité : `accessibilityLabel`, `accessibilityRole`, tailles tactiles ≥ 44 pt.
- États vides cohérents, messages d'erreur explicites, typo « Période é déssiner » (`OnboardingScreen.tsx:174`).
- `eas.json` : `app-bundle` pour la production Android, `bundleIdentifier` iOS, profil de test.
- Un test E2E de fumée (onboarding → 1 charge → projection → 1 validation).

---

## 8. Décisions à prendre avant de coder

1. **Export PDF** : on l'implémente (`expo-print`) ou on le retire de l'interface ?
2. **`Projection.tsx`** : suppression confirmée (sa logique vit déjà dans `AnalyseScreen`) ?
3. **`dateEffet`** : on implémente la non-rétroactivité (plus juste, plus de travail) ou on retire la promesse du formulaire ?
4. **Diffusion** : Play Store (donc `.aab`), APK direct, TestFlight ?
5. **Le nom « ISF »** : ambigu (impôt sur la fortune). On renomme en « Indice de santé financière » partout ?
6. **Données** : AsyncStorage local suffit-il, ou faut-il un compte / une sauvegarde cloud (l'app est un outil de suivi personnel, la perte du téléphone = perte de l'historique) ?
7. **Périmètre des modules** : `Ajustement` et `Consultation` se recouvrent (édition de charges dans les deux) — un seul point d'édition serait plus sain.

---

## 9. Prochaine action recommandée

Le **Lot 0** est court, sans risque fonctionnel, et rend le projet de nouveau exécutable. Je peux l'enchaîner immédiatement : correction des 3 bloquants, nettoyage du code mort, `git init` + commit initial, et rapport de la sortie `tsc` (à rejouer chez toi après `npm install`, l'installation étant bloquée ici).
