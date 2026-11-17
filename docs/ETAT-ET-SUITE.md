# État d'avancement et suite du travail

Dernière mise à jour : novembre 2026.

## 1. Ce qui est terminé

### Parcours guidé
- Bienvenue, intro « Parlons de vos finances »
- Consultation **deux phases** (sorties puis entrées) avec saisie rapide ancrée
- Synthèse (Semaine / Mois / Année) et choix d'horizon (1 / 3 / 6 mois)
- Diagnostic animé
- Résultats : train de vie (anneau, échelle), ISF (jauge, échelle), jours difficiles, récap d'actions
- Ajustement par catégorie (suggestions −10 %), rapport avant/après, feuille de route imprimable

### Cockpit
- **Focus** : solde interrogeable (fiche + courbe 60 j), capacité à tenir, prévu filtrable,
  échéances non réglées, ISF, projection
- **Finances** : deux panneaux sur ordinateur (liste + résumé/saisie), saisie rapide, formulaires
- **+** : saisie rapide avec alertes décisionnelles (imprévu qualifié, paiement partiel daté,
  « régler en 2 fois », avance imputée)
- **Prévoir** : courbe passé + futur, rapports, décisions récentes
- **Mon plan** : ajustement, journal (export CSV), imprévus, économies, historique
- **Réglages** : profil, financement (épargne/placements), politique des impayés,
  dépenses variables répétables

### Moteur
- Moteur unique `src/domain/diagnostic.ts` (projection jour par jour)
- Modules purs : `charges.ts`, `periode.ts`, `rapport.ts`, `impayes.ts`
- **38 scénarios de recette** automatisés (`pnpm recette`)

### Design
- Jetons de design centralisés, icônes vectorielles (famille unique), ombres discrètes
- Responsive : téléphone / tablette (rail) / ordinateur (barre latérale + grilles)
- Feuilles centrées sur ordinateur

## 2. Ce qui est partiel

| Point | État actuel | Ce qu'il faudrait |
|---|---|---|
| **Dégroupage du planning** | la fenêtre affiche les occurrences, sans navigation mois → semaine → jour | arborescence de regroupement |
| **Paiement sur période libre** | le surplus est calculé sur l'échéance du jour | répartition mois par mois |
| **Parcours d'ajustement depuis le planning** | ouvre le studio (avant/après + rapport) | enchaîner le parcours complet |
| **Comptes / synchronisation** | absent (données locales uniquement) | backend (Supabase recommandé) |
| **Emoji résiduels** | quelques-uns dans Analyse / Ajustement hérités | remplacement par `Icone` |
| **Objectif permanent** | visible dans le cockpit | le rendre visible aussi dans le parcours |
| **Tests d'écriture** | non automatisés (T05–T22 de la spec) | extraire les actions du store en fonctions pures |

## 3. Prochaines étapes proposées

1. **Comptes + synchronisation** (demandé par l'utilisateur pour conserver les données des testeurs)
   - Supabase : session **anonyme** par défaut (zéro friction) + liaison Google
   - Une ligne par utilisateur, politiques RLS par `auth.uid()`
   - Migration des données locales vers le compte à la première connexion
2. **Dégroupage complet** du planning (mois → semaine → jour)
3. **Parcours d'ajustement** enchaîné depuis le planning, avec rapport final
4. **Tests d'écriture** : rendre les actions du store pures et testables
5. **Nettoyage** des écrans hérités (`AnalyseScreen`, `AjustementScreen`) désormais inutilisés

## 4. Fichiers hérités à connaître

- `src/components/AnalyseScreen.tsx` (~2 300 lignes) : **plus utilisé** (remplacé par
  `PrevoirScreen`). Conservé pour référence, à supprimer après validation.
- `src/components/AjustementScreen.tsx` : utilisé par `PilotageScreen` (onglet Ajustement).
- `src/components/SaisieRapideScreen.tsx` : **plus utilisé** (remplacé par `SuiviScreen`).
- `src/utils/finance.ts` : adaptateur ; ne doit plus contenir de calcul.

## 5. Comment vérifier une modification

1. `pnpm typecheck` → 0 erreur
2. `pnpm recette` → 38/38
3. Build web + `node scripts/patch-web-html.cjs`
4. Captures aux trois largeurs (390 / 820 / 1440)
5. Déploiement puis comparaison du hash de bundle local et distant (doit être identique)
