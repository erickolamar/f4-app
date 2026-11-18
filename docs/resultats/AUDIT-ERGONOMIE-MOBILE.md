# Retouches ciblées de l’ergonomie mobile — F4

Les quatre volets sont ceux validés : fenêtres, intégration des Mini-F4, orientation résultat, ergonomie. Les retouches de confort sont limitées à ≤ 480 px. Les ajouts de résultats financiers restent communs aux appareils.

| Gravité | Localisation | Problème constaté | Correction minimale |
| --- | --- | --- | --- |
| Bloquant | ConsultationScreen / saisie rapide | Signe blanc trop peu contrasté sur le doré | Signe dans l’encre sombre existante, sur mobile seulement. |
| Bloquant à texte agrandi | NavigationF4 / ComposerPlan | Libellés ou commande d’ajout coupés à 200 % | Hauteur souple, retour à la ligne, commande sans hauteur fixe. |
| Gênant | JyoHeader / EspaceMiniF4 / App | Deux lignes d’en-tête et contexte repoussaient les valeurs | Une ligne mobile, mêmes actions, ancien contexte conservé au-dessus de 480 px. |
| Gênant | ProgrammesScreen / NavigationF4 | Zones sûres cumulées et espace sous le menu sur la photo iPhone | Zones système comptées une fois ; menu en bas de la zone visible. |
| Gênant | PlanScreen | Texte fortement agrandi pouvait repousser le menu | Bandeau inclus dans le défilement sur mobile ; menu et saisie restent accessibles. |
| Gênant | ConsultationScreen / PrevuPeriode / ComposerPlan / FicheInfo | Petites commandes trop difficiles à viser | Cibles de 48 px pour les commandes concernées et les filtres ; icônes conservées. |
| Gênant | FicheInfo / Plan / PrevoirScreen | Explications petites, longues valeurs ou courbe trop large | Explications et corps concernés à 16 px, lignes souples, courbe adaptée au téléphone. |
| Mineur | Plan | Alignement des marges et place de liste | Marges de 16 px, liste extensible et espace réservé même vide. |

Chaque groupe de correction est commenté dans src/jyo/f4.css par « ergo mobile: ». Les petites adaptations de structure nécessaires sont documentées dans PlanScreen et les composants concernés. Aucune police ni couleur de marque supplémentaire n’est introduite. Les tableaux volontairement défilants sont conservés.

## À arbitrer / à confirmer

- Tester sur un iPhone réel, dans Safari et depuis l’écran d’accueil : zones système, rotation et clavier. Les essais automatisés sont des simulations de navigateur Windows, pas une validation physique iOS.
- Les libellés longs de contexte restent sur une ligne dans le bandeau ; le nom complet demeure disponible dans la bibliothèque et les paramètres. Une seconde ligne permanente irait contre la compacité validée.
- Les petits repères secondaires de navigation/date gardent leur hiérarchie. Les grossir tous imposerait une décision de présentation ; seuls les textes essentiels en défaut ont été retouchés.

## Mini-plan de test

1. En 320 / 375 / 414 px : menu au bas visible, une ligne avant les valeurs, aucune coupure de commande, espace de liste conservé.
2. Texte à 200 % : cinq onglets lisibles ; bouton Ajouter non coupé ; contenu du plan accessible par défilement.
3. Ouvrir un formulaire, réduire la hauteur, saisir un montant et fermer la fenêtre : bouton et champ accessibles, focus restauré.
4. Tester le plein écran, basculer entre F4 et une Mini-F4, puis revenir : même contexte financier et aucun double débit.

Les preuves illustrées sont dans ce répertoire. La comparaison desktop avant/après conserve les dimensions, la typographie, les espacements et les couleurs de l’en-tête à 1440 px ; elle ne prétend pas à une identité pixel par pixel des nouveaux contenus financiers.
