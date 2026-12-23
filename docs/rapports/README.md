# Fenêtre Rapports

Branche `evolution/fenetre-suivi`, à la suite de la fenêtre Suivi. Non publiée.

## Ce qui change
- Trois vues au choix : La bascule (par défaut), Les réservoirs, Le temps gagné. Le choix est gardé sur l’appareil (clé `f4-rapport-vue`), hors des données financières et des sauvegardes.
- L’icône dossier regroupe les sept anciens accès sur deux colonnes.

## Nouveaux indicateurs, en lecture seule
`src/domain/richesse.ts`. Rien n’est enregistré ; l’ISF et la projection gardent leurs formules.
- Richesse nette = disponible + épargne + placements constatés + votre argent dans les projets − dettes restantes.
- Passé : reconstitué en remontant les écritures, sur six mois au plus. L’explication de la variation tombe toujours juste ; ce qui ne s’explique pas apparaît en « Ajustements et autres ».
- Futur : série jour par jour du moteur existant, sans rendement supposé. Épargner, placer, alimenter un projet, rembourser ou emprunter ne change pas la richesse.
- Imprévus habituels : scénario central si la période est déclarée complète, sinon constat signalé comme tel, à partir de 28 jours de suivi et de 4 imprévus. En dessous, rien n’est affiché.
- Jours d’avance = (disponible + épargne mobilisable) ÷ dépense quotidienne moyenne, à partir de 28 jours.

## Limites
- Un placement sans valeur constatée n’est pas compté : l’écran le signale « À préciser ».
- Une dette ajoutée sans trace au journal est considérée comme présente depuis le début de la période.

## Recette
`npm run recette:richesse` : 12 contrôles.

## Retour arrière
`git revert` du commit. Aucune donnée à restaurer.
