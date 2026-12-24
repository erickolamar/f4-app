# Habitude, engagement, besoin (24 déc. 2026)

Règle : ce qui revient (sans fin, ou chaque année) est une habitude ; ce qui est promis à d'autres, une fois ou
sur une durée limitée, est un engagement ; ce qu'on se doit est un besoin. Ambigu : F4 demande.
Code : src/domain/rangement.ts (règle commune) ; contrôle : scripts/recette-rangement.cjs.

Appliquée à : dépenses habituelles, « Ajouter une dépense » (à gérer), barres d'ajout de la Consultation,
saisie composée, Saisir (prévisions seulement).

Inchangé : opérations réelles, mini-projets, listes de dépenses, origine imprévue, ancienne fiche de budget,
données déjà enregistrées.

## Cohérence (24 déc.)

- Listes, lots, Saisir, Plan (y compris « origine imprévue ») et mini-projets : une dépense ponctuelle prévue devient un besoin ou un engagement.
- Sans question possible (listes, lots, saisie au pavé) : besoin, sauf remboursement, cadeau, cotisation, dette, tontine, don → engagement.
- Mini-projet : une dépense étalée donne une ligne par date.
- La catégorie est conservée sur l'engagement et le besoin.
- Mes dépenses habituelles : une ligne « + engagements et besoins » sous les totaux.
- La commande `planifier` sans `rangement` garde son ancien effet (compatibilité) ; les écrans passent le rangement.
- Les prévisions déjà enregistrées ne sont pas déplacées.
