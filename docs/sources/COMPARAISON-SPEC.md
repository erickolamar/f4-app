# Comparaison — Spec F4 (14 juin 2026) vs application actuelle

Source : `Flexibilité planing dépense F4 v14juin2026.pdf` (10 pages).
Légende : ✅ conforme · 🟡 partiel · ❌ absent

## 1. Flexibilité de planification

| # | Exigence | État | Où | Ce qui manque |
|---|---|---|---|---|
| 1.1 | Paiement échelonné d'une dépense ponctuelle (dates/montants libres) | 🟡 | `Charge.echeances`, `EcheancesEditor`, `Engagement.echeances` | pas de contrôle « somme des partiels = total » ; pas de verrou « modifiable avant la 1re échéance seulement » ; pas de « solde restant dû » affiché avant chaque échéance |
| 1.2.1 | Tranches par défaut (Lun-Ven 1000, Sam 500, Dim 200) | ✅ | `TranchesHebdo` + `TranchesEditor` | aucun contrôle de **chevauchement** entre tranches |
| 1.2.2 | Périodes d'exception (dates + récurrence annuelle + tranches propres, prioritaires) | ✅ | `PeriodeException`, `getMontantChargePourDate` | priorité non définie si deux exceptions se chevauchent (le moteur prend la première trouvée) |
| 1.2.3 | Périodes d'exclusion (désactiver des rubriques) | 🟡 | `PeriodeExclusion` | l'exclusion est **attachée à une charge**, pas à une **liste de rubriques** globale comme demandé |
| 1.2.4 | Non-rétroactivité (date de prise d'effet, jamais d'altération de l'historique) | 🟡 | `dateEffet` honorée par le moteur | une seule configuration courante : modifier deux fois **écrase** la version précédente ; pas de date de fin d'application |

## 2. Solde — ajustement manuel

| Exigence | État | Constat |
|---|---|---|
| Saisir le solde réel ; la différence devient « dépense non justifiée » (↓) ou « entrée à justifier » (↑), avec rapport traçable | ❌ | `ajusterSolde()` existe dans le store mais **n'est jamais appelé**. L'accueil écrit à la place une **fausse validation** (`HomeScreen.tsx:159-170`). Aucun rapport d'exécution, aucune justification rattachée à une catégorie. |

## 3. Épargne

| Exigence | État | Constat |
|---|---|---|
| Transferts solde ↔ épargne, datés, commentés | ✅ | onglet Épargne du parcours + Budget |
| Tableau de bord : solde initial, dépôts/retraits, solde courant, **taux d'épargne** | 🟡 | liste des transferts et solde présents ; pas d'historique d'évolution ; le « taux d'épargne » du Budget est `épargne / entrées` (faux — c'est un stock rapporté à un flux) |
| Audit épargne pure vs investissement | ❌ | aucune colonne ni rapport comparatif |
| **L'épargne n'entre pas dans les analyses de dépenses courantes** (§3.1) | ⚠️ | **contradiction** : sur ta réponse orale, j'ai compté l'épargne dans le flux de l'ISF. La spec dit l'inverse (hors analyses). À trancher. |

## 4. Investissements

| Exigence | État | Constat |
|---|---|---|
| Cotisation à retour fixe : sorties périodiques, retour daté, plus-value = retour − sorties, crédit au solde ou à l'épargne | 🟡 | modèle complet, `encaisserRetourInvestissement` calcule la plus-value ; le retour est désormais **projeté** si marqué « sûr » ; pas d'écran de plus-value |
| Épargne programmée sans retour : sorties affectées **à l'épargne** | ❌ | les sorties sont traitées comme placement, **sans créditer la réserve d'épargne** ; requalification ultérieure absente |

## 5. Imprévus

| Exigence | État | Constat |
|---|---|---|
| Catégorie dédiée, ajout libre (montant/date/description), tableau de bord mensuel, conversion en dépense récurrente | ❌ | le modèle `Imprevu` et les actions existent **mais aucun écran ne les utilise**. Le suivi marque `imprévu: true` dans les validations — deux systèmes non reliés. |

## 6. Économies réalisées

| Exigence | État | Constat |
|---|---|---|
| Réel vs référence (période précédente ou objectif), différence affichée, intégration aux rapports | ❌ | seul existe le « gain prévu » du rapport d'ajustement, pas l'économie constatée |

## 7. Journal et fenêtre d'impact

| Exigence | État | Constat |
|---|---|---|
| Fenêtre d'impact avant chaque validation (ancien/nouveau, différence sur la période, impact indicateurs) | 🟡 | présente pour les charges (`ImpactBanner`) ; absente pour solde, épargne, investissement |
| Journal immuable (date, type, ancienne/nouvelle valeur, période, commentaire), consultable et exportable | 🟡 | `JournalEntry` alimenté par `updateCharge`, transferts, `ajusterSolde` (jamais appelé) ; **aucune interface**, **aucun export** |

## 8. Suivi budgétaire par période

| Exigence | État | Constat |
|---|---|---|
| Choix du suivi (rapproché / hebdomadaire / mensuel) avec alerte calculée sur le solde de la période | ❌ | seul le suivi au jour le jour existe |

## 9. Ajustement par indicateur

| Exigence | État |
|---|---|
| 1. Éviter les jours difficiles · 2. Améliorer l'ISF · 3. Revoir le train de vie | ✅ parcours, étape 5 |

## 10. Historique des dépenses

| Exigence | État | Constat |
|---|---|---|
| Détail par catégorie, groupé jour/semaine/mois, avec PV/R et la différence en dessous | 🟡 | la synthèse groupe par catégorie et par unité ; **pas d'historique des dépenses réalisées** ni de PV/R par période |

## 11. Train de vie / revenus

| Exigence | État |
|---|---|
| 3e indicateur, formule charges régulières / revenus réguliers | ✅ `trainDeVie` dans le moteur + affichage |

## 12. Simulateur d'achat

| Exigence | État | Constat |
|---|---|---|
| Jour d'achat le plus tôt **sans provoquer de jour difficile ni faire tomber l'ISF sous 20 %** | 🟡 | `trouverDateAuPlusTot` garantit le solde ≥ 0, **pas le plancher ISF à 20 %** |

---

## Écarts critiques (à corriger en priorité)

1. **Ajustement de solde non branché** — le bouton existe, l'action existe, mais c'est une fausse validation qui est écrite. Aucune traçabilité.
2. **Module Imprévus mort** — modèle + actions sans écran ; et deux sources de vérité pour « imprévu ».
3. **Épargne programmée qui ne va pas à l'épargne** — contredit §4.2.
4. **Simulateur sans plancher ISF 20 %** — contredit §12.
5. **Journal invisible** — alimenté à moitié, jamais consultable ni exportable.
6. **Épargne dans l'ISF** — à trancher (spec §3.1 vs réponse orale).

## Plan proposé

**Lot A — Brancher l'existant (1 passe)**
- `ajusterSolde` réellement utilisé + écran de justification (catégorie de la différence)
- Journal : écran consultable + export CSV
- Écran Imprévus (liste, ajout, total mensuel, conversion en charge)
- Unifier « imprévu » : une validation imprévue **crée** aussi un `Imprevu`

**Lot B — Conformité spec (1-2 passes)**
- Épargne programmée → crédite la réserve
- Simulateur : ajouter la contrainte ISF ≥ 20 % (recherche du jour le plus tôt sous les deux contraintes)
- Contrôle somme des échéances = total + verrou avant 1re échéance
- Contrôle de chevauchement des tranches et des exceptions
- Exclusion par liste de rubriques (pas seulement par charge)

**Lot C — Suivi et analyse (2 passes)**
- Choix rapproché / hebdo / mensuel avec alerte par période
- Historique des dépenses réalisées groupé + PV/R
- Économies réalisées (réel vs référence)
- Audit épargne vs investissement
