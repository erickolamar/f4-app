# Correctif d’ouverture F4 — 26 novembre 2026

La version publiée pouvait rester sur le logo F4 quand la lecture du stockage échouait. Reproduction confirmée avec une copie secondaire refusée par quota, un accès local refusé, un JSON invalide et une version de données inconnue.

Le correctif conserve les sources financières de la version précédente. Une copie de sauvegarde secondaire devenue impossible ne bloque plus la lecture des données principales. Une erreur de lecture ou de format ouvre une reprise explicite, sans effacement ni démarrage sur un faux compte vide. Une nouvelle tentative de lecture et un export brut sont disponibles. Les versions et collections invalides restent intactes et ne sont pas remplacées par des valeurs initiales.

Aucun calcul, paiement, historique financier, couleur F4 ou menu métier n’est changé. Les copies déjà présentes sont conservées. La nouvelle saisie épurée reste sur la branche integration/saisie-epuree-historique-20261126 et n’est pas publiée avec ce correctif.

Les captures et recettes sous ce dossier utilisent des profils isolés et des données fictives. Elles ne diagnostiquent pas directement le stockage de l’iPhone de l’utilisateur ; elles reproduisent les modes de blocage et contrôlent la conservation des données. Validation physique iPhone/Safari à confirmer après publication.
