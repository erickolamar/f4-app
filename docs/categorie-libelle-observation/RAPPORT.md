# F4 — Catégorie, libellé et observation facultative

Demande validée : séparer clairement la catégorie du libellé dans la validation. « repas 3000 » donne catégorie Repas et libellé repas ; « repas avec Anita 3000 » garde le libellé complet. La casse des prénoms reste celle saisie.

La catégorie est mise en avant dans la prévisualisation. Le montant garde sa place principale ; le libellé est affiché en 14 px, poids normal et couleur secondaire lisible. Le libellé reste présent même lorsqu’il est identique à la catégorie. Les confirmations particulières de la saisie reprennent cette identité ; les autres parcours conservent leurs actions habituelles.

Une catégorie détectée automatiquement suit les modifications du texte, y compris après la touche de validation du clavier. Ainsi, remplacer « transport 3000 » par « repas 3000 » actualise la catégorie en Repas. Les catégories explicitement choisies dans le formulaire restent respectées.

« Ajouter une observation » ouvre un champ facultatif séparé. Aucun champ supplémentaire n’est imposé à l’ouverture de la saisie. L’observation peut être modifiée ou retirée avant d’enregistrer. Elle est conservée dans le brouillon propre au compte, puis dans les métadonnées de l’opération. Les répétitions la conservent dans leur configuration pendant le diagnostic et la confirmation du plan.

L’observation est consultable à la demande dans l’historique et les options de l’opération. Le journal conserve la métadonnée. Les corrections gardent la catégorie et l’observation avec les liens vers l’ancienne écriture. Une opération composée conserve l’observation du parent sans créer de décaissement supplémentaire.

Les montants, soldes, affectations, avances, économies, diagnostics et règles financières utilisent les commandes existantes. Les anciennes données restent compatibles : tous les champs ajoutés sont facultatifs. Les couleurs F4 et le rendu validé sont conservés.

Vérifications : contrôle TypeScript, recettes financières existantes, tests ciblés sur les libellés simples et détaillés, notes facultatives, brouillons personnel/Mini, prévisions, corrections, composition et paiements partiels. Les empreintes et résultats de cette passe sont conservés ici. Les tests de navigateur utilisent des profils isolés et des données fictives.

La vérification à 320/375/414/480 px et avec texte agrandi ne remplace pas une vérification du clavier réel et de VoiceOver sur iPhone.
