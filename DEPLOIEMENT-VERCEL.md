# Mise en ligne de F4 sur Vercel

## Avant
1. Dans F4 en ligne, faire une sauvegarde des données.
2. Utiliser le projet Vercel **existant** `f4-jyo-premium`. Les données sont gardées dans le navigateur, liées à l'adresse : une autre adresse démarre avec un F4 vide.

## Réglages (Vercel > projet > Settings)
- Git : relier le dépôt `erickolamar/f4-app`, branche de production `main`.
- Build and Deployment : préréglage « Other » ; ne rien surcharger, `vercel.json` fournit les commandes.
- Node.js : 22.x.
- Variables d'environnement : aucune. Ne pas définir `EXPO_PUBLIC_F4_CONNECT_TRIAL` (elle active un mode d'essai avec un solde fictif).

## Après le déploiement
- Ouvrir le site sur téléphone : entrée, consultation, diagnostic, feuille de route.
- Vérifier que les anciennes données sont toujours là.
- En cas de problème : Deployments > ancienne version > Promote to Production.

## Connect
`api/connect.js` relaie vers un serveur d'essai externe (`f4-connect-invitation.clark-banaken.chatgpt.site`) et n'accepte que l'adresse `f4-jyo-premium.vercel.app`. Ailleurs, Connect reste masqué. À remplacer par un serveur à vous avant de vendre.
