# F4 — Révision responsable du plan, 26 novembre 2026

## Parcours livré

- Dans Suivi, trois portes donnent accès à la feuille de route, aux informations actualisées et au diagnostic conservé du même plan.
- Réévaluer propose un diagnostic rapide ou une consultation complète préremplie. Une modification de la période du Focus rejoint ce même parcours.
- Les changements de prévisions se préparent dans une copie isolée : diagnostic, ajustement facultatif, confirmation explicite puis feuille de route. Un risque restant demande une confirmation spécifique.
- Les opérations réelles (payer, recevoir, corriger) restent dans leurs parcours habituels. Une préparation ne peut pas fabriquer un paiement ou un transfert.
- Une anticipation conserve ses alertes et sa présence au calendrier sans devenir automatiquement une référence validée. L’intégration au plan est proposée séparément.
- Les imprévus payés ne créent pas automatiquement de charges. Les observations répétées peuvent suggérer une programmation, sans l’imposer ni réécrire leur origine historique.
- Les besoins et engagements soldés quittent les listes actives mais restent historiques ; les restes dus sont présentés sans créer une deuxième dette.
- Historique du solde et journal des décisions sont accessibles depuis Suivi, Rapports et le solde. Mouvements chronologiques, filtres jour/mois/période, regroupement optionnel et détail au clic.
- Les diagnostics confirmés sont datés et conservés. Après un nouveau fait, le résultat précédent est signalé à actualiser ; ses chiffres ne sont pas réécrits.

## Focus et ergonomie

L’action courante reste au premier niveau. Les nouveaux écrans de préparation présentent au maximum trois choix métier principaux ; pagination de trois postes, rubriques et détails. Les contrôles de navigation, filtres et actions de confirmation restent identifiables séparément. Les formulaires de revenus, investissements et épargne sont découpés en étapes. Les exceptions et exclusions réutilisent les éditeurs guidés existants.

Les cartes principales du Focus, la palette F4, les composants immersifs JYO et le menu fixé sont conservés. Les autres accès du Focus et les documents sont répartis en niveaux. Aucun effet ni nouvelle couleur arbitraire ajouté.

## Fiabilité et compatibilité

- Même clé de stockage locale et anciens mutateurs financiers réutilisés ; copie de sauvegarde locale avant première écriture de cette passe.
- Pas d’écriture lors de l’initialisation des décorateurs du store : l’hydratation et le rechargement sont testés.
- Confirmation refusée si les données réelles ont changé depuis le début de la préparation. Les archives ajoutées entretemps sont conservées.
- Les anciennes écritures n’annoncent une variation de solde que lorsqu’une preuve existe. Les anciens soldes absents ne sont pas inventés.
- Mini F4 liées et indépendantes gardent leurs contextes et leurs fonds séparés ; une affectation déjà payée n’est pas débitée une seconde fois.
- Sources de travail sur une branche distincte ; archives précédentes et application JYO originale conservées.

## Validation

Voir BILAN-TESTS.json, construction.json, les recettes et captures associées. Les essais navigateur utilisent des profils isolés et des données fictives explicitement nommées recette. Aucun compte financier personnel n’est utilisé pour ces essais.

Limite : simulation de dimensions mobiles dans Edge. La vérification physique iPhone/Safari, du clavier système et de VoiceOver reste à réaliser sur appareil.

## Utilisation

Publication : https://f4-jyo-premium.vercel.app/

Le ZIP contient les sources, la construction web, les preuves et un historique Git portable. Les dépendances et identifiants privés sont exclus. Ouvrir-F4.cmd lance la construction locale avec Node.js ; le développement utilise les versions verrouillées dans pnpm-lock.yaml.
