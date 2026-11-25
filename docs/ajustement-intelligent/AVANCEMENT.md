# Ajustement intelligent — trois blocs

Base : bd41210, branche ajustement/intelligent-trois-blocs. Spécification : PDF du 20 novembre 2026, 31 pages.

| Bloc | Contenu | Avancement |
| --- | --- | --- |
| 1 | Fiche poste et ajustement spécifique | 100 % |
| 2 | Programme guidé et leviers contextualisés | 100 % |
| 3 | Focus, rapport PDF et recette mobile | 80 % |

Pondération par bloc : cadrage 10 %, réalisation 50 %, recette 30 %, publication vérifiée 10 %. Les anciens résultats de test ne valident pas ce nouveau lot.

Conserver moteurs ISF/projection, clé miniF4-storage-v2, données et sept sources vendor JYO. Un poste, une occurrence et un paiement gardent leurs gestes. Deux ou trois informations principales et un bouton principal ; détails facultatifs. Brouillon unique actif par contexte, reprise explicite, aucune écriture financière par une simulation. Mini liée et indépendante isolées.

Conserver domain/operations, charges, echeances, ecarts et resultats. Étendre domain/ajustements et usePlanAjustement pour les modes, cibles, phases et références versionnées. Retoucher PlanAjustementFenetre, StudioAjustement et EspaceExplication pour le guidage et la pile de retours. Ajouter une fiche de poste distincte de FichePaiement et BilanEcheances. Étendre l’impression du rapport figé. Revoir FocusEssentiel et ReperesFocus sans changer la palette. Auditer les derniers accès à AjustementScreen ancien.

Les URL Expo v54 redirigent vers latest ; documentation exacte lue dans le dépôt officiel branche sdk-54, docs/pages/versions/v54.0.0/index.mdx, sdk/print.mdx et sdk/sharing.mdx. Aucune migration SDK.


## Bloc 1 — réalisé

Fiche commune depuis Plan, consultation, échéance, paiement et explorations. Déboursé distinct des affectations aux échéances ; comparaisons par occurrence, historique uniquement vérifiable. Outils adaptés et détails à la demande ; même brouillon et rapport contextualisé. Modifications, suppression et Mini restent accessibles. Contrôles financiers : 232 historiques + 14 paiements intelligents + 10 scénarios FD, tous réussis ; 300 comparaisons réussies. Cinq groupes navigateur réussis avant la dernière protection de date de départ ; nouvelle construction en cours de recette finale.


Recette finale du bloc 1 : 5 groupes navigateur spécifiques et 15 de régression Focus réussis sur le bundle b88f11bebb381f7fc6625468531816d1. Publication en attente.


Bloc 1 publié et vérifié : source c51696284f06e5347c78b6df3e8e0a870d11eb1b ; déploiement dpl_2qgBhSw8ffUpqRaniTGQyPiG7zaJ ; https://f4-jyo-premium.vercel.app/. Preuve publication.json et deux groupes publics spécifiques, sans données personnelles. Bloc 2 en réalisation.

## Reprise du 25 novembre 2026

Branche de travail `integration/programme-guide-20261120`, basée sur la livraison corrective f0eb8ac. Le travail guidé sauvegardé dans caf22aa est intégré sélectivement ; les correctifs de saisie, paiement, listes et dates restent prioritaires. Le paiement demeure la première action du Plan.

Le bloc 2 propose un défi à la fois, reprend son étape après rechargement, signale explicitement les risques conservés et cumule les essais dans le brouillon existant. Revenus et charges respectent les dates d’effet dans les projections et les opérations réelles. Le rapport est progressif et reste consultable en cas d’abandon. Les preuves courantes sont isolées dans `reprise-guidage/` ; les archives des publications précédentes restent conservées.

Le bloc 3 reste ouvert pour la feuille PDF et sa recette de clôture. Les essais Edge ne valent pas une validation physique iPhone/Safari.

Bloc 2 publié le 25 novembre : source 45861aa90d5f2b227a6e89399543c49f09caa46e, déploiement dpl_AHn1Ce9KczU3X9w4h96TDRySvC3N. Empreintes publiques vérifiées ; 37 parcours rejoués sur le lien principal. Les tentatives d’accès refusées n’ont modifié aucun déploiement.
