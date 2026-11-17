# Corrections appliquées pour rendre le projet exécutable

Objectif : obtenir un build web lançable et testable dans un navigateur, sans toucher à la logique métier (traitée dans `AUDIT-ET-PLAN.md`).

## 1. Erreurs de compilation

| Fichier | Correction |
|---|---|
| `src/components/suiviEngine.ts:16` | `'./useAppStore'` → `'../store/useAppStore'` (import cassé, `TS2307`). |
| `src/constants/theme.ts` | Ajout de `gray50: '#FAFAFA'` (6 usages dans `ConsultationScreen` sans définition, `TS2339`). |
| `src/components/SaisieRapideScreen.tsx:10` | `'./NumericKeyPad'` → `'./NumericKeypad'` (casse invalide : cassait les builds Linux/EAS). |
| `src/shared/UI.tsx` | Ajout de ce que les écrans utilisaient déjà sans qu'il existe : variante `outline` du `Button`, prop `style` du `Divider`, prop `fullScreen` du `BottomSheet`. |
| `src/components/AjustementScreen.tsx:108,139` | Le type des lignes de fiche accepte `'engagement'` (les engagements apparaissaient dans les détails mais pas dans le type). |

`npx tsc --noEmit` passe désormais sans erreur.

## 2. Corrections visibles à l'écran

| Fichier | Correction |
|---|---|
| `src/constants/theme.ts` | `Spacing` valait **2** pour tous les niveaux (paddings de 2 px partout) → échelle 4 / 8 / 12 / 16 / 24 / 32. |
| `src/constants/theme.ts` | `gray300` restauré (il avait disparu lors de l'ajout de `gray50`). |
| `src/components/OnboardingScreen.tsx:402` | `marginBottom: 28` sur le texte du bouton « Suivant » : le bouton était décalé/hors champ. |
| `src/components/OnboardingScreen.tsx:174` | Faute « Période é déssiner » → « Période à dessiner ». |

## 3. Support web (nouveau)

| Fichier | Rôle |
|---|---|
| `metro.config.js` | Sur le web uniquement, remplace `@react-native-community/datetimepicker` (aucune implémentation web) par un substitut. |
| `src/shims/datetimepicker.web.tsx` | Sélecteur de date basé sur `<input type="date">`, pour que l'onboarding reste utilisable dans le navigateur. |
| `scripts/patch-web-html.cjs` | Après `expo export`, force le chargement du bundle en module ES (`import.meta.env` embarqué par `zustand/middleware` provoquait une page blanche) et applique un reset CSS (`body` et `#root`) pour éviter le débordement horizontal. |
| `scripts/serve-web.cjs` | Serveur statique sans dépendance pour `dist/` (repli SPA), sur `http://127.0.0.1:8080`. |

## 4. Dépendances ajoutées

`react-dom@19.1.0`, `react-native-web@~0.21.4`, `@expo/metro-runtime@~6.1.2` — versions alignées sur Expo SDK 54 (`expo/bundledNativeModules.json`).

## 5. Scripts npm

```bash
npm run typecheck   # tsc --noEmit
npm run build:web   # export web + correction de l'index.html
npm run serve:web   # http://127.0.0.1:8080
npm start           # serveur Expo (Expo Go / appareil réel)
```

## 6. Limites connues du build web

- Le rendu navigateur est **pleine largeur** (l'app est pensée pour un téléphone) : sur un écran large les champs s'étirent. Pour juger de l'UI réelle, préférer une fenêtre étroite ou Expo Go.
- En dessous de ~500 px de large, le contenu déborde encore horizontalement (largeur minimale intrinsèque d'un conteneur RNW) : c'est un défaut de la prévisualisation web, pas du rendu natif.
- L'export PDF reste inactif (`Print` jamais défini) et l'`ISF` reste calculé par plusieurs moteurs : ces points relèvent du plan de fond, pas du Lot 0.
