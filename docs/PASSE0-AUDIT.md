# Passe 0 — audit de l'existant et matrice de migration

Document d'étape 1 exigé par la spécification (« étudier d'abord le code actuel et documenter la
situation avant modification »). Aucun code n'est modifié à ce stade.

Référence : `F4_Passe_0_Architecture_Menu_UX_Focus.pdf`, 42 pages.

---

## 1. Cible de navigation

**Menu quotidien (5 accès)** : `Focus · Plan · + · Suivi · Rapports`
**Logo F4 → Accueil général** : Mon parcours · Mes besoins · Mes engagements · Mes programmes ·
Épargne & investissements · Paramètres & journal.

## 2. État actuel de la navigation

Aujourd'hui : `Focus · Finances · + · Prévoir · Mon plan` + `Réglages` (roue dentée).

| Cible | Existe aujourd'hui | Nature du travail |
|---|---|---|
| **Focus** | `HomeScreen` + `ObjectifPermanent` | conservé, à alléger (retirer les barres décoratives) |
| **Plan** | `ConsultationScreen` (Finances) + `PrevuPeriode` | **fusion** : déclarer + plan du jour dans un même écran |
| **+** | `SuiviScreen` (saisie rapide) | conservé, à étendre aux entrées et aux liens de plan |
| **Suivi** | — | **nouveau** : réalisé, imprévus, écarts, prévision (`PrevoirScreen`) |
| **Rapports** | `PrevoirScreen` (onglet Rapports) + `RapportPeriode` + `PilotageScreen` (historique) | **regroupement** |
| **Accueil général** (logo) | — | **nouveau** : parcours, besoins, engagements, programmes, financement, paramètres |
| **Réglages** | `ReglagesScreen` | devient une entrée de l'accueil général |

## 3. Matrice module → destination

| Module actuel | Destination Passe 0 | Règle |
|---|---|---|
| `HomeScreen`, `ObjectifPermanent` | Focus | conserver carte noire et objectif, limiter les répétitions |
| `PrevuPeriode`, `domain/periode.ts` | Plan + aperçu Focus | **une seule** liste source, versions compacte et complète |
| `ConsultationScreen`, `ComposerRapide` | Plan → Déclarer | saisie rapide et options avancées préservées |
| `SuiviScreen` | bouton `+` | réutiliser, étendre aux entrées et liens de plan |
| `PrevoirScreen` (projection) | Suivi → Prévision | pas de doublon de moteur |
| `PilotageScreen` (historique, économies) | Suivi + Rapports | réalisé/imprévus → Suivi ; économies/rapports → Rapports |
| `RapportPeriode` | Rapports | périodes et prévu/réel maintenus |
| `RapprochementSolde`, `FicheInfo` | modale universelle | solde, détails, justification, exploration |
| `ImpayesSheet`, `StudioAjustement` | Plan / Suivi / fiches | traitement contextuel |
| `ParcoursScreen` + `resultats` | Accueil général | parcours complet conservé |
| `FinancementSection`, `ReglagesScreen` | Accueil général | épargne, investissements, réglages accessibles |

## 4. Les 5 fragilités signalées — état réel dans notre code

| # | Risque de la spec | Constat | Correction à faire |
|---|---|---|---|
| 01 | **Paiement groupé = simple somme** | `PrevuPeriode.payerGroupe` impute le surplus en avance **automatiquement** (`payerParAvance` répartit sans choisir les échéances) | sélection **explicite** des échéances à solder |
| 02 | **Les groupes perdent leur identité** | regroupement par `libelle.toLowerCase()` → deux charges distinctes de même nom fusionnent | grouper par `chargeId`, le libellé n'est qu'un affichage |
| 03 | **Rapprochement prévu/réalisé incomplet** | une échéance partiellement réglée sort du suivi (pas de « reste » suivi) ; un besoin réalisé n'est pas marqué | suivre le reste dû ; marquer le besoin comme réalisé |
| 04 | **Journalisation non uniforme** | seuls `updateCharge` et `ajusterSolde` écrivent au journal ; `addValidation`, `addImprevu`, `addEngagement`, `deleteX` **ne tracent pas** | tracer toute mutation avec avant/après |
| 05 | **Indicateurs homonymes** | `SuiviScreen` calcule son ISF via `suiviEngine` ; les autres écrans via `domain/diagnostic` → **deux définitions** | une seule source ; différencier ISF projeté et écart prévu/réel |

## 5. Ce que la spec considère comme déjà fait (et qui l'est)

- Focus + ObjectifPermanent + PrevuPeriode : présents, fonctionnels
- Consultation, parcours guidé, diagnostic, réajustement, rapport, feuille de route : présents
- Suivi, écarts, impayés, historique, rapprochement, rapport de période : présents
- Recette : **38/38** (la spec en attend 30 nouveaux scénarios P0)

## 6. Écarts avec les maquettes Focus

| Point | Maquette | Actuel |
|---|---|---|
| Barres du graphe | supprimer les barres fixes, utiliser de vraies séries | `SparkBars` décoratif encore présent |
| « Prévu aujourd'hui » | ouvre la fiche Plan filtrée jour | ouvre une fenêtre de groupe |
| Imprévus | alerte concise avec impact | carte « échéances non réglées » |
| Accès logo | accueil général | logo absent de l'en-tête |

## 7. Ordre d'exécution proposé (5 étapes de la spec)

1. **Étape 1-2 (ce document)** : audit + matrice — *fait*
2. **Étape 2 bis** : sécuriser les identifiants (risque 02), le journal (04), l'ISF unique (05)
3. **Étape 3** : fiches interrogeables + plan modifiable + paiement groupé explicite (01) + reste dû (03)
4. **Étape 4** : navigation `Focus · Plan · + · Suivi · Rapports` + accueil général par le logo
5. **Étape 5** : recette (P0-01 → P0-30), publication, rapport — **puis arrêt** avant la passe 1

## 8. Risques de régression à surveiller

- `ConsultationScreen` (2 400 lignes) doit migrer vers « Plan → Déclarer » sans perdre les
  formulaires avancés (tranches, exceptions, exclusions, échéances).
- Le parcours guidé ouvre lui-même `ConsultationScreen` : il ne doit pas être cassé par la fusion.
- Les données locales (AsyncStorage) ne doivent pas changer de forme sans migration documentée.
