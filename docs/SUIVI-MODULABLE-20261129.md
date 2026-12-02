# F4 — suite validée le 29 novembre 2026

## État courant — 2 décembre 2026

Blocs 1 et 2 : **100 % publiés**. Bloc 3 : **100 % publié et vérifié**. Le détail actuel est dans [BLOC3-REVUES-PERIODIQUES-20261202.md](BLOC3-REVUES-PERIODIQUES-20261202.md). Les états et pourcentages plus bas sont conservés comme historique des passes antérieures.

La version finale passe les types, la construction web, 30 suites financières, 10 nouveaux parcours mobiles et 7 suites de régression mobile (52 scénarios, dont la sauvegarde/restauration enrichie). Chiffres de contrôle se recoupant. Les preuves sont dans docs/bloc3-20261202 ; la publication et ses preuves publiques sont maintenant vérifiées.


## Bloc 1 — terminer la passe en attente
Publié : commit `13ac084`, sur https://f4-jyo-premium.vercel.app/. Corrections financières et transferts épargne, ISF du plan, saisie k/M et calculs, dates pratiques et règles mensuelles guidées, retour de cotisation sans arrêt des versements futurs, montants animés du Focus et du Plan.

Le code public est identique à la construction contrôlée. Les sept scénarios mobiles du bloc 1 passent aussi sur le site public. ZIP vérifié : `../f4-bloc1-13ac084-2026-11-29.zip`. Les tests de navigateur ne constituent pas un essai sur un iPhone physique.

## Bloc 2 — comptes et budgets optionnels
Plusieurs comptes de gestion/épargne, sélection des soldes inclus, compte par défaut et remplacement ponctuel, transferts et rapprochement tracés. Migration explicite, historique ancien non affecté à une banque inventée.

Budget = enveloppe de période, fréquence = calendrier d'utilisation. Solde seul ou suivi des occurrences. Exceptions/exclusions et marge facultative ; prévisualiser avant validation. Ne pas créer une dette par occurrence ni confirmer une économie avant clôture. Analyse aussi des dépenses hors budget, sans leur inventer une enveloppe.

## Bloc 3 — revues de période et échéances
Revue facultative jour/semaine/mois : rapprocher le solde, gérer les restes, apprécier la situation globale. Rapports versionnés ; modification historique = rapport à revérifier. Fixes dus conservés sans doublon, variables non consommées à confirmer, besoins à replanifier, date persistante sans clonage. Cotisations multiples avec réception indépendante des versements restant dus. Courbes de cash et capital réellement constitué.

## Invariants
Action courante d'abord ; options et explications à la demande ; au plus trois groupes principaux par étape. Bleu/or F4 et reliefs existants. Historique et Prévision conservent leur présentation à deux lignes. Modifications de planning futures via consultation et diagnostic. Mini F4 isolées. Aucune donnée fictive ni revenu créé par transfert interne.

Les pourcentages annoncés décrivent du travail vérifié, jamais une publication supposée.

## Avancement local après publication du bloc 1
Estimations actualisées le 30 novembre : bloc 1 **100 %**, bloc 2 **100 % publié**, bloc 3 **5 %**. La version publique inclut les comptes multiples et les budgets.

La branche `integration/suivi-modulable-20261129` reprend la publication et conserve le travail suivant :

- Correction et annulation sur le compte d'origine, même depuis exclu ; pas de crédit fictif du solde inclus. Montant de l'opération et effet sur le solde suivis séparément, contre-écritures conservées.
- Même affectation datée dans les formulaires, l'écriture et la projection ; compte par défaut facultatif dans charges, engagements, besoins et entrées ; remplacement ponctuel dans paiement/réception et correction historique.
- Les prévisions ponctuelles et répétitions créées dans `+` conservent également le compte choisi ; elles ne créent aucun mouvement réel de trésorerie.
- Virements internes et changements de périmètre distingués des revenus et de la consommation. Transfert épargne depuis/vers un compte exclu sans mouvement fictif du solde suivi. Compte de gestion négatif possible, épargne négative refusée.
- Sauvegarde : vérification des totaux et des références de comptes, effets de corrections incohérents refusés.
- Budget optionnel raccordé dans la Consultation, le Plan, la saisie, les échéances, la projection, l'ISF et les écarts. Enveloppe semaine/mois/période ; fréquence réservée aux utilisations ; solde seul ou suivi des occurrences, exceptions/exclusions et marge distincte. Les dépenses ordinaires restent ordinaires tant que le mode budget n'est pas choisi.
- Une fiche d'enveloppe montre son solde et l'action courante. Le rythme, la marge, les paiements et les réglages sont accessibles ensuite. La modification rejoint la Consultation puis le diagnostic, sans paiement pendant la préparation. Les étapes suivantes de la consultation ne rouvrent plus la dépense ciblée.
- Paiement budgétaire unique dans le registre commun : pas de dette quotidienne, d'avance automatique ni d'économie anticipée. La saisie propose l'enveloppe entière, y compris si elle est épuisée ; elle ne confond pas son solde avec une fraction journalière. Une alerte précède un dépassement du plafond.
- Clôture automatique ou vérifiée selon le choix : journal et versions conservés, aucun crédit de trésorerie. Une correction ou un paiement tardif invalide l'économie et demande une nouvelle vérification. Import/export conservent les enveloppes, affectations de paiements et bilans.
- Les paiements ordinaires d'une enveloppe ne changent ni sa base d'ISF ni le solde final projeté. Les sommes sont arrondies au centime à chaque cumul de projection pour éviter un faux écart flottant.
- Mobilisations d'épargne : comptes source et destinataire conservés avec la prévision ; réserve suivie par compte, capacité réelle dans la projection, aucune utilisation silencieuse d'une autre épargne. Le choix de comptes est une option du parcours de solution. Les anciennes mobilisations non affectées restent dans l'épargne existante à répartir, pas dans une banque inventée.
- La réception débite le compte d'épargne prévu et crédite la destination. Une correction/annulation conserve les sources réelles même après changement du compte par défaut ; la source peut être corrigée explicitement. Transferts et retraits ne contournent pas une mobilisation réservée. L'import vérifie les références de comptes d'épargne.
- Correction d'un paiement ou d'une réception : montant et date d'abord ; motif, effet et confirmation ensuite ; libellé, rapprochement et source d'épargne dans des étapes facultatives. Même feuille visuelle avec icône que les autres parcours guidés.
- La clôture d'un budget avec comptes actifs conserve les paiements et l'épargne. Un patch partiel sans changement de trésorerie ne remet plus ces collections à `undefined`.
- Avec plusieurs comptes, l'action d'actualisation du solde dirige vers leur liste avant le rapprochement : aucune affectation tacite au compte par défaut. L'ancien rapprochement global refuse une ligne de budget avant toute écriture ; son paiement s'enregistre depuis `+` ou la fiche, puis le solde peut être rapproché. Le rapprochement par compte propose maintenant la qualification détaillée et conserve le reliquat, sans second débit lors d’une explication ultérieure.
- Dans la Consultation, le montant d'une enveloppe garde le libellé « Budget hebdomadaire / mensuel / de la période », même avec des tranches d'utilisation. Il n'est plus présenté comme un montant quotidien.

## État final du bloc 2 avant publication
Les quatre points restants ont été traités : calendriers utilisés et conversions avec avances vérifiés ; restauration complète contrôlée ; transferts déjà constatés dans deux comptes reliés explicitement ; derniers formulaires Mini et progrès financiers organisés par étapes. La publication et sa vérification publique sont réussies (preuve en fin de document). Les sections suivantes conservent la chronologie des passes précédentes.

## Bloc 3 à réaliser
Revues périodiques validables et rapports versionnés, intégration des bilans de budget à ces revues, retards fixes/variables/besoins et dates persistantes, fiabilité des échéances, courbes du solde et du capital constitué. La clôture budget fonctionne déjà séparément ; aucun rapport périodique complet nouveau n'est annoncé comme terminé.

## Preuves
La passe courante réussit : 28 scénarios d'intégration budget, 18 contrôles du modèle, 35 scénarios comptes, 15 scénarios épargne par compte, 326 contrôles de cohérence et 22 suites de régression (nombres se recoupant), vérification des types et construction web. Sept parcours budget vérifient le Plan, le paiement, la saisie, le dépassement avant écriture, la Consultation jusqu'à la confirmation, la clôture automatique, les largeurs 320/375/414 et le texte doublé, ainsi que le refus d'un faux règlement de budget depuis l'ancien rapprochement. Onze parcours comptes vérifient aussi la réception corrigée par étapes, le changement explicite d'épargne, une mobilisation préparée puis confirmée sans transfert réel et l'actualisation du solde ventilé. Les sept scénarios du bloc 1 sont également revérifiés en local dans `bloc1-regression/verification.json` ; ses preuves publiques originales restent distinctes. Pas d'essai sur téléphone physique annoncé.

`docs/suivi-modulable-20261129/comptes-financiers.json`, `budgets-preparation.json`, `budgets-integration.json`, `epargne-comptes.json`, `regressions-epargne-comptes.json`, `budgets-mobile/verification.json`, `navigateur/verification.json`. Les recettes utilisent des données fictives isolées ; les contrôles de cohérence communs restent dans `docs/coherence-20261129/financiers.json`. Les nombres de tests se recoupent et ne sont pas additionnés en un total global.

## Étape : rapprochements détaillés par compte

- Parcours en trois intentions : constater le solde actuel, expliquer les faits retrouvés, vérifier l’impact avant une seule validation atomique. Libellé et montant d’abord ; date, prévision, sens et contrepartie à la demande. Surfaces dégradées F4, icônes, montant animé et pied d’action accessible.
- Une dépense ou entrée manquante utilise le registre financier commun, y compris le budget, le paiement partiel, l’exception et l’avance. Une correction explicite de relevé ne fabrique ni consommation ni revenu. Le dépassement d’un budget est annoncé avant confirmation.
- Un reliquat signé reste lié au constat et au compte. Expliquer plus tard conserve le solde actuel, y compris après d’autres paiements : aucun second débit/crédit. Les transferts et retraits d’épargne retrouvés conservent leur contrepartie sans réémettre le mouvement déjà constaté.
- Le journal, l’historique à deux lignes et les versions donnent accès au même bilan. Les opérations déjà comprises dans le solde sont signalées ; l’ajustement comptable du constat n’est pas additionné une seconde fois à la consommation analytique.
- Corriger une opération liée conserve les anciennes versions et marque le bilan à revérifier. Une nouvelle observation réelle peut le remplacer ; un ancien reliquat n’est alors pas présenté comme un second écart courant.
- Import/export contrôlent les versions, montants, références et preuves financières. Les rapports périmés restent restaurables avec leur état à revérifier. Les lots invalides et les doublons n’écrivent rien.

Preuves : 25 scénarios financiers dans `rapprochements-financiers.json`, 23 suites dont ces nouveaux tests dans `regressions-rapprochements.json` (comptages recoupés), neuf parcours mobiles dans `rapprochements-mobile/verification.json`. Contrôles aux largeurs 320/375/414 et texte doublé, inspection des captures ; pas de téléphone physique testé. La passe reste locale et n’est pas une nouvelle publication.

## Étape vérifiée : réception des retours par compte

Le code ajoute le choix du compte de réception (gestion ou épargne), un aperçu avant validation, le maintien des cotisations futures et la trace d’un retour reçu directement en épargne sans crédit fictif du disponible. Le journal rend le compte lisible ; l’import vérifie sa référence. La fiche utilise la date réelle après réception, y compris en avance sur la date prévue. Une seule cotisation ne sert plus à inventer le total des versements pour une estimation de gain.

Sept scénarios financiers et les régressions ciblées passent dans `retours-comptes.json` et `regressions-retours.json`. Vérification des types et construction web réussies. Cinq parcours mobiles passent sur la construction finale : réception sur OM ou sur Coffre, cotisations maintenues, date réelle en cas d’avance, fermeture sans écriture, compte lisible au journal, absence de gain sans total de versements connu, soldes négatifs en couleur d’alerte, largeurs 320/375/414 et texte doublé sans couper un groupe de chiffres. Les neuf parcours de rapprochement ont été revérifiés sur la même construction. Captures inspectées ; aucun essai sur téléphone physique annoncé.

La passe est conservée localement, sans nouvelle publication. Estimations : bloc 1 **100 % publié**, bloc 2 **80 % local**, bloc 3 **5 %**. Le manque d’espace a été résolu suffisamment pour terminer ces contrôles ; les chiffres des recettes sont des données fictives isolées.

## Étape vérifiée le 30 novembre : comptes et parcours Mini F4

- Financement personnel, affectation de la ligne F4, restitution et clôture utilisent le registre de comptes commun. Une prévision conserve le compte choisi sans débit réel ; la confirmation peut le remplacer ponctuellement. Les fonds internes et apports externes ne créent aucun mouvement bancaire personnel.
- Montant et compte d'abord, vérification ensuite ; date, certitude, type de financement et historique à la demande. Les réserves restent des réserves. Les surfaces dégradées, icônes et montants animés réutilisent les composants existants. La correction sépare montant/date, précisions facultatives puis confirmation.
- Une correction restitue le compte d'origine, même depuis exclu, sans crédit fictif du solde inclus. L'historique personnel ouvre la bonne opération Mini. Libellé humain et date réelle de régularisation remplacent le titre technique et la date de journalisation pour les nouvelles traces. Anciennes écritures et bilans conservés.
- Le mode et le financement composés sont validés atomiquement ; un échec n'enregistre pas un changement de mode isolé. L'aperçu ne modifie rien et doit être revérifié si les données ou le jour changent. Un compte négatif est signalé séparément de la situation globale.

Preuves : 24 scénarios financiers ciblés, 25 suites financières de régression (comptages recoupés), vérification des types et export web. Sur la même construction finale : neuf parcours Mini F4, cinq retours de cotisation et huit contrôles de cohérence. Largeurs 320/375/414 et texte 200 % vérifiés ; captures inspectées. Les polices externes facultatives sont bloquées dans la recette Mini pour rester locale ; les icônes locales sont chargées. Aucun essai sur téléphone physique.

Rapports : `mini-comptes-financiers.json`, `regressions-mini-comptes.json`, `mini-comptes-mobile/verification.json` et `mini-comptes-validation-finale.json` dans ce dossier de preuves. Bloc 2 **84 % local**, bloc 3 **5 %** ; aucune nouvelle publication ni version finale du bloc 2 annoncée.

## Corrections ciblées des projections Mini — 30 novembre

L'audit a reproduit des omissions, puis contrôlé leur correction : dépenses et entrées personnelles explicitement prévues dans une Mini indépendante, restitutions prévues vers F4 et leurs comptes, financement implicite lié à la date de sa source. Le projet indépendant ne reçoit toujours aucun financement personnel implicite. Les restitutions certaines diminuent ses fonds projetés et peuvent révéler un jour difficile ; les montants incertains restent hors couverture.

Les détails du diagnostic portent désormais leur mouvement d'origine. Le sens, le compte et l'explication restent identiques même pour une prévision passée non confirmée, reportée au début de l'analyse. Dans le projet, les ressources sont nettes des restitutions prévues : elles ne sont pas déduites une seconde fois comme consommation. Confirmer une restitution prévue conserve l'ISF et le solde final projeté. Annuler une opération personnelle de Mini exclut ses contre-écritures de la base ISF, tout en préservant leur historique.

Les anciens essais impliquant une Mini doivent être recalculés avant application après changement du moteur. Les rapports historiques figés ne sont pas réécrits.

Preuves : 12 scénarios complémentaires dans `mini-projections-financiers.json`, 26 suites de régression dans `regressions-mini-projections.json` (comptages recoupés), types et export web réussis. Même construction finale : dix parcours Mini et huit contrôles de cohérence du Focus/transferts/historique ; `mini-projections-validation-finale.json` conserve les rapports et l'empreinte de cette construction. Captures locales fictives inspectées, pas de test sur téléphone physique.

**86 % pour le bloc 2, local uniquement.** L'analyse budget/hors budget, les bilans antérieurs, les calendriers complexes, les rapprochements croisés, la revue complète de restauration et l'inventaire ergonomique restent requis avant publication. La revue de capacité des restitutions promises reste à compléter ; le diagnostic Mini signale déjà les fonds insuffisants, mais la propagation de cette réserve dans la lecture personnelle doit être contrôlée. Le bloc 3 demeure à **5 %**.

## Capacité des restitutions promises — 30 novembre

Le diagnostic personnel reste conditionnel si les fonds projetés ne couvrent pas une restitution certaine. La promesse, son montant et sa date restent visibles : le contrôle ne crée ni nouveau déficit de trésorerie ni écriture réelle. Le Focus affiche « Retour de projet à vérifier », qualifie l’Horizon et ouvre directement les financements du projet. Un vrai déficit personnel conserve la priorité.

Le contrôle suit chronologiquement les fonds internes, dépenses, entrées certaines et restitutions successives. Une réserve personnelle non transférée ne devient pas un fonds détenu ; une entrée tardive ne couvre pas une restitution antérieure. Les retours incertains et hors horizon restent exclus de cette vérification.

Preuves : 21 scénarios de projection/capacité, 26 suites financières, types et export web ; onze parcours Mini et huit contrôles de cohérence sur la même construction, captures inspectées. `restitutions-capacite-validation.json` conserve cette preuve. Le refus d’une réception sans fonds ne modifie ni la promesse ni aucun solde. Pas de téléphone physique testé. Bloc 2 **87 % local**, sans nouvelle publication. L’analyse des dépenses est la prochaine étape.

## Analyse des dépenses et anciens bilans — 30 novembre

Accès : **Suivi → Historique et journal → Analyser mes dépenses**. Consommation constatée en grand, trois postes par page, filtre semaine/mois/période discret. Les fenêtres reprennent les surfaces dégradées, icônes, feuilles JYO et montants animés existants. Rythme, écarts, économies, qualité des données et archives se consultent à la demande. La fiche courante reste le passage pour payer ou corriger ; la simulation n’est pas proposée en premier.

La consommation reprend la date réelle des opérations du registre commun. Le rythme explique séparément les échéances auxquelles elles sont affectées. Une avance ne se duplique pas ; les homonymes gardent leurs identifiants ; les transferts ne deviennent pas des achats et les imprévus ne créent pas de charges. Les obligations non réglées ne deviennent pas des économies. Les estimations sont présentées comme telles, sans modifier la projection principale ni créer une dette quotidienne.

Chaque enveloppe conserve ses propres dates et son plafond complet, même dans une analyse hebdomadaire. Les paiements tardifs ou anticipés restent reliés à leur vraie enveloppe. Les clôtures antérieures demeurent consultables après retrait du poste, sans recréer sa règle ; une correction invalide l’économie jusqu’à revalidation tout en conservant l’ancienne version. Une fiche retirée dirige vers ses opérations plutôt que vers un poste actif inventé. Les économies sont datées à leur confirmation.

Contrôles : **18 scénarios financiers nouveaux**, **27 suites financières** (comptages recoupés), types et construction web. Même construction finale : **8 parcours d’analyse**, **7 budgets**, **11 Mini F4**, **8 cohérence Focus/transferts/historique**. Largeurs 320/375/414 et texte 200 % ; les mots et montants s’empilent quand nécessaire, captures inspectées. Pas de téléphone physique testé. `analyse-depenses-validation-finale.json` conserve les rapports et l’empreinte de cette construction.

Bloc 1 **100 % publié**, bloc 2 **91 % local**, bloc 3 **5 %**. Aucune nouvelle publication.

## Finalisation du bloc 2 — 30 novembre

- Un transfert déjà compris dans deux constats se relie après choix explicite de la contrepartie : aucun nouveau débit/crédit. Les deux reliquats et leurs versions évoluent atomiquement, le journal garde les deux preuves et l’historique une seule opération neutre. Sans correspondance vérifiée, la protection contre une seconde écriture reste active. Les mobilisations d’épargne planifiées ont leur propre parcours de réception : ce lien ne crée pas une réception de prévision implicite.
- Calendriers : changement semaine/mois à la période suivante, usages et exclusions futurs, conversion après les dates couvertes par des avances. Les enveloppes utilisées, paiements et anciennes règles restent conservés. Les configurations ambiguës sont refusées avant écriture.
- Sauvegarde/restauration : comptes, calendriers, bilans invalidés et contre-écritures vérifiés. Le navigateur télécharge puis relit réellement le fichier avant la remise à zéro ; une copie de secours locale est conservée. La restauration retrouve les mêmes collections et comptes sans fusion ni mouvement financier inventé.
- Ergonomie : création Mini en choix du lien, identité et dates ; options du projet en trois intentions, gestion et paramètres séparés ; dates et pause sur demande. Progrès financiers en trois accès, options d’épargne distinctes et listes paginées par trois. Surfaces dégradées, icônes et feuilles immersives existantes ; aucune modification de la disposition Plan/historique/projection. L’ancien formulaire OperationForm est inactif dans EspaceMiniF4, qui utilise SaisieOperation : il n’a pas été réécrit inutilement.

Validation finale locale : types et construction web réussis ; **29 suites financières** (comptages recoupés), **64 scénarios dans huit suites navigateur**, plus **deux parcours complets de sauvegarde/remise à zéro/restauration**. Largeurs 320/375/414 et texte 200 % dans les parcours ciblés, captures inspectées. Police web externe facultative bloquée dans certaines recettes ; icônes locales chargées. Aucun essai sur téléphone physique annoncé.

Preuves : construction-bloc2.json (209 empreintes source et livrable), regressions-bloc2-final.json, navigateur-bloc2-final.json, rapprochements-croises.json, calendriers-restauration.json, bloc2-final-mobile/verification.json et restauration-complete-mobile/verification.json. Un ancien test Mini a été adapté au nouvel emplacement de Clôturer/Affectation dans Gérer le projet, puis les onze parcours ont été repassés avec succès.

**Bloc 1 : 100 % publié ; bloc 2 : 99 % vérifié, publication en cours ; bloc 3 : 5 %.** Les rapports périodiques, politiques de retard et dates persistantes restent dans le bloc 3.

## Publication finale vérifiée — bloc 2

**Bloc 1 : 100 % ; bloc 2 : 100 % publié ; bloc 3 : 5 %.**

Lien : https://f4-jyo-premium.vercel.app/
Source publiée : 9406bea17b33c2b566133b087be234297ff461ef ; déploiement dpl_G13zHZS9JTQNhrqny7CSiKrKsKaY.
Le bundle public correspond exactement à la construction testée (3cd5c7d6ebf0862d39ce259907ee6b33479a25f2e5c149ed7ce1bd064f9db269). Les 52 ressources publiques utilisées sont accessibles ; les copies générées sous node_modules ne sont pas utilisées, les polices étant servies depuis assets/fonts.

Sur le site public : huit scénarios de cohérence Focus/ISF/épargne/historique/projection, puis six modes de démarrage réussis. Stockage ancien conservé, lecture refusée récupérable, JSON invalide exportable et versions inconnues protégées. Captures publiques inspectées ; aucun test sur téléphone physique. Toutes les recettes emploient des profils fictifs isolés.

Le bloc 3 reste à réaliser : rapports périodiques validables et versionnés, politiques de retard et dates persistantes, fiabilité des échéances et courbes du patrimoine. La publication du bloc 2 ne prétend pas terminer ces fonctions.


## Publication finale du bloc 3 — 2 décembre 2026

Site : https://f4-jyo-premium.vercel.app/
Source publiée : `10840d8c7b2c6bdf11f6024e3bba7a002378024d`. Déploiement : `dpl_4zfmMrGchvg1eNrQR7GbFpqHRKfD`.
Construction publique identique à la construction testée ; 52 ressources publiques accessibles. Dix parcours du nouveau bilan, huit parcours de cohérence financière et six scénarios de démarrage/protection des données passent également sur le site public.

Bilans facultatifs, archives et observations, règles datées des échéances, régularisation tardive et capital sans double compte sont disponibles. Focus / Plan / Historique / Prévision conservent leur présentation. Données de recette fictives isolées ; aucune vérification sur iPhone physique ou Safari annoncée.

Preuves : docs/bloc3-20261202/publication.json, regressions-publiques.json et sous-dossiers public-revues / public-mobile / public-demarrage. ZIP de livraison : ../f4-bloc3-2026-12-02.zip, avec sources, construction web et manifestes vérifiés.
