# Brief projet — Mini-f4 (à destination d'un autre agent IA)

Document de contexte à joindre avec le code source. Il décrit ce que fait l'application,
comment elle est organisée, et ce qui est fragile.

## Nature du produit

Application mobile de gestion budgétaire personnelle (FCFA), en français, construite avec
**Expo SDK 54 / React Native 0.81 / React 19 / TypeScript strict / Zustand**.
Elle accompagne un parcours guidé : *consultation → diagnostic → résultats → ajustement → feuille de route*.

## Structure du code

```
App.tsx                     navigation racine (splash → parcours → cockpit), barre d'onglets
src/screens/
  ParcoursScreen.tsx        parcours guidé (étapes, orchestration, transitions)
  PilotageScreen.tsx        cockpit : Ajustement | Journal | Imprévus | Économies | Historique
  resultats/EcransResultat.tsx  4 écrans de résultat (train de vie, ISF, jours difficiles, récap)
src/components/
  ConsultationScreen.tsx    saisie des entrées/sorties (écran historique, réutilisé par le parcours)
  AnalyseScreen.tsx         projection historique
  AjustementScreen.tsx      train de vie, PV/R, fiches
  SuiviScreen.tsx           saisie quotidienne des dépenses + alertes
  HomeScreen.tsx            tableau de bord
  Charts.tsx               graphiques SVG (anneau, jauge, échelle)
src/domain/diagnostic.ts    MOTEUR UNIQUE : projection jour par jour, ISF, train de vie, jours difficiles
src/store/useAppStore.ts    état global persisté (AsyncStorage) + modèles de données
src/constants/theme.ts      jetons de design (couleurs, typo, espacements, ombres)
src/utils/finance.ts        adaptateur historique → délègue au moteur (ne calcule plus)
```

## Modèle de données (useAppStore.ts)

- `Charge` — habitude de dépense : `periode` (Tous les jours / Lun-Ven / Sam-Dim / Mensuel / Ponctuel),
  `echeances` (échelonnement), `tranchesHebdo`, `periodesException`, `periodesExclusion`, `dateEffet`.
- `EntreeFinanciere` — revenu récurrent ou ponctuel ; `certain: false` = exclu de la projection.
- `Engagement` — dette, échéancier possible.
- `Besoin` — achat planifié ; sans `datePrevue` → **hors calcul**.
- `Epargne` (solde + transferts) et `EpargneReguliere` (règle récurrente type « 20 000/mois »).
- `Investissement` — `cotisation` (sortie + retour daté) ou `epargne_programmee` (alimente l'épargne).
- `ValidationSuivi` — dépense réellement effectuée (date, montant prévu/réel, imprévu).
- `Imprevu`, `JournalEntry`, `AjustementSolde`.

## Règles de calcul (document de référence)

- **Train de vie** = dépenses récurrentes mensuelles / revenus récurrents mensuels.
- **ISF (indice de sécurité financière)** = `(entrées − (sorties + investissements + épargne)) / entrées`, borné à [−100, +100].
- **Jour difficile** = jour où le solde projeté devient négatif.
- **Simulateur d'achat** : date la plus proche où un besoin reste finançable **sans solde négatif ET avec ISF ≥ 20 %**.
- L'épargne régulière et les investissements réduisent le solde mais ne sont **pas** des dépenses de consommation.

## État d'avancement

| Domaine | État |
|---|---|
| Parcours complet (intro, saisie plein écran, synthèse, période, diagnostic animé, 3 résultats, récap, ajustement, rapport, feuille de route imprimable) | fait |
| Moteur unique + adaptateur pour les anciens écrans | fait |
| Journal (consultable + export CSV), Imprévus, Économies réalisées, Historique PV/R | fait |
| Passe de design (palette sémantique, typo, animations) | faite |
| Exclusions par **liste de rubriques** (spéc. §1.2.3) | à faire (changement de modèle) |
| Historique de versions des configurations (non-rétroactivité complète) | à faire |
| Alignement de l'écran Budget du cockpit sur la nouvelle saisie | à faire |

## Points fragiles connus

1. `SuiviScreen` était monté deux fois (phase `suivi` + overlay) — vérifier dans `App.tsx`.
2. Le suivi calcule encore son ISF/JD avec `suiviEngine.ts`, **parallèlement** au moteur `domain/diagnostic.ts` : deux définitions coexistent.
3. Les anciens écrans (Analyse, Ajustement) passent par l'adaptateur `utils/finance.ts` : cohérents, mais leur logique interne reste verbeuse.
4. `ConsultationScreen.tsx` fait ~2 300 lignes (formulaires inclus) ; `ParcoursScreen.tsx` ~2 000 lignes.
5. Aucun test automatisé.

## Conventions

- Tout le code et l'UI sont en français ; montants en FCFA, format `fr-FR`.
- Un seul moteur de calcul : toute nouvelle règle doit passer par `domain/diagnostic.ts`.
- Design : jetons de `constants/theme.ts` uniquement (pas de couleur en dur).

## Documents joints utiles

- `AUDIT-ET-PLAN.md` — audit initial et plan de reprise.
- `COMPARAISON-SPEC.md` — comparaison exigence par exigence avec la spécification PDF.
- `CORRECTIONS.md` — journal des corrections appliquées pour rendre le projet exécutable.
