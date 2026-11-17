# Sauvegarde et retour arrière — Passe 0

Ce document garantit que la version validée des **étapes 1 à 3** peut toujours être restaurée
avant la restructuration de navigation (étape 4).

## Versions stabilisées

| Nom | URL | Contenu |
|---|---|---|
| **Stable** (ne bouge plus) | https://mini-f4-stable.vercel.app | étapes 1–3 : fondations, plan, paiements explicites |
| **Candidat** (déploiements de travail) | https://mini-f4.vercel.app | reçoit les modifications en cours |

Règle : toute modification en cours se déploie **sur `mini-f4`** (alias candidat), jamais sur
`mini-f4-stable`. La version stable n'est mise à jour qu'après validation explicite.

## Code source sauvegardé

`mini-f4-snapshot-passe0-etapes1-3.zip` — copie complète du code à cet instant
(≈ 0,4 Mo, sans `node_modules`, `dist`, `.expo`, `.recette`).

État vérifié au moment de la sauvegarde :

- `tsc` : 0 erreur
- Recette : **41/41**
- Bundle déployé : `index-be2215fa0525f6086fdf4d886ebfdee8.js`

## Procédure de retour arrière

### Cas A — revenir au code stable (poste de développement)
1. Décompresser `mini-f4-snapshot-passe0-etapes1-3.zip`
2. `pnpm install`
3. `pnpm typecheck` puis `pnpm recette` (doit afficher 41/41)
4. Reprendre le développement à partir de là

### Cas B — l'URL candidat doit revenir à la version stable
```powershell
$env:VERCEL_TOKEN = "..."
# reconstruire depuis le snapshot, puis :
node node_modules/expo/bin/cli export --platform web --output-dir dist --clear
node scripts/patch-web-html.cjs
node scripts/deploy-vercel.cjs mini-f4
```

### Cas C — l'URL stable a été touchée par erreur
Déployer à nouveau le snapshot sur `mini-f4-stable` :
```powershell
node scripts/deploy-vercel.cjs mini-f4-stable
```

## Données

Les données de l'application restent **locales** (AsyncStorage du navigateur / appareil).
Aucune migration n'a eu lieu entre ces versions : revenir au code stable ne perd aucune donnée
saisie, à condition de rester sur le **même navigateur et le même domaine**.

⚠️ `mini-f4.vercel.app` et `mini-f4-stable.vercel.app` sont **deux origines différentes** :
le stockage local n'est pas partagé entre elles. Tester une saisie sur l'une ne la fait pas
apparaître sur l'autre.

## Points de contrôle avant de lancer l'étape 4

- [ ] `mini-f4-stable.vercel.app` répond en 200 et affiche la version actuelle
- [ ] Snapshot décompressé : `pnpm typecheck` + `pnpm recette` verts
- [ ] Les 5 risques de l'audit sont traités (identité, journal, ISF, paiement explicite, reste dû)
