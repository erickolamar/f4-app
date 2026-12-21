# F4 Connect · version de travail web

Ouvrir le logo F4, puis **F4 Connect**, ou passer par **Mes programmes**. Sans association, aucun appel Connect n’est effectué. Les comptes et les données de test ne sont pas installés dans l’application.

## Utilisation locale

Avec Node 24 et les dépendances du projet, lancer `npm run build:connect` puis `npm run serve:connect`. Ouvrir http://127.0.0.1:18124 dans deux profils de navigateur séparés. Une fenêtre privée distincte convient pour le second profil. Chaque profil possède son propre stockage F4. Utiliser des données de test.

1. Créer un compte Connect dans chaque profil. Le nom est visible et l’identifiant unique permet d’inviter la bonne personne. Le profil en haut à droite rappelle cet identifiant.
2. Inviter le second identifiant dans Connexions. Accepter sur le second profil. La connexion ne donne aucun accès aux soldes privés.
3. Dans Espaces, créer un foyer, un projet partagé ou un mandat. Donner un nom, indiquer une première échéance et sélectionner le partenaire. Les droits se règlent dans Accès et partage.
4. Après acceptation, enregistrer une contribution. Le bénéficiaire confirme uniquement après réception effective. Activité permet de traiter, annuler ou refuser une demande.
5. Ouvrir l’espace pour suivre les échéances, enregistrer une entrée ou un paiement partiel, reporter le reliquat et consulter le bilan. Pour un mandat, le gestionnaire termine la mission et le financeur confirme le retour du reliquat.

## Fonctionnement et limites

- Ce service journalise des mouvements déclarés. Il ne déclenche aucun transfert bancaire. Les déclarations d’envoi en attente réduisent le disponible Connect et apparaissent dans la projection personnelle. Elles ne bloquent pas les paiements effectués ailleurs dans F4.
- Chaque compte personnel reste local. Le serveur connaît les identifiants, les liens, les espaces partagés et les mouvements déclarés dans Connect. Il ne reçoit ni le solde personnel ni les opérations privées. Le contrôle du disponible privé est donc local.
- La première association conserve le solde existant, sans réappliquer les confirmations antérieures. Pour déplacer tout le F4 sur un nouvel appareil, restaurer la sauvegarde personnelle avant de se reconnecter. Une reconnexion seule ne transfère pas les données personnelles. Utiliser un profil de navigateur par personne.
- La confirmation actualise le journal, le compte de gestion par défaut, l’historique et les indicateurs. Un identifiant commun évite la double comptabilisation. Les paiements du foyer ou du mandataire restent à la charge de la caisse concernée. La projection et l’ISF communs réutilisent le moteur Mini F4 et sa limite de 731 jours.
- Les changements sont récupérés au retour dans la fenêtre, toutes les 15 secondes au premier plan et à la demande depuis Activité. Une session dure 24 heures. En cas de coupure, consulter Activité avant de répéter un envoi.
- Le périmètre de cette version est celui de la maquette à deux participants par espace. Un compte peut avoir plusieurs connexions et plusieurs espaces. Les échéances partagées sont datées et ajoutées individuellement. Une contribution mensuelle peut être enregistrée chaque mois. Il n’y a pas de virement automatique.
- La base SQLite se trouve dans `.connect/f4.sqlite`, hors des fichiers publics. Elle est distincte des sauvegardes personnelles. Les tests utilisent des fichiers séparés dans `.recette` ou une base en mémoire.

## Vérifications et hébergement

Exécuter `npm run typecheck`, `npm run recette:connect`, puis `npm run recette:connect:web` une fois la construction terminée. Le test mobile utilise Edge et le Playwright du poste. Il crée trois sessions isolées et ne touche pas aux données du navigateur habituel.

Cette version ne publie rien. Une mise en ligne nécessite un service Node 24 avec stockage persistant, un accès HTTPS de même origine à `/api/connect`, une valeur exacte de `F4_ORIGIN`, des sauvegardes de la base et des contrôles d’exploitation. Le serveur de développement écoute uniquement sur la boucle locale par défaut. Un export statique Vercel seul ne conserve pas une base SQLite. Avant une ouverture à d’autres utilisateurs, prévoir la récupération de compte, une stratégie de limitation des tentatives adaptée au proxy et une vérification depuis deux appareils réels.
