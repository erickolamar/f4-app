# Passe 0 — écrans à reprendre (design), dans l'ordre

Document de reprise pour la session suivante. Chaque écran : état actuel, cible, fichiers,
critères d'acceptation, méthode de vérification.

**Méthode imposée** : un écran à la fois → `pnpm typecheck` → `pnpm recette` → build →
capture (390 / 820 / 1440) → déploiement **candidat** uniquement. La stable ne bouge pas.

---

## 1. Plan — carte « Prévu » (commencé)

- **Fichiers** : `src/components/PrevuPeriode.tsx`, `src/screens/PlanScreen.tsx`
- **Fait** : ombre retirée, en-tête avec filet, total 22 px, marges 16.
- **Reste** :
  - [ ] ligne groupée : passer date et montant sur deux colonnes alignées (aujourd'hui flottants)
  - [ ] filigrane : réduire à 9 px, italique, couleur `inkMuted` (fait) — vérifier la coupure sur 2 lignes
  - [ ] badges `×N` : les placer à droite du libellé, pas après
  - [ ] état vide : « Aucune dépense prévue » + action « Ajouter une dépense »
- **OK si** : la carte tient sur une seule colonne à 390 px, sans débordement ; le total reste lisible en 22 px.

## 2. Plan — saisie en bas (`ComposerPlan`)

- **Fichier** : `src/components/ComposerPlan.tsx`
- **Reste** :
  - [ ] transformer À gérer / Déjà géré en **segment control** unique (deux moitiés égales)
  - [ ] pastille date : la placer **à droite** du champ, pas au-dessus
  - [ ] confirmation : la faire disparaître après 3 s (aujourd'hui elle reste)
  - [ ] bordure du champ : 1 px `hairline` (aujourd'hui 1 px visible mais épaisse à l'écran)
- **OK si** : la barre fait ≤ 92 px de haut, la cible tactile du ↵ fait ≥ 44 px.

## 3. Plan — fenêtre d'une ligne

- **Fichier** : `src/components/PrevuPeriode.tsx` (modale `groupeActif`)
- **Reste** :
  - [ ] montant en 28 px, date de la prochaine échéance en dessous
  - [ ] `Payer maintenant` pleine largeur ; `Ajuster` en secondaire ; `Décaler` / `Rendre récurrente` / `Retirer` en liens fins groupés en bas
  - [ ] cases à cocher des échéances : 20 px, alignées à gauche, libellé à droite
- **OK si** : au plus 2 boutons visibles + 3 liens, aucune information répétée.

## 4. Focus — carte solde

- **Fichier** : `src/components/HomeScreen.tsx`
- **Reste** :
  - [ ] remplacer les **barres décoratives** (`SparkBars`) par une vraie mini-série calculée
    (utiliser `courbeSolde` déjà calculée pour la fiche)
  - [ ] hiérarchie : `SOLDE DISPONIBLE` (9 px) → montant (34 px) → verdict → 3 lignes
  - [ ] supprimer le liseré vert décoratif en haut à droite
- **OK si** : aucun élément graphique ne représente une donnée inventée.

## 5. Focus — cartes secondaires

- **Reste** :
  - [ ] ISF et Projection : même hauteur, valeurs 20 px, libellés 10 px
  - [ ] bouton « Ajuster le solde » : passer en lien discret sous les cartes
  - [ ] « Refaire le diagnostic » : le déplacer dans l'accueil général (ce n'est pas une action quotidienne)
- **OK si** : au maximum 2 actions principales visibles.

## 6. Suivi (`PrevoirScreen`)

- **Fichier** : `src/screens/PrevoirScreen.tsx`
- **Reste** :
  - [ ] courbe : épaisseur 2 px, grille horizontale légère, légende 9 px
  - [ ] remplacer les deux cartes `SOLDE ACTUEL` / `IMPRÉVUS` par une seule rangée de 3 valeurs
  - [ ] section « Décisions récentes » : limiter à 5 lignes + « voir tout »
- **OK si** : la courbe occupe ≥ 40 % de la hauteur visible.

## 7. Rapports (`PilotageScreen`)

- **Fichier** : `src/screens/PilotageScreen.tsx`
- **Reste** :
  - [ ] onglets internes : passer en filtres compacts (comme Plan), pas en barre d'onglets
  - [ ] chaque ligne de journal : icône 18 px + libellé + date + type, hauteur 44 px
  - [ ] retirer les derniers emoji
- **OK si** : cohérence visuelle complète avec Plan (mêmes rayons, mêmes espacements).

## 8. Accueil général

- **Fichier** : `src/screens/AccueilGeneralScreen.tsx`
- **Reste** :
  - [ ] « Mes programmes » : état désactivé plus explicite (badge « passe 1 »)
  - [ ] ordre : Mon parcours, Mes besoins, Mes engagements, Épargne, Paramètres, Programmes
  - [ ] chaque entrée : valeur à droite, chevron, hauteur 56 px
- **OK si** : 6 entrées visibles sans défilement à 390 px.

## 9. Réglages

- **Fichier** : `src/screens/ReglagesScreen.tsx`
- **Reste** :
  - [ ] regrouper en sections titrées : Profil · Financement · Charges & revenus · Règles · Données
  - [ ] les trois politiques d'impayés : radios 20 px, texte secondaire 10 px
- **OK si** : aucune section ne dépasse 3 éléments sans séparateur.

## 10. Modales et fiches

- **Fichiers** : `FicheInfo.tsx`, `RapprochementSolde.tsx`, `StudioAjustement.tsx`, `ImpayesSheet.tsx`, `RapportPeriode.tsx`
- **Reste** :
  - [ ] en-tête uniforme : titre 15 px, ✕ 30 px, poignée 40×4
  - [ ] une seule action principale par feuille
  - [ ] ordinateur : largeur 560 px, rayon 20
- **OK si** : les 5 feuilles ont la même ossature visuelle.

---

## Points fonctionnels restants (hors design)

1. **Redistribution Suivi / Rapports** : le réalisé et les imprévus sont encore dans Rapports.
2. **Fiches manquantes** : engagements, besoins.
3. **Décaler à une date libre** (aujourd'hui 3 raccourcis seulement).
4. **Rendre récurrente avec une autre fréquence** (mensuel seulement).
5. **Modifier le libellé** d'une ligne.
6. **Écran de traitement des écarts non justifiés.**
7. **Recette P0-01 → P0-30** : à rédiger.
8. **Rapport de passe** + promotion éventuelle du candidat vers la stable.

## Repères techniques

- Jetons : `src/constants/theme.ts` (`Spacing` 4 pt, `Radius` 12/16/20, `Weight`, `Shadow` discret)
- Icônes : `src/components/Icone.tsx` uniquement (jamais d'emoji)
- Responsive : `src/hooks/useBreakpoint.ts` (`tel` < 600, `tablette` < 1024, `ordi` ≥ 1024)
- Vérification : `pnpm typecheck`, `pnpm recette` (41 scénarios), puis build + `node scripts/patch-web-html.cjs`
- Déploiement : `node scripts/deploy-vercel.cjs mini-f4` (candidat) — **jamais** `mini-f4-stable`
