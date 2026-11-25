# F4 - clôture, Focus et feuille de route PDF

Version du 25 novembre 2026, branche integration/cloture-pdf-focus-20261125. Base : programme guidé publié, source 45861aa.

## Présentation et accès

Les cartes principales du Focus et la palette bleu nuit/doré sont conservées. La liste des épisodes difficiles, les explications d’un jour, les groupes de l’exploration et les archives sont paginés par trois. L’ouverture des sources d’un jour garde sa date et le filtre Jour ; revenir retrouve le contexte. La feuille de route retrouve le rapport confirmé et son export.

L’export se trouve dans les options d’un rapport terminé. Un brouillon ne devient pas un rapport confirmé par téléchargement. Un abandon conserve le scénario avec un statut explicite sans application.

## PDF

Fichier PDF généré localement dans le navigateur. Comparaisons sur le même horizon, trajectoire, décisions, règles et dates d’effet, fractions, risques restants et acceptés, limites, calendrier, sources et références antérieures sont conservés. Les références antérieures restent consultables avant et après leur dernier essai. Une actualisation peut conserver un essai devenu invalide pour permettre sa revue ou son retrait explicite ; elle ne bloque plus le programme et reprend le défi initial avec les nouvelles informations. Les chiffres viennent du rapport archivé ; aucun calcul financier concurrent ni mouvement réel n’est créé.

La pièce jointe rapport-f4.json conserve les données UTF-8 de ce contexte. Les empreintes internes, qui contiennent d’autres comptes, en sont exclues. Les caractères français sont pris en charge ; les symboles hors de la police Latin sont représentés par leur code Unicode, avec le texte original dans la pièce jointe.

Publication web : téléchargement PDF. Un futur binaire natif garde le partage textuel explicitement annoncé comme tel ; aucun export PDF natif n’est déclaré testé.

## Audit des anciens accès

Focus, Plan, paiement, consultation et validation d’opération rejoignent StudioAjustement / EspaceExplication et le même brouillon. Les anciens fichiers AjustementScreen et le panneau Pilotage sont conservés ; les imports App ne sont pas montés dans les routes de la publication courante. Leurs sources n’ont pas été supprimées. Les déclarations détaillées restent accessibles par la consultation commune.

## Vérifications

Voir BILAN-TESTS.json et les recettes associées pour les contrôles réellement exécutés. Les PDF de recette portent explicitement des données fictives, dans des profils isolés. Aucune donnée de démonstration n’est injectée au premier lancement de l’application.

Les PDF sont relus, les marges et pièces jointes contrôlées et les pages rendues visuellement. Les recettes navigateur vérifient le téléchargement effectif, pas seulement l’existence du bouton.

La réinstallation utilise le verrou existant : seules pdf-lib 1.17.1 et ses dépendances sont ajoutées au fichier de verrouillage. Le SDK reste Expo 54. Le post-traitement des polices prend en charge les chemins plats et les chemins pnpm.

## Limites de validation

Tests Edge à 320 / 375 / 414 / 480 px et texte agrandi à 200 %. La simulation du viewport ne constitue pas un test physique iPhone/Safari, du clavier iOS ou de VoiceOver. La compréhension en trois secondes reste un objectif UX à vérifier avec des utilisateurs.

## Fichiers ajustés et raisons

- FocusEssentiel : limiter les épisodes et les détails d’un jour à des pages courtes.
- ExplorationFinanciere : trois groupes par étape ; garder la page et le jour au retour.
- ProgrammeAjustement : ouvrir le programme complet avec le même brouillon, même après un essai spécifique.
- PlanAjustementFenetre : archives récentes d’abord, puis pagination.
- RapportAjustementFenetre : rapport concis, anciennes références consultables et export facultatif.
- FeuilleDeRoute / EspaceExplication : retrouver le rapport confirmé et le contexte du jour sélectionné.
- domain/ajustements / usePlanAjustement : actualiser une référence sans supprimer ni bloquer les essais à revoir.
- export/rapportAjustementPdf et exporterAjustement : vrai PDF web figé, données du contexte seulement et partage natif textuel distinct.
- patch-web-html : chemins publics de polices compatibles avec une installation pnpm.
- package.json / pnpm-lock / tsconfig.recette : dépendance PDF verrouillée et export inclus dans les recettes.

## Mini-plan de test manuel

1. À 320, 375, 414 et 480 px, ouvrir le Focus, faire défiler et changer de hauteur visible : menu au fond, aucun débordement horizontal.
2. Agrandir le texte à 200 % : montants lisibles, retour/fermeture et action principale accessibles par défilement.
3. Ouvrir une valeur puis un groupe et un jour : date, filtre, total et retour correspondent au clic ; les autres informations restent derrière Voir plus.
4. Vérifier sur iPhone réel l’ouverture/fermeture du clavier, les zones système et le téléchargement du PDF. Les recettes Edge n’attestent pas ce contrôle physique.

## À arbitrer

- Si des libellés hors alphabet Latin doivent être imprimés avec leurs glyphes d’origine, ajouter une police Unicode embarquée ; le texte original est déjà joint sans perte dans le PDF.
- Vérification physique iPhone/Safari et VoiceOver à effectuer sur appareil. Aucun problème de couleur n’a été corrigé arbitrairement et la palette F4 reste conservée.

## Publication finale

Source 1672d194d93e58b37509a2c75a16f994588e624e, déploiement dpl_8nrXByMd4quzHhJ9rjbgPobydADt, lien https://f4-jyo-premium.vercel.app/. Bundle ed2a93905cc98c20b5fc6b99063dadc743e6f257f1694695b7ac541776358985, identique à la construction testée. 299 scénarios financiers, 300 comparaisons, 112 parcours locaux, 8 contrôles PDF et 45 relectures publiques réussis. Voir BILAN-TESTS.json et publication.json.
