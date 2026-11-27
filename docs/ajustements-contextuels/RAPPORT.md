# F4 — Ajustements contextuels, consultation et nouveau départ

Les ajustements rapides conservent le rythme du poste. Le paramétrage complet ouvre la Consultation de la dépense : brouillon isolé, diagnostic, ajustement si nécessaire et confirmation du nouveau plan.

- Mensuel ou hebdomadaire : aucun choix de jours de semaine dans un ajustement de montant ; les exceptions conservent les dates du calendrier habituel.
- Quotidien : choix de jours disponible à la demande. Ponctuel, besoin et engagement : actions sans réglages de récurrence inutiles.
- Moyenne et maximum : proposés seulement pour une dépense variable avec plusieurs occurrences comparables. Trois actions courantes au maximum, puis les actions complémentaires pertinentes.
- Une révision ne peut réécrire les échéances passées ni les opérations réalisées. Les Mini F4 conservent aussi les configurations applicables aux anciennes dates. Une somme échue reste due. Une saisie erronée se corrige explicitement depuis son historique.
- Sauvegarde JSON versionnée, compatibilité avec les anciens exports complets, vérification avant restauration, remplacement sans fusion et copie locale préalable. Le redémarrage vide demande un export puis la sélection du fichier pour vérifier qu’il contient les données actuelles. La restauration reste accessible dès le parcours initial.
- Options du Plan, réception d’entrée, confirmation d’impact, impayés, rapprochement et fenêtres des projets : présentation harmonisée avec les modales F4 de référence. Les fiches de paiement conservent leur action habituelle. Correction de la superposition des modales imbriquées, du focus et d’Échap dans l’adaptation F4 ; les fichiers originaux JYO dans vendor restent inchangés.

Les tests utilisent exclusivement des données fictives dans des profils de navigateur isolés. Le détail des vérifications et les empreintes de la construction figurent dans BILAN-TESTS.json et construction.json. Les scénarios couvrent notamment l’import invalide, le refus d’écriture du stockage, le nouveau départ et la restauration complète.

La validation sur un iPhone physique / Safari reste à effectuer. Les données financières restent locales à l’appareil ; la publication ne les transfère pas sur le serveur.
