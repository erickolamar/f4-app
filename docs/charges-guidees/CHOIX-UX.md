# Charges et ajustement — situations particulières guidées

Demande : réduire l’information simultanée, accompagner une décision à la fois et conserver les capacités financières existantes.

- Consultation / modification des charges : l’étape Avancé présente trois intentions, dont les montants par jour seulement pour les charges variables. Aucun formulaire d’exception ou d’exclusion n’est ouvert par défaut.
- Exception : dates, puis montant, puis vérification. Les groupes de jours, la répétition annuelle et la modification d’une règle restent accessibles à la demande.
- Exclusion : dates, puis vérification de l’absence d’obligation. Aucune saisie de montant. Une confirmation est obligatoire ; une dette à payer plus tard relève d’un report.
- Les règles configurées ont une liste paginée de trois résumés. La modification et le retrait passent par un parcours explicite. Le retrait demande confirmation.
- Les montants par jour utilisent trois choix par écran, avec les jours précis accessibles dans les choix suivants. Les groupes qui couvrent les mêmes jours sont refusés lors de leur saisie.
- Dans l’ajustement, la règle est limitée à la période de diagnostic. La fréquence initiale est conservée ; une exception mensuelle ne crée pas des échéances quotidiennes.
- Tester ajoute une mesure au plan d’ajustement commun. La confirmation du rapport final applique les prévisions ; les essais ne sont pas des paiements et ne créent ni argent ni économies réelles.
- La fermeture / Échap annule la règle en cours et garde le brouillon de la charge. Le retour entre les étapes conserve les champs de la règle.
- Les choix réutilisent la règle mobile existante du socle JYO : zone tactile de 48 px minimum.
- Le même composant visuel JYO et les couleurs F4 existantes sont réutilisés. Les champs gardent le clavier natif. Aucun changement du moteur financier, du schéma de stockage ni des sources JYO d’origine.

## Fichiers

- src/components/RegleDepenseGuidee.tsx : fenêtre commune, une étape par question.
- src/components/ReglesChargeGuidees.tsx : intentions et gestion des règles du brouillon de charge.
- src/components/ConsultationScreen.tsx : remplace les trois anciens éditeurs simultanés ; ajoute les noms et rôles accessibles aux boutons d’étape.
- src/components/AjustementSpecifique.tsx : branche les exceptions/exclusions sur le parcours guidé et le moteur existant.
- scripts/recette-charges-guidees-web.cjs : recette ciblée, dont écrans 320/375/414/480 et texte agrandi.
- scripts/recette-ecarts-web.cjs : adapte le chemin de l’exclusion à ses étapes, avec les mêmes assertions financières.

## Limites de validation

Les contrôles de téléphone sont faits dans Edge avec des dimensions mobiles et des textes agrandis. Les vrais claviers iPhone/Android, Safari physique et VoiceOver demandent encore une vérification sur appareil. Ce passage traite les situations particulières des charges et de l’ajustement ; il ne prétend pas refondre tous les autres formulaires.
