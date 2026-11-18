# F4 — Résultats et confort mobile

Branche de travail : evolution/resultats-mobile. Le ZIP fourni et JYO Lecture restent intacts.

Cette version réunit les Mini-F4 liées et indépendantes déjà validées, le cadre mobile compact et les résultats financiers communs. Les cinq entrées de navigation et les fenêtres existantes sont conservées.

## Utilisation

- Plan : toucher Solde, Prévu, Payé ou Reste pour expliquer les montants et retrouver les échéances. Les paiements partiels, le report et la confirmation d’un reste non dû sont distincts.
- Consultation, Entrées : « Enregistrer une entrée reçue » augmente le disponible et rapproche l’occurrence attendue. Une entrée simplement déclarée reste une prévision.
- Suivi et Rapports : choisir un horizon de 1 / 3 / 6 mois ou une date personnalisée. L’horizon choisi est repris dans Focus.
- Imprévus : une période déclarée complète permet des scénarios hypothétiques si au moins 28 jours et 4 événements sont disponibles. Les hypothèses ne deviennent jamais des écritures réelles.
- Mes programmes : les espaces liés et indépendants gardent leur consultation, diagnostic, ajustement, suivi et rapports. Une restitution constitue une entrée réellement reçue dans F4, une seule fois.

## Préservation des données

La clé de stockage reste miniF4-storage-v2. Une copie locale miniF4-before-resultats-v1 est conservée avant évolution. Les données personnelles restent sur leur origine de navigateur ; aucun jeu de recette ne peuple une installation normale. La publication principale conserve son adresse.

## Calculs et règles

La formule ISF du moteur existant reste inchangée. Les résultats distinguent couverture selon le plan, fragilité et historique insuffisant. Une rupture prime sur un bon ISF. En l’absence d’un prochain revenu certain, le court terme est explicitement projeté sur 92 jours. La santé utilise l’horizon choisi, avec un plafond technique de 731 jours annoncé dans les détails.

Les économies sont uniquement des restes explicitement confirmés non dus. Un report ou un impayé ne crée pas d’économie. Les versements réels et paiements sont atomiques, rejouables sans doublon et corrigés par trace contraire. Les échéanciers à date commune sont cumulés. Les anciennes validations sont rapprochées sans les effacer.

Une décision est signalée avant écriture si elle change l’appréciation, avance une rupture, divise par deux une marge positive ou aggrave un manque de plus de 20 %. Les hypothèses d’imprévu sont distinguées des flux certains ; le scénario prudent majore explicitement de 50 % les montants de la séquence historique.

## Vérification

npm run typecheck
npm run recette
npm run recette:programmes
npm run recette:contextes
npm run recette:resultats
npm run build:web
npm run verify:migration

Les preuves sont sous docs/resultats, docs/contextes et docs/passe1. Les tests utilisent des données isolées. Les largeurs 320, 375 et 414 px et le texte doublé sont contrôlés en navigateur. Ces contrôles ne remplacent pas un essai sur iPhone/Safari réel.
