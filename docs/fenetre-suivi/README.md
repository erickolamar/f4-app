# Fenêtre Suivi

Branche `evolution/fenetre-suivi`, partie de `integration/partage-minif4` (2fa3f23). Non publiée.

## Ce qui change
- Suivi s’ouvre sur deux onglets, Historique et Prévision, avec filtres (Tous, Aujourd’hui, Semaine, Mois, Période) et recherche.
- L’icône calendrier ouvre `CalendrierFocus`, le calendrier de l’accueil. Toucher une case filtre la liste.
- Le signe d’analyse ouvre les anciennes options de Suivi sur deux colonnes.
- « Autres filtres et catégories » et « Comprendre la prévision » mènent aux anciennes fenêtres complètes.

## Ce qui ne change pas
Aucun calcul, aucune donnée enregistrée, aucune migration. Les lignes viennent de `historiqueOperations`, `fluxExplication` et `chronologieProjection`. Le service Connect n’est pas modifié.

## Fichiers
Nouveaux : `src/components/EspaceSuivi.tsx`, `src/components/FeuilleSuivi.tsx`, `src/domain/fenetreSuivi.ts`, `scripts/recette-fenetre-suivi.cjs`.
Modifiés : `src/screens/SuiviMonPlan.tsx` ; `CalendrierFocus`, `HistoriqueOperations`, `ProjectionChronologique`, `ExplorationFinanciere` et `EspaceExplication` (paramètres facultatifs) ; `src/jyo/f4.css` ; chemins des recettes navigateur.

## Recette
`npm run recette:suivi` : 6 contrôles. L’erreur TS2550 de `src/connect/native.ts` est antérieure et n’empêche pas la recette.

## Retour arrière
Revenir sur `integration/partage-minif4`, ou `git revert` du commit. Aucune donnée à restaurer.
