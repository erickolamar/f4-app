# F4 — Bloc 3 : revues, échéances et capital

## Accès et lecture progressive

Rapports → Mon bilan de période. Le solde reconstitué de fin de période est affiché en grand, puis trois intentions : vérifier les opérations et le solde ; apprécier la situation et son impact ; consulter courbes, détails et archives. Jour, semaine, mois et période personnalisée sont disponibles à la demande. Le bilan s’arrête au plus tard à aujourd’hui ; les dates futures restent dans la projection.

Suivi → Historique et journal → Bilans et versions précédentes → Vérifier et valider un bilan ouvre le même parcours. Les anciennes fonctions d’exécution et les rappels sont regroupés dans une étape distincte. Les Mini F4 conservent un bilan propre au projet et ne modifient pas les comptes personnels lors d’une validation.

## Bilan facultatif, justifié et versionné

La vérification explique : solde de départ + entrées − sorties = solde de fin. Les transferts et ajustements figurent parmi les mouvements du solde mais ne deviennent pas de la consommation. Les montants historiques sont explicitement reconstitués depuis le disponible actuel et les mouvements tracés ; aucune valeur bancaire inconnue n’est fabriquée.

La validation exige une confirmation de vérification ; l’observation est facultative. Elle conserve une photographie des opérations, du bilan, de la situation globale au contrôle, des échéances et des courbes. Aucun paiement, revenu ou changement d’ISF n’est produit par cette seule validation. Une correction ultérieure conserve l’ancienne version, la signale à revérifier et permet d’en établir une nouvelle. Un paiement normal ultérieur ne périme pas artificiellement un mois clos. Les détails du diagnostic se déplient par compartiment, catégorie puis échéance.

## Échéances après leur date

- Une charge fixe entièrement non réglée peut devenir un engagement réel unique, avec sa source conservée ; aucun débit de trésorerie n’est inventé. Une échéance partiellement payée conserve son reliquat et demande une vérification.
- Une charge variable entièrement non consommée confirme une économie seulement après son échéance et selon le mode choisi : automatique ou validation. Une saisie tardive depuis + rouvre la décision concernée avant le paiement : l’économie est recalculée sur le véritable reliquat. Corriger ou annuler reste tracé.
- Un besoin non réalisé reste un besoin à gérer ; sa date devient inactive et il ne se répète pas quotidiennement dans la projection. Il reste payable et peut être reprogrammé.
- La date persistante est une option des fréquences compatibles : une même échéance suit les jours sans créer une nouvelle dette par jour. La date initiale et son retard restent consultables.

Les nouvelles règles sont datées depuis la Consultation. Les anciennes charges ne sont pas silencieusement reparamétrées. Budgets et sources de Mini F4 gardent leurs traitements dédiés. Les actions courantes restent prioritaires ; décisions, régularisations, traitements groupés et masquage d’alertes restent disponibles par étapes. Les retards et reports permettent d’expliquer la fiabilité sans compter chaque jour de retard comme une nouvelle promesse.

## Courbes et patrimoine explicables

Courbes distinctes : solde, épargne, capital et consommation. Toucher un point affiche sa date et sa valeur. Le capital additionne l’épargne et les seules valeurs de placements explicitement déclarées hors épargne. Le choix « déjà compris dans l’épargne » évite de compter deux fois un placement. Un constat ne crée pas de trésorerie ni de rendement supposé. Une valeur absente ou devenue insuffisante est signalée à préciser ; la courbe laisse des interruptions au lieu d’inventer des points.

Les cotisations multiples et leur réception séparée des versements futurs sont conservées depuis les blocs précédents. Les comptes, budgets, projections, paiements et corrections utilisent les mêmes registres. Le Focus et les présentations Plan / Historique / Prévision ne sont pas refondus par ce bloc.

## Sauvegarde et contrôles

Bilans, versions, observations, valeurs constatées et décisions d’échéances sont inclus dans l’export et vérifiés à l’import. Les preuves de journal correspondantes sont contrôlées. Le parcours sauvegarder → vérifier le fichier → repartir à zéro → restaurer a été enrichi pour ces nouvelles données. Les versions de stockage inconnues ne sont pas effacées.

Preuves dans docs/bloc3-20261202 : financiers.json (25 scénarios ciblés), regressions-financieres.json (30 suites), mobile/verification.json (10 parcours), restauration-complete-mobile/verification.json, regressions-mobiles.json et construction.json. Les nombres se recoupent ; ils ne sont pas additionnés artificiellement. Données de test fictives dans des profils isolés. Les contrôles mobiles utilisent Edge avec 320/375/414 px et texte 200 % ; ils ne remplacent pas un essai sur iPhone physique ou Safari. Les preuves publiques sont ajoutées après la publication.

## Publication vérifiée

Disponible sur https://f4-jyo-premium.vercel.app/. Source publiée : `10840d8c7b2c6bdf11f6024e3bba7a002378024d`. Les 52 ressources publiques sont accessibles et le programme servi correspond exactement à la construction testée. Les 24 scénarios publics réussissent (10 nouveaux parcours, 8 de cohérence, 6 de démarrage/protection). Les preuves sont conservées dans le même dossier de contrôle.
