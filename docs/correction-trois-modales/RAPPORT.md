# F4 — Trois fenêtres de correction et icônes

Version du 27 novembre 2026. Branche : integration/correction-jour-difficile-20261127.

## Utilisation

Depuis Focus, le bouton de correction ouvre Comprendre cette difficulté : période, délai avant le risque, montant manquant et trois composantes consultables. Les dépenses se parcourent par groupe, opération puis fiche. Les paramètres, exceptions et exclusions restent à la demande.

Trouver une solution propose deux voies : ajuster les dépenses avec le moteur existant, ou préparer une ressource. Cette seconde voie se déplie en entrée, épargne et emprunt. Les formulaires sont courts et découpés en étapes. Ajouter à ma solution prépare un essai ; le solde réel reste inchangé.

Simulation et résultat compare toujours la même difficulté initiale. Le restant, le solde final réel du scénario et tout risque ultérieur sont distincts. Les choix restent modifiables ou supprimables. Valider et appliquer ouvre une confirmation explicite avant la modification des prévisions ; le rapport, le diagnostic et la feuille de route utilisent le protocole existant.

Dans Réglages → Autres réglages → Apparence des icônes : F4 Élégant, F4 Ludique, F4 Minimal et Sans icônes. Personnaliser une catégorie permet de choisir un dessin, mémorisé sur l’appareil. Les commandes essentielles et les dimensions restent conservées.

## Garanties financières

- Les valeurs proviennent du moteur F4, jamais des montants illustratifs des images. Premier déficit, maximum de l’épisode et solde de fin restent distincts.
- Les entrées tardives ne corrigent pas rétroactivement un déficit ; les incertaines restent inspectables et exclues de la couverture certaine.
- Une épargne mobilisée est plafonnée au stock disponible, réservée sans crédit réel ; seul le retrait effectivement enregistré transfère les fonds. Annulation et correction utilisent les contre-écritures existantes.
- Un emprunt préparé crée une entrée future et un remboursement futur. Le risque du remboursement, sa date et le rappel interne F4 sont conservés. Hors horizon, cette limite reste signalée.
- Les Mini F4 liées et indépendantes restent dans leur périmètre. Aucun compte d’épargne distinct n’étant disponible dans une Mini, un apport externe passe par une entrée prévue. Un compte payeur non financé n’est pas déclaré corrigé au seul vu d’un total agrégé positif. Son risque ultérieur reste également visible ; le manque lié est qualifié comme maximum sur l’horizon, sans le confondre avec le premier déficit journalier.
- Le Plan conserve Payer maintenant au premier clic. L’historique et la projection gardent leurs lignes de deux niveaux.

## Design

Le dialogue JYO réel fournit le comportement modal, le focus et Échap. Les trois feuilles partagent le fond bleu nuit, les arrondis, les pictogrammes, les surfaces discrètes et le pied d’action fixe. Le contenu défile sans repousser les actions hors écran. Une situation corrigée reste bleu nuit et doré ; le rougeâtre désigne un risque réel.

## Vérifications et limites

Les preuves détaillées sont dans BILAN-TESTS.json, construction.json, regression/ et les recettes navigateur. Les tests utilisent des profils isolés et des données explicitement fictives, sans toucher aux données personnelles.

Contrôles validés pour la livraison : TypeScript, construction web, 408 assertions financières et 300 comparaisons de référence ; 12 scénarios des nouvelles fenêtres, 6 de chronologie et 2 de saisie rapide ; largeurs320/375/414, agrandissement du texte200 %, réduction des mouvements et Échap ; PDF du rapport et données jointes. Les résultats effectifs sont consignés dans BILAN-TESTS.json.

La publication est attestée séparément dans publication.json : adresse, déploiement, commit source et empreinte du JavaScript comparée à la construction testée. Le ZIP inclut le code, la version web construite, les preuves et l’historique Git, sans dépendances installées ni jetons.

Limites : tests automatisés sous Edge avec dimensions mobiles ; aucun essai physique iPhone/Safari attesté. Les rappels d’emprunt sont internes à F4, pas des notifications système. Les préférences et les données restent sur l’appareil selon le stockage existant ; aucune synchronisation cloud ajoutée.

À vérifier sur téléphone : ouverture depuis l’icône installée, menu au bas de l’écran, clavier natif dans les formulaires, défilement avec le texte agrandi et retour entre les trois feuilles. Ne pas effacer les données du site pour actualiser la version.
