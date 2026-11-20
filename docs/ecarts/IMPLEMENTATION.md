# Écarts fiables et expérience Essentiel — F4

Branche : evolution/ecarts-fiables-ux-v3.
Cahier analysé : version 3, 52 pages, 19 novembre 2026.

## Conservation
Le socle JYO et ses fichiers originaux restent inchangés. Les moteurs ISF et la navigation F4 sont réutilisés. Clé locale miniF4-storage-v2 conservée ; sauvegarde miniF4-before-ecarts-v1 avant la première écriture. Aucun import ou écrasement des données personnelles.

## Audit et corrections ciblées
| Constat dans la version active | Intervention |
| --- | --- |
| Les imprévus reposaient principalement sur un booléen et des miroirs. | Consolidation commune dans src/domain/ecarts.ts : hors plan, surplus réels, dépenses, taux, économies confirmées et composition. |
| Le seuil de 150 % et une valeur habituelle intervenaient dans la saisie. | Rapprochement par occurrence applicable ; le surplus statistique commence dès le premier FCFA ; choix explicite en cas d’homonymie. |
| Une modification isolée de validation pouvait omettre le solde. | Correction atomique par compensation et nouvelle écriture ; mise à jour des affectations et journal ; idempotence. |
| Convertir une ancienne déclaration créait une charge à la date passée. | Prévision à date d’effet future ; passé conservé par défaut ; requalification choisie explicitement sans mouvement de trésorerie. |
| Les imprévus observés et leurs hypothèses étaient présentés ensemble. | Faits immédiats ; scénarios à la demande ; garde-fous statistiques conservés et absence de double projection aux dates désormais couvertes. |
| Des modifications de configuration pouvaient masquer un reliquat. | Référence applicable conservée dans le paiement ; configurations antérieures retrouvées dans le journal existant pour préserver les obligations connues. Les anciennes suppressions ne sont pas réinterprétées comme des obligations. |
| Focus répétait plusieurs explications détaillées. | Essentiel visible ; jours et facteurs dépliables ; détails conservés. |
| La première lecture de l’ISF était très détaillée. | Score et sens d’abord ; composition et filtres sur demande, sans changer l’horizon principal. |
| Le + envoyait l’utilisateur vers la déclaration générale des revenus. | Accès direct à une entrée réellement reçue, retour au contexte initial ; prévisions distinctes. |
| Les questions de paiement imposaient des explications globales. | Questions courtes : affectation, partiel ou reste définitivement non dû, surplus ou avance. Alerte datée seulement si risque nouveau ou aggravé. |
| Le programme cumulatif existait mais certaines mesures manquaient. | Exclusions bornées avec confirmation de disparition de l’obligation ; exceptions de jours/montants ; fractionnement exact des échéances sans paiement réel. |
| Le rapport affichait toutes ses comparaisons immédiatement. | Conclusion et objectif puis comparaisons sur demande ; rapport et calendrier conservés. |

## Contrats financiers
- Imprévus globaux = hors plan + dépassements constatés, sans double compte.
- Les constats récents restent visibles indépendamment de la fenêtre statistique déclarée complète. Les scénarios de chaque compte reposent sur ses propres dépenses ; la consommation des Mini liées reste consultable dans le F4 personnel.
- Les Mini disposent de leur propre fenêtre d’observation ; aucun réglage statistique personnel n’est remplacé.
- Les hypothèses datées sont interrogeables jusqu’au constat source ; les montants déjà anticipés par le plan sont déduits pour éviter de les projeter deux fois.
- Les paiements fractionnés partagent le plafond de leur occurrence ; le surplus est attribué au paiement daté qui le crée.
- Taux = imprévus / consommation réelle sur les mêmes dates ; dénominateur nul : non calculable.
- Transferts, affectations de financement et épargne exclus de la consommation. Les projets indépendants sont isolés du personnel.
- Une économie confirmée ne recouvre aucune obligation encore due ; report et réduction simulée ne sont pas une économie réalisée.
- Une requalification conserve la qualification initiale ; elle ne crédite pas le solde.
- Une simulation ne crée aucun paiement ni encaissement. Application et rapport sont confirmés ensemble, une seule fois. Un ancien brouillon doit actualiser sa référence après l’évolution du calcul ; les rapports terminés restent figés.

## Limites explicites
Les anciennes écritures sans plafond fiable restent consultables et signalées à qualifier. Aucune référence historique n’est inventée. Les déclarations historiques sans preuve de débit ne déclenchent pas de correction automatique du solde. Les justificatifs accessibles sont les données et traces présentes ; aucun stockage de factures ou F4 Connect n’a été ajouté.

Les vérifications sur navigateur utilisent des profils et données de recette isolés. Elles ne constituent pas une validation physique sur iPhone/Safari, VoiceOver ni clavier iOS.

## Vérification
Les recettes antérieures sont conservées ; leurs étapes de navigation sont adaptées à la première lecture ISF et au rapport désormais progressifs. Leurs assertions financières restent inchangées.

Les résultats automatisés sont dans verification.json, recette-financiere.json et recette-navigateur.json. La construction conserve les empreintes des sources et des fichiers exportés dans construction.json. La preuve de publication, lorsqu’elle est présente, est dans publication.json et identifie le fichier réellement servi ainsi que le commit source.

## Retouches mobiles et fichiers
- src/jyo/f4.css : ajustements limités aux écrans ≤480 px pour les zones tactiles, retours à la ligne et filtres discrets ; le menu existant reste fixé au bas de la fenêtre visible.
- src/components/FocusEssentiel.tsx : lecture principale compacte, informations complémentaires dépliables, sans masquer le risque prioritaire.
- src/components/ExplorationEcarts.tsx et EspaceExplication.tsx : groupes, filtres et retour conservé pour éviter de perdre le contexte.
- src/components/FichePaiement.tsx : actions financières explicites et distinction entre paiement enregistré et déclaration historique sans débit prouvé.
- src/components/PlanAjustementFenetre.tsx : mesures cumulables et rapport final, sans nouveau parcours concurrent.
- src/components/EntreesReelles.tsx et PilotageScreen.tsx : accès direct au montant réellement reçu et questions de saisie limitées au besoin.
Le détail exhaustif des fichiers est disponible dans le commit de cette branche ; les tableaux précédents justifient chaque intervention fonctionnelle.

## Contrôle visuel et points à confirmer
Recette automatisée aux largeurs 320, 375, 414 et 480 px ; contrôle desktop à 1280 px ; texte agrandi à 200 % dans le navigateur de recette. Vérifier à l’œil : menu au bas visible sans vide supplémentaire, valeurs et filtres sans débordement, boutons et retour accessibles dans les fenêtres, détail complet après chaque clic.

À arbitrer : aucune nouvelle charte graphique ni nouvelle architecture de navigation proposée. Pour les anciennes dépenses dont la référence est absente, seule une qualification volontaire est possible ; une référence initiale ne peut pas être reconstruite automatiquement. Sur appareil physique, restent à confirmer le clavier iOS, les zones système et la lecture VoiceOver.

## Résultat de recette du 19 novembre 2026
- 232 contrôles financiers validés : 177 contrôles existants et 55 nouveaux scénarios d’écarts.
- 300 comparaisons avec la référence : aucune différence sur les cas de non-régression couverts.
- 38 scénarios de navigateur validés : 10 écarts, 13 exploration, 15 Focus ; aucune erreur de page.
- Vérification TypeScript et export Expo web réussis.
- 107 fichiers sources rattachés par empreinte à la construction testée.
- Provenance : 7 fichiers JYO originaux inchangés, 19 polices publiques vérifiées. Parmi les 9 fichiers financiers originaux suivis, 2 sont inchangés et 7 ont des intégrations cumulatives examinées et vérifiées ; les références initiales sont conservées.
- Les captures et les recettes utilisent des données fictives isolées ; aucune donnée utilisateur n’a été injectée dans la publication.

## Publication vérifiée le 20 novembre 2026
Adresse : https://f4-jyo-premium.vercel.app/

Commit applicatif publié : 7e0c14cfdc72701beb7699d35e3ed38f8c550011. Le commit documentaire suivant conserve uniquement les preuves de livraison.

Le fichier JavaScript servi, les styles JYO, le manifeste et la police d’icônes ont été comparés à la construction locale testée. Les parcours sur le lien public couvrent la lecture progressive de l’ISF, les filtres, la simulation sans application avec rapport conservé, le solde, la période, le Plan et l’accès Mini F4. Le menu est fixé à la limite visible (844 px dans ce contrôle). Aucune erreur de page constatée. Profil de recette isolé, sans données personnelles.
