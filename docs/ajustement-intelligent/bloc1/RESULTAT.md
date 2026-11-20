# Bloc 1 — fiche et ajustement spécifique

La lecture d’un poste devient une fiche prévu / réalisé affecté / écart. Un reste dû n’est pas une économie. Les avances distinguent débours et affectation ; un dépassement n’est pas plafonné au crédit qui éteint la dette. Dates, paiements et méthode sont des étapes distinctes et les listes sont paginées par cinq. Aucun panneau historique vide.

L’ajustement spécifique propose deux outils puis les autres. Il conserve la cible, réutilise usePlanAjustement, les commandes existantes et le rapport final ; le mode et la cible sont des champs optionnels, compatibles avec les anciennes archives. Une obligation à montant fixe exige une confirmation avant réduction ; une suspension exige l’absence d’obligation restante. Les opérations personnelles restent séparées des projets.

Accès conservés : modification et suppression des postes, Mini F4, paiements, reports, corrections et provenance. Les nouvelles fenêtres sont reliées depuis Plan, Consultation et les explorations.

Fichiers principaux : domain/ficheDepense.ts, components/FicheDepense.tsx, AjustementSpecifique.tsx, EspaceExplication.tsx ; raccordements dans PrevuPeriode, BilanEcheances, FichePaiement, ConsultationScreen et StudioAjustement. Métadonnées compatibles dans domain/ajustements et hooks/usePlanAjustement.

Recette : 10 scénarios FD, 232 contrôles hérités, 14 scénarios de paiements intelligents, 300 comparaisons de référence. Parcours navigateur dans recette-navigateur.json et régression Focus dans son sous-dossier ; chaque rapport identifie le bundle. Données de recette et profils isolés uniquement.

Limites : le programme guidé et la feuille PDF sont prévus aux blocs 2 et 3. Validation Safari/iPhone physique toujours distincte des tests Edge.
