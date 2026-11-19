# Explication progressive et plans d’ajustement F4
Branche de travail : evolution/explication-ajustement-progressifs.
État : publié et vérifié en ligne.

## Parcours des valeurs
- ISF → dépenses / entrées / épargne / placements → rubriques → catégories → postes → dates.
- Regroupements calculés à partir des mouvements datés du moteur ; aucun lissage quotidien artificiel.
- Les postes et groupes redondants sont retirés.
- Jour / semaine / mois / période : filtres de consultation, distincts de l’horizon global de l’ISF.
- Retour et défilement conservés pendant les allers-retours entre explication, opérations et simulation.
- Les opérations réelles restent dans les fenêtres F4 existantes.
- Les financements des programmes restent distincts des dépenses de consommation.
- Les anciennes fenêtres et le menu fixé restent conservés.

## Plans d’ajustement
- Départ daté avec contexte, objectif, période et situation financière de référence.
- Essais cumulés, conservés après rechargement.
- Simulation explicite avant toute modification des prévisions.
- Ajustement d’une échéance ou des échéances sans paiement d’une charge sur la période.
- Les réceptions et paiements existants ne sont pas réécrits ; leurs corrections restent dans leurs fenêtres dédiées.
- Les reports utilisent les règles financières existantes et ne deviennent pas des économies.
- Les modifications d’entrées restent des prévisions, sans crédit artificiel du solde.
- Les règles d’épargne et de placement ne modifient pas l’épargne déjà constituée.
- Une modification des finances, de la période ou du jour impose de réactualiser la comparaison avant confirmation.
- Possibilité de terminer sans appliquer, avec conservation d’un rapport.

## Rapport final
- Comparaison de l’ISF, des jours négatifs, du premier risque, du manque, des soldes minimum et final.
- Jours difficiles supprimés et nouveaux.
- Économies envisagées distinctes des économies réalisées.
- Minimum du scénario prudent lorsque l’historique permet ce calcul.
- Détail des décisions, raisons et dates.
- Rapport et prévisions confirmées ensemble ; aucune double application.
- Archives compactes des compositions avant / après, consultables sans recalcul sur les finances actuelles.
- Accès aux plans et rapports depuis Focus, Rapports et les rapports de chaque mini F4.
- Les raccourcis et le parcours guidé rejoignent ce même plan et son rapport.

## Préservation
- Clé de données existante conservée.
- Copie locale miniF4-before-exploration-v1 avant la première écriture.
- Formule ISF et moteurs financiers historiques conservés.
- JYO Lecture et l’archive F4 d’origine ne sont pas modifiés.
- Aucun chiffre des recettes n’est injecté dans l’application publiée.

## Vérification prévue
- Contrôle TypeScript et construction du site.
- 151 contrôles financiers existants et 26 nouveaux contrôles.
- 300 comparaisons avec la référence du moteur.
- Parcours navigateur : descente, filtres, opérations, essais cumulés, reprise, confirmation, historique, mini F4 et petits écrans.
- Parcours guidé complet jusqu’au rapport.
- Contrôle des fichiers effectivement publiés.
- La validation Safari / iPhone physique reste distincte des tests sur ordinateur.

## Résultats observés
- 177 contrôles financiers réussis : 151 existants et 26 nouveaux.
- 300 comparaisons financières sans écart.
- 13 parcours et contrôles d’interface réussis (mobile et ordinateur).
- Parcours guidé complet réussi jusqu’à la confirmation et au rapport.
- Construction et vérification des 7 sources JYO originales réussies.
- Les captures utilisent uniquement des données de recette isolées.
- En cas d’origine ambiguë, aucun poste n’est choisi au hasard pour une modification.

- Sortie par la croix du rapport confirmé : parcours terminé correctement, rapport conservé.
- Dernière construction : acf49b98370b76b06dc8695ffa9f174e7397649270873cd99244198667e0f85f

## Publication vérifiée
- Lien : https://f4-jyo-premium.vercel.app/
- Source publiée : 36648725cc3229fc9f81a43556f3fbdd3b6b3f66
- Déploiement : dpl_7ALXSwdmz1npS1o1sKR4tky4YLFx
- Empreinte publiée : acf49b98370b76b06dc8695ffa9f174e7397649270873cd99244198667e0f85f
- Vérification : 2026-11-19T07:28:23.844Z
- Application, styles et police publiés identiques aux fichiers testés.
- Explication progressive, filtre, simulation sans application et rapport final vérifiés en ligne.
- Aucune erreur navigateur relevée.
- Safari sur iPhone physique reste à confirmer.
