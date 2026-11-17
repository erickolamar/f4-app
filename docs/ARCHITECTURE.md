# Architecture technique

## Flux de données

```
Écrans (React) ──► useAppStore (Zustand) ──► src/domain/* (calculs purs) ──► rendu
                        │
                        └──► AsyncStorage (persistance locale)
```

**Règle d'or** : aucun calcul métier dans un écran. Tout passe par `src/domain/`.
`src/utils/finance.ts` est un adaptateur historique qui délègue au domaine ; il ne doit
plus contenir de formule.

## Le moteur : `src/domain/diagnostic.ts`

```ts
construireDiagnostic(inputs, debut, fin): Diagnostic
```

- `inputs` : `{ charges, entrees, engagements, besoins, investissements, epargnesRegulieres, soldeInitial }`
- Sortie : `serie[]` (un point par jour), `soldeMin`, `soldeFinal`, `totalEntrees`, `totalSorties`,
  `totalPlacements`, `totalEpargne`, `isf`, `trainDeVie`, `joursDifficiles[]`, `prochainJourDifficile`
- Limite : 730 jours maximum

### Ordre de calcul d'une journée
1. entrées du jour (si `certain !== false`)
2. charges applicables (`chargeEstApplicableLeJour`) et leur montant
   (`getMontantChargePourDate` : exclusion → exception → tranches → montant, puis déduction
   des `avances` du jour)
3. engagements à échéance, besoins à date prévue
4. investissements (`cotisation` : sortie ; `epargne_programmee` : épargne) et épargnes régulières
5. solde du jour, mise à jour du minimum et détection du jour négatif

### Autres fonctions
- `evaluerCapaciteATenir(inputs)` → `{ statut, dateRisqueISO, manque, soldeMin, horizonISO }`
- `trouverDateAuPlusTot(inputs, besoin, fin, maxJours, plancherISF)` → `Date | null`
- `detecterJoursDifficiles`, `formaterDate`, `formatMontant`

## Périodicités : `src/domain/charges.ts`

- `chargeEstApplicableLeJour(charge, date)` : `Tous les jours`, `Lun-Ven`, `Sam-Dim`,
  `Mensuel` (`jourDuMois`), `Ponctuel` (`dateSpecifique`)
- `getMontantChargePourDate` : applique `periodesExclusion` puis `periodesException`
  puis `tranchesHebdo`, enfin les `avances`
- `parseJourLocal('AAAA-MM-JJ')` : **toujours** utiliser ce parseur (minuit local, pas UTC)
- `descriptionParametrage(charge)` : phrase lisible pour le filigrane du planning
- `calculerTotalMensuelCharge(charge, mois)`

## Planning : `src/domain/periode.ts`

- `bornesPeriode(vue, reference)` : `jour` | `semaine` (lundi→dimanche) | `mois`
- `depensesPrevues(charges, engagements, besoins, vue, reference)` → `{ total, items[] }`
  - tri : moment (matin/midi/soir), puis sans moment, puis date, puis montant décroissant

## Rapport : `src/domain/rapport.ts`

`construireRapport(...)` → `{ prevu, reel, ecart, tauxRespect, nbImprevus, montantImprevus, lignes[] }`

## Impayés : `src/domain/impayes.ts`

`echeancesEchues(charges, validations, ignorees, today, fenetreJours)` :
- seules les charges **Mensuel** et **Ponctuel** (date fixe) sont concernées
- une échéance est manquée si aucune validation n'existe pour cette charge **à cette date**
- les clés `chargeId|dateISO` listées dans `impayesIgnores` sont exclues

## Store : `src/store/useAppStore.ts`

Actions principales :

| Domaine | Actions |
|---|---|
| Charges | `addCharge`, `updateCharge`, `deleteCharge`, `payerParAvance` |
| Entrées | `addEntree`, `updateEntree`, `deleteEntree` |
| Engagements | `addEngagement`, `updateEngagement`, `deleteEngagement` |
| Besoins | `addBesoin`, `updateBesoin`, `deleteBesoin` |
| Épargne | `transfererVersEpargne`, `transfererVersDisponible` |
| Investissements | `addInvestissement`, `updateInvestissement`, `deleteInvestissement`, `encaisserRetourInvestissement` |
| Suivi | `addValidation`, `addImprevu`, `ajusterSolde`, `setSoldeActuel` |
| Paramètres | `setPolitiqueImpayes`, `ignorerImpaye`, `setVariablesRepetables`, `setProfile` |

`updateCharge` applique automatiquement `dateEffet` = aujourd'hui (non-rétroactivité) et écrit
une entrée de journal.

## Responsive : `src/hooks/useBreakpoint.ts`

- `< 600` → `tel` : barre du bas, une colonne
- `< 1024` → `tablette` : rail latéral 80 px
- `≥ 1024` → `ordi` : barre latérale 212 px, contenu max 1180 px, grilles deux colonnes

Le shell est dans `App.tsx` (`Sidebar` + conteneur centré). Les feuilles (`FicheInfo`,
`RapportPeriode`, `StudioAjustement`, `ImpayesSheet`) basculent en fenêtre centrée sur `ordi`.

## Design : `src/constants/theme.ts`

`Colors` (ink, canvas, card, hairline, accent, positive, caution, negative, dark…),
`Spacing` (4 pt), `Radius` (md 12, lg 16, xl 20), `Weight`, `Typography`, `Shadow` (discret).

Les icônes passent **toujours** par `src/components/Icone.tsx` (nom sémantique → Ionicons).
