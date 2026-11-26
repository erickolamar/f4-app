# F4 — Historique et projection

Deux fenêtres reconstruites à partir des images fournies, dans le socle de fenêtres JYO existant et avec les couleurs F4.

- Historique : groupes de dates, icônes vectorielles, montant signé et solde réellement enregistré lorsqu’il existe. Liste chronologique, filtres Jour/Mois/Période et options discrètes. Les corrections, justifications, observations, catégories, états, journal et accès Mini F4 restent disponibles.
- Projection : mouvements du moteur de diagnostic actuel, variation du jour, solde de fin de journée et solde après chaque mouvement rapproché. Vues Jour/Semaine/Mois/Période, détails au clic, composition, hypothèses, échéances payées, ajustements et archives conservés.
- Chaque opération occupe exactement deux lignes : libellé et montant ; précision et solde. Les textes longs sont abrégés dans la liste et accessibles dans le détail.
- Dépenses blanches, entrées vertes, rouge réservé aux soldes négatifs. Les filtres et fonctions avancées restent à la demande.
- Fenêtres immersives : une seule fermeture, pas de cadre superposé, zones sûres du socle JYO et défilement interne.

## Sémantique des valeurs

Le montant d’un bandeau historique représente la variation connue du solde pour les opérations filtrées de cette date, et non un solde de clôture reconstitué. Une ancienne déclaration sans preuve de mouvement ne fabrique aucun ancien solde. Les montants à prévoir ne débitent pas le compte. Les soldes enregistrés lors d’une écriture rétrodatée restent ceux de l’enregistrement ; la date de l’opération ne les transforme pas en ancien solde bancaire.

La projection utilise les soldes journaliers du diagnostic F4, avec ses entrées certaines, paiements restants, engagements, besoins, épargne, placements et mouvements de programmes. Les lignes suivent l’ordre du moteur, sans inventer d’horaire. Leur solde intermédiaire n’est affiché que si leur somme explique exactement le solde du jour. Le filtrage visuel ne modifie ni l’horizon du diagnostic ni les données.

## Vérification

379 contrôles financiers et 300 comparaisons à la référence. Recette navigateur ciblée : historique/correction, projection/échéance, filtres, journal, largeurs 320/375/414/480 et texte agrandi à 200 %. Contrôle de la disposition sur deux lignes et de la couleur blanche des dépenses. Régression des cartes rapides de dépense et d’entrée. Les résultats exacts, captures et empreintes de construction sont joints dans ce dossier.

La validation sur appareil iPhone/Safari physique n’est pas certifiée par ces tests de navigateur simulé.

Publication : https://f4-jyo-premium.vercel.app/
