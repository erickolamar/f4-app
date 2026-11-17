# Audit et migration F4 / JYO Lecture — 17 novembre 2026

## Périmètre retenu
F4 garde ses fenêtres, son écran Focus, son organisation métier, ses parcours orientés résultats et ses fonctionnalités. La migration adapte uniquement le socle visuel, les surfaces, les interactions de fenêtres, la navigation existante et le cadre immersif. Les documents de l’archive sont des sources d’information sur l’existant ; leurs anciennes consignes de suppression ou de déploiement n’ont pas été exécutées.

## Sources et protection des originaux
- F4 : archive mini-f4-projet-complet-2026-11-17.zip, 94 fichiers. Archive conservée sans modification.
- Copie source de référence conservée dans work/f4-original ; branche locale f4-original dans le dépôt livré.
- Travail dans outputs/f4-jyo, branche migration/f4-jyo-premium.
- JYO : C:/Users/arnau/OneDrive/Documents/ChatGPT/ARCANUM/arcanum-app. Lecture seule ; aucun fichier de cette application n’a été modifié.
- Empreintes des sources réutilisées : src/jyo/provenance.json. Le commit JYO n’a pas été établi : les empreintes décrivent exactement la copie locale utilisée.

## Technologies et compatibilité
F4 : Expo SDK 54, React 19.1, React Native 0.81.5 et React Native Web 0.21, Zustand et AsyncStorage ; application locale sans serveur métier.
JYO : React/Next/Vinext, styles CSS propres, composants DOM. Les composants de lecture et les services de livres ne sont pas compatibles directement avec React Native natif.
Décision : conserver Expo et tous les écrans F4. La version web réutilise la cascade CSS réelle JYO et un dialogue React adapté ; les versions natives conservent les fenêtres React Native et reçoivent les jetons visuels. Il ne s’agit pas d’un portage natif de l’intégralité du moteur DOM JYO.

## Socle JYO identifié
- app/layout.tsx : ordre effectif design.css → jyo.css → book-reader.css → editorial.css (les feuilles métiers supplémentaires ne concernent pas F4).
- design.css / jyo.css / editorial.css : typographie Inter/Arial et Georgia, fond bleu nuit #03121f, surfaces #0c2030, or #f1c777, contours fins, boutons, cartes, barre mobile et transitions.
- book-reader.css et book-reader.tsx : cadre position:fixed/inset:0, hauteur 100dvh, défilement interne, commandes superposées, zones sûres, requestFullscreen/exitFullscreen avec gestion des refus. Masquer la navigation du site ne suffit pas à obtenir le plein écran système.
- reading-dialog.tsx : gestion du focus, Échap, boucle Tab, restauration du focus, fermeture par fond et poignée tactile. Adaptation de son sélecteur de focus aux boutons React Native Web.
- retained-views.tsx / fast-navigation.ts : conservation de vues et navigation propre au catalogue Next. Sources archivées pour provenance ; leur logique de routes de livres n’est pas activée dans F4.
- Les effets de pages, couvertures, partage de livres, bibliothèque et paiements JYO ne sont pas introduits dans F4.

## Inventaire fonctionnel F4
| Accès / fenêtre | Rôle conservé | Sources principales |
|---|---|---|
| Splash, bienvenue et parcours | Déclaration → synthèse → horizon → diagnostic → résultats → ajustement → feuille de route imprimable | App, ParcoursScreen, EcransResultat |
| Focus | Solde interrogeable, capacité à tenir, prévu du jour, impayés, ISF, projection et actions | HomeScreen, FicheInfo, RapprochementSolde |
| Plan | Bandeau de contexte, filtres, planning, occurrences, réglés, saisie rétractable, options | PlanScreen, PlanHeader, PrevuPeriode, ComposerPlan |
| Saisie (+) | Dépenses réelles, recherche, paiements partiels, avances et alertes décisionnelles | SuiviScreen, suiviEngine, StudioAjustement |
| Suivi | Courbe passé/futur, rapports et décisions | PrevoirScreen, RapportPeriode |
| Rapports | Ajustement, journal CSV, imprévus, économies et historique | PilotageScreen, AjustementScreen |
| Accueil général | Parcours, besoins, engagements, financement et paramètres | AccueilGeneralScreen |
| Déclaration | Revenus, charges, dettes/engagements, besoins, épargne, placements et formulaires détaillés | ConsultationScreen et formulaires exportés |
| Réglages | Profil, financement, transferts, politique d’impayés, répétitions et compteurs de données | ReglagesScreen, FinancementSection |

Les composants hérités AnalyseScreen, OnboardingScreen, SaisieRapideScreen et Projection restent présents. Aucun écran ni traitement n’est supprimé parce qu’il semble inutilisé.

## Données et dépendances financières
- Store inchangé : charges et échéances, entrées certaines/incertaines, engagements, besoins planifiés/réalisés, investissements, épargne, validations, imprévus, ajustements, journal avant/après, règlements et écarts non justifiés.
- Clé inchangée : miniF4-storage-v2.
- Moteur diagnostic.ts : projection journalière et ISF ; charges.ts : applicabilité, exceptions, dates locales et non-rétroactivité ; periode.ts : planning ; rapport.ts : prévu/réalisé ; impayes.ts : échéances passées ; suiviEngine.ts : décisions de saisie. Tous ces fichiers, l’adaptateur finance.ts et le store restent identiques octet pour octet à l’archive.
- La mini-série décorative fixe présente dans HomeScreen a été remplacée par les points de la projection réelle déjà utilisée par sa fiche de solde. Les valeurs négatives sont distinguées ; aucune valeur financière de démonstration n’est injectée dans l’application.
- Aucun accès aux données personnelles stockées dans les navigateurs existants n’a été effectué. L’archive contient du code, pas l’état AsyncStorage des utilisateurs. Une autre adresse/port/domaine a son propre stockage : ne pas attendre de transfert automatique entre origines. Un futur déploiement sur l’origine F4 existante doit conserver cette clé et sauvegarder son stockage avant publication.

## Migration réalisée
1. Import intact dans une branche de référence, création de la branche de travail.
2. Copie exacte de sept sources JYO avec SHA-256 ; jetons tirés de la cascade réellement utilisée.
3. Cadre JyoFrame autour du même AppContent ; navigation F4 et accès métier conservés ; en-tête F4 adapté à la structure JYO.
4. Adaptateur web des fenêtres F4 vers ReadingDialog : mêmes enfants, champs et callbacks ; adaptation de l’ancrage dans le dialogue et des zones sûres. Sur natif, Modal React Native est conservé.
5. Harmonisation des propriétés de style uniquement, sans réécriture des composants métier. Contrastes des boutons et des indicateurs adaptés au fond sombre.
6. Le callback de retour déjà fourni à SuiviScreen est désormais exposé par une commande : la fenêtre de saisie peut être fermée sans recharger.
7. Plein écran explicite, suivi des changements système, refus annoncé ; manifeste standalone ; adaptation à visualViewport pour que le clavier ne recouvre pas les fenêtres.

## Limites préexistantes à ne pas confondre avec la migration
Le document de reprise et le code montrent notamment : pas de compte/synchronisation, certaines actions de planning limitées (date libre, fréquences et libellé), traitement dédié des écarts encore incomplet, fiches de besoins/engagements partielles et organisation de certains rapports à poursuivre. Ces limites ne sont pas remplacées par des maquettes et ne sont pas présentées comme résolues.
La recette du moteur ne couvre pas tous les formulaires et mutations du store. Les vérifications de navigateur et les essais physiques Safari/iPhone doivent être distingués.

## Vérifications
- Première vérification TypeScript : réussite.
- Recette financière fournie : 41 scénarios réussis, 0 échec.
- Compilation Expo web : réussite ; contrôle final et captures consignés séparément dans VERIFICATION.md.
- Comparaison de référence à dimensions égales : voir les preuves et limites dans VERIFICATION.md.

## Retour arrière
Le projet original n’a pas été écrasé. Dans ce dépôt, la branche f4-original contient l’import de référence. Ne pas changer la branche d’un serveur en cours d’utilisation ; utiliser un autre checkout pour comparer. Le fichier npm package-lock d’origine, désynchronisé du manifeste, est conservé dans docs/package-lock.original.json ; le lockfile pnpm de l’archive correspond au manifeste et est celui utilisé.
