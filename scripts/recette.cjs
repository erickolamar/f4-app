/**
 * Recette du moteur financier — scénarios de la spécification (T01–T34).
 * Seuls les scénarios vérifiables au niveau du moteur sont automatisés ici ;
 * les scénarios d'interface sont listés à la fin avec leur statut.
 *
 * Usage : node scripts/recette.cjs
 */
const path = require("path");
const domaine = require(path.join(__dirname, "..", ".recette", "domain", "diagnostic.js"));
const chargesModule = require(path.join(__dirname, "..", ".recette", "domain", "charges.js"));

const { construireDiagnostic, trouverDateAuPlusTot, evaluerCapaciteATenir } = domaine;
const { getMontantChargePourDate, descriptionParametrage } = chargesModule;
const { depensesPrevues } = require(path.join(__dirname, "..", ".recette", "domain", "periode.js"));
const { construireRapport } = require(path.join(__dirname, "..", ".recette", "domain", "rapport.js"));

let reussis = 0;
const echecs = [];
const ignores = [];

function verifier(id, description, condition, detail) {
  if (condition) {
    reussis += 1;
    console.log(`  ✓ ${id} — ${description}`);
  } else {
    echecs.push({ id, description, detail });
    console.log(`  ✗ ${id} — ${description}${detail ? ` (${detail})` : ""}`);
  }
}

const jour = (a, m, j) => new Date(a, m - 1, j);
const isoLocal = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const base = (charges = [], entrees = [], extras = {}) => ({
  charges,
  entrees,
  engagements: [],
  besoins: [],
  investissements: [],
  epargnesRegulieres: [],
  soldeInitial: 100000,
  ...extras,
});

// ────────────────────────────────────────────────────────────
// Moteur : dates et périodicités (T23–T30)
// ────────────────────────────────────────────────────────────
console.log("\nMoteur — dates, périodicité, exclusions");

// T30 : charge mensuelle au 31 dans un mois de 30 jours → une seule occurrence
{
  const charge = { id: "c", libelle: "Loyer", montant: 10000, type: "Fixe", periode: "Mensuel", jourDuMois: 31 };
  const diag = construireDiagnostic(base([charge]), jour(2026, 4, 1), jour(2026, 4, 30));
  verifier("T30a", "jour 31 absent en avril → 0 occurrence", diag.totalSorties === 0, `total=${diag.totalSorties}`);
}

// T30 : février bissextile — 29 février existe en 2028
{
  const charge = { id: "c", libelle: "Loyer", montant: 10000, type: "Fixe", periode: "Mensuel", jourDuMois: 29 };
  const diag = construireDiagnostic(base([charge]), jour(2028, 2, 1), jour(2028, 2, 29));
  verifier("T30b", "29 février 2028 compté une fois", diag.totalSorties === 10000, `total=${diag.totalSorties}`);
}

// T23 : non-rétroactivité — date d'effet future
{
  const charge = {
    id: "c", libelle: "Déjeuner", montant: 1200, type: "Fixe", periode: "Tous les jours",
    dateEffet: "2026-07-01",
  };
  const avant = getMontantChargePourDate(charge, jour(2026, 6, 15));
  const apres = getMontantChargePourDate(charge, jour(2026, 7, 2));
  verifier("T23", "une modification datée ne touche pas le passé", avant === 0 && apres === 1200, `avant=${avant} apres=${apres}`);
}

// T24 : exclusion de période → 0 sur la plage, montant normal hors plage
{
  const charge = {
    id: "c", libelle: "Cantine", montant: 1000, type: "Variable", periode: "Lun-Ven",
    periodesExclusion: [{ id: "e", dateDebut: "2026-07-01", dateFin: "2026-08-31", recurrentAnnuel: false }],
  };
  const pendant = getMontantChargePourDate(charge, jour(2026, 7, 15));
  const hors = getMontantChargePourDate(charge, jour(2026, 9, 15));
  verifier("T24", "exclusion appliquée à la seule période visée", pendant === 0 && hors === 1000, `pendant=${pendant} hors=${hors}`);
}

// Exception prioritaire sur la configuration par défaut
{
  const charge = {
    id: "c", libelle: "Cantine", montant: 1000, type: "Variable", periode: "Tous les jours",
    periodesException: [{
      id: "x", dateDebut: "2026-07-01", dateFin: "2026-08-31", recurrentAnnuel: false,
      tranches: [{ id: "t", jours: "Tous les jours", montant: 500 }],
    }],
  };
  const pendant = getMontantChargePourDate(charge, jour(2026, 7, 15));
  const hors = getMontantChargePourDate(charge, jour(2026, 9, 15));
  verifier("exception", "l'exception remplace le montant par défaut", pendant === 500 && hors === 1000, `pendant=${pendant} hors=${hors}`);
}

// ────────────────────────────────────────────────────────────
// Revenus et prudence (T04, T10)
// ────────────────────────────────────────────────────────────
console.log("\nRevenus — prudence et horizon");

{
  const incertaine = { id: "e", libelle: "Prime", montant: 50000, periode: "Mensuel", jourDuMois: 5, certain: false };
  const diag = construireDiagnostic(base([], [incertaine]), jour(2026, 3, 1), jour(2026, 3, 31));
  verifier("T04", "un revenu incertain est exclu de la projection", diag.totalEntrees === 0, `entrees=${diag.totalEntrees}`);
}

{
  // Aucune entrée sûre → horizon de repli de 92 jours (pas de date inventée)
  const capacite = evaluerCapaciteATenir(base(), jour(2026, 3, 1));
  verifier("T10", "sans revenu sûr, horizon choisi (pas de date inventée)", capacite.horizonSource === "chiffre");
}

{
  const entree = { id: "e", libelle: "Salaire", montant: 200000, periode: "Mensuel", jourDuMois: 25 };
  const capacite = evaluerCapaciteATenir(base([], [entree]), jour(2026, 3, 10));
  verifier("horizon", "l'horizon est la prochaine entrée sûre (25 mars)", capacite.horizonISO === "2026-03-25", capacite.horizonISO);
}

// ────────────────────────────────────────────────────────────
// Solde positif mais projection négative (T09)
// ────────────────────────────────────────────────────────────
{
  const loyer = { id: "c", libelle: "Loyer", montant: 90000, type: "Fixe", periode: "Mensuel", jourDuMois: 5 };
  const entree = { id: "e", libelle: "Salaire", montant: 50000, periode: "Mensuel", jourDuMois: 28 };
  const diag = construireDiagnostic(
    base([loyer], [entree], { soldeInitial: 20000 }),
    jour(2026, 3, 1),
    jour(2026, 3, 31),
  );
  verifier(
    "T09",
    "solde initial positif mais projection négative → risque daté",
    diag.soldeMin < 0 && diag.joursDifficiles.length > 0,
    `min=${diag.soldeMin}`,
  );
}

// ────────────────────────────────────────────────────────────
// Investissements et épargne (T26, T27)
// ────────────────────────────────────────────────────────────
console.log("\nÉpargne, investissements, retours");

{
  const investissement = {
    id: "i", libelle: "Tontine", type: "cotisation", montantPeriodique: 25000,
    frequence: "Mensuel", dateDebut: "2026-03-10", statut: "actif",
    retourMontant: 300000, retourDate: "2026-06-10", retourSur: false,
  };
  const diag = construireDiagnostic(
    base([], [], { investissements: [investissement] }),
    jour(2026, 3, 1),
    jour(2026, 6, 30),
  );
  verifier("T26", "un retour non sûr n'entre pas dans la trésorerie", diag.totalEntrees === 0, `entrees=${diag.totalEntrees}`);
  verifier("T26b", "les sorties d'investissement restent comptées", diag.totalPlacements > 0, `placements=${diag.totalPlacements}`);
}

{
  const epargne = { id: "r", libelle: "Épargne", montant: 20000, frequence: "Mensuel", jourDuMois: 5 };
  const diag = construireDiagnostic(
    base([], [], { epargnesRegulieres: [epargne], soldeInitial: 100000 }),
    jour(2026, 3, 1),
    jour(2026, 3, 31),
  );
  verifier(
    "T27",
    "l'épargne baisse le disponible sans créer de dépense de consommation",
    diag.totalEpargne === 20000 && diag.totalSorties === 0 && diag.soldeFinal === 80000,
    `epargne=${diag.totalEpargne} sorties=${diag.totalSorties} final=${diag.soldeFinal}`,
  );
}

// §4.2 : épargne programmée → alimente la réserve, pas les placements
{
  const investissement = {
    id: "i", libelle: "Épargne programmée", type: "epargne_programmee", montantPeriodique: 10000,
    frequence: "Mensuel", dateDebut: "2026-03-05", statut: "actif",
  };
  const diag = construireDiagnostic(
    base([], [], { investissements: [investissement] }),
    jour(2026, 3, 1),
    jour(2026, 3, 31),
  );
  verifier(
    "§4.2",
    "épargne programmée comptée en épargne, pas en investissement",
    diag.totalEpargne === 10000 && diag.totalPlacements === 0,
    `epargne=${diag.totalEpargne} placements=${diag.totalPlacements}`,
  );
}

// ────────────────────────────────────────────────────────────
// Simulateur d'achat (T28)
// ────────────────────────────────────────────────────────────
console.log("\nSimulateur d'achat");

{
  const besoin = { id: "b", libelle: "Frigo", montant: 150000 };
  const entree = { id: "e", libelle: "Salaire", montant: 60000, periode: "Mensuel", jourDuMois: 28 };
  const entrees = base([], [entree], { besoins: [besoin], soldeInitial: 50000 });
  const date = trouverDateAuPlusTot(entrees, besoin, jour(2027, 12, 31), 180, 20);
  verifier("T28", "une date n'est proposée que si solde ≥ 0 et ISF ≥ 20 %", date !== null, String(date));
  if (date) {
    const controle = construireDiagnostic(
      { ...entrees, besoins: [{ ...besoin, datePrevue: isoLocal(date) }] },
      jour(2026, 11, 15),
      jour(2027, 12, 31),
    );
    verifier("T28b", "la date proposée respecte bien les deux contraintes", controle.soldeMin >= 0 && controle.isf >= 20, `min=${controle.soldeMin} isf=${controle.isf}`);
  }
}

{
  // Sans revenu ni marge, aucune date ne doit être proposée
  const besoin = { id: "b", libelle: "Voiture", montant: 5000000 };
  const date = trouverDateAuPlusTot(base([], [], { besoins: [besoin], soldeInitial: 1000 }), besoin, jour(2026, 12, 31), 120, 20);
  verifier("T28c", "aucune date fantaisiste si l'achat est hors de portée", date === null);
}

// ────────────────────────────────────────────────────────────
// Besoin non planifié (T25)
// ────────────────────────────────────────────────────────────
{
  const besoin = { id: "b", libelle: "Scolarité", montant: 60000 };
  const diag = construireDiagnostic(base([], [], { besoins: [besoin] }), jour(2026, 3, 1), jour(2026, 3, 31));
  verifier("T25", "un besoin sans date n'entre pas dans la projection", diag.totalSorties === 0, `sorties=${diag.totalSorties}`);
}

// ────────────────────────────────────────────────────────────
// ISF borné
// ────────────────────────────────────────────────────────────
{
  const diag = construireDiagnostic(base(), jour(2026, 3, 1), jour(2026, 3, 31));
  verifier("ISF", "ISF borné entre -100 et +100", diag.isf >= -100 && diag.isf <= 100, `isf=${diag.isf}`);
}

// ────────────────────────────────────────────────────────────
// Dépenses prévues par période (jour / semaine / mois)
// ────────────────────────────────────────────────────────────
console.log("\nPrévu — jour, semaine, mois");

{
  const loyer = { id: "c", libelle: "Loyer", montant: 10000, type: "Fixe", periode: "Mensuel", jourDuMois: 5 };
  const mois = depensesPrevues([loyer], [], [], "mois", jour(2026, 3, 15));
  const leJour = depensesPrevues([loyer], [], [], "jour", jour(2026, 3, 5));
  const autreJour = depensesPrevues([loyer], [], [], "jour", jour(2026, 3, 4));
  const semaine = depensesPrevues([loyer], [], [], "semaine", jour(2026, 3, 5));

  verifier("P1", "mois : une seule occurrence du loyer", mois.total === 10000 && mois.items.length === 1, `total=${mois.total}`);
  verifier("P2", "jour : le loyer du 5 apparaît ce jour-là", leJour.total === 10000);
  verifier("P3", "jour : rien le 4", autreJour.total === 0);
  verifier("P4", "semaine : la période couvre lundi → dimanche", semaine.debutISO === "2026-03-02" && semaine.finISO === "2026-03-08", `${semaine.debutISO}→${semaine.finISO}`);
}

{
  // Un besoin planifié n'apparaît que le jour prévu
  const besoin = { id: "b", libelle: "Frigo", montant: 150000, datePrevue: "2026-03-10" };
  const leJour = depensesPrevues([], [], [besoin], "jour", jour(2026, 3, 10));
  const avant = depensesPrevues([], [], [besoin], "jour", jour(2026, 3, 9));
  verifier("P5", "un besoin planifié compte le jour prévu, pas avant", leJour.total === 150000 && avant.total === 0, `jour=${leJour.total} avant=${avant.total}`);
}

// ────────────────────────────────────────────────────────────
// Rapport de respect du planning
// ────────────────────────────────────────────────────────────
console.log("\nRapport — prévu vs réel");

{
  const loyer = { id: "c", libelle: "Loyer", montant: 10000, type: "Fixe", periode: "Mensuel", jourDuMois: 5 };
  const validations = [
    { id: "v1", date: "2026-03-05", libelle: "Loyer", montantPrevu: 10000, montantReel: 10000, imprévu: false },
    { id: "v2", date: "2026-03-07", libelle: "Réparation", montantPrevu: 0, montantReel: 5000, imprévu: true },
  ];

  const rapport = construireRapport([loyer], validations, [], [], "mois", jour(2026, 3, 15));

  verifier("R1", "prévu = plan de la période", rapport.prevu === 10000, `prevu=${rapport.prevu}`);
  verifier("R2", "réel = somme des validations", rapport.reel === 15000, `reel=${rapport.reel}`);
  verifier("R3", "écart = réel − prévu", rapport.ecart === 5000, `ecart=${rapport.ecart}`);
  verifier("R4", "les imprévus sont distingués", rapport.nbImprevus === 1 && rapport.montantImprevus === 5000, `nb=${rapport.nbImprevus} montant=${rapport.montantImprevus}`);
  verifier("R5", "taux de respect dans [0,100]", rapport.tauxRespect >= 0 && rapport.tauxRespect <= 100, `taux=${rapport.tauxRespect}`);
}

{
  // Aucun mouvement : le respect est total, pas une division par zéro
  const rapport = construireRapport([], [], [], [], "jour", jour(2026, 3, 15));
  verifier("R6", "période vide → 100 % et aucun écart", rapport.tauxRespect === 100 && rapport.ecart === 0, `taux=${rapport.tauxRespect} ecart=${rapport.ecart}`);
}

// ────────────────────────────────────────────────────────────
// Paiement par avance (surplus imputé aux échéances suivantes)
// ────────────────────────────────────────────────────────────
console.log("\nAvance — le surplus soldé les prochaines échéances");

{
  const loyer = { id: "c", libelle: "Loyer", montant: 2000, type: "Fixe", periode: "Mensuel", jourDuMois: 5 };

  const partielle = { ...loyer, avances: [{ date: "2026-03-05", montant: 1000 }] };
  verifier(
    "AV1",
    "une avance de 1 000 réduit l'échéance de 2 000 à 1 000",
    getMontantChargePourDate(partielle, jour(2026, 3, 5)) === 1000,
    String(getMontantChargePourDate(partielle, jour(2026, 3, 5))),
  );

  const totale = { ...loyer, avances: [{ date: "2026-03-05", montant: 2000 }] };
  verifier(
    "AV2",
    "une avance couvrant l'échéance l'annule",
    getMontantChargePourDate(totale, jour(2026, 3, 5)) === 0,
  );

  verifier(
    "AV3",
    "l'avance ne touche pas les autres échéances",
    getMontantChargePourDate(totale, jour(2026, 4, 5)) === 2000,
    String(getMontantChargePourDate(totale, jour(2026, 4, 5))),
  );
}

// ────────────────────────────────────────────────────────────
// Échéances passées sans règlement
// ────────────────────────────────────────────────────────────
console.log("\nImpayés — échéances passées");

{
  const { echeancesEchues } = require(path.join(__dirname, "..", ".recette", "domain", "impayes.js"));
  const loyer = { id: "c", libelle: "Loyer", montant: 2000, type: "Fixe", periode: "Mensuel", jourDuMois: 5 };

  const enAttente = echeancesEchues([loyer], [], [], jour(2026, 3, 10), 30);
  verifier(
    "IM1",
    "une échéance passée non réglée est détectée",
    enAttente.length === 1 && enAttente[0].dateISO === "2026-03-05",
    `${enAttente.length} / ${enAttente[0] && enAttente[0].dateISO}`,
  );

  const reglee = echeancesEchues(
    [loyer],
    [{ id: "v", date: "2026-03-05", chargeId: "c", libelle: "Loyer", montantPrevu: 2000, montantReel: 2000, imprévu: false }],
    [],
    jour(2026, 3, 10),
    30,
  );
  verifier("IM2", "une échéance réglée n'est plus en attente", reglee.length === 0, String(reglee.length));

  const ignoree = echeancesEchues([loyer], [], ["c|2026-03-05"], jour(2026, 3, 10), 30);
  verifier("IM3", "une échéance ignorée n'est plus listée", ignoree.length === 0, String(ignoree.length));

  const variable = echeancesEchues([{ ...loyer, type: "Variable" }], [], [], jour(2026, 3, 10), 30);
  verifier("IM4", "une dépense variable est signalée comme telle", variable[0] && variable[0].variable === true);
}

// ────────────────────────────────────────────────────────────
// Filigrane du paramétrage
// ────────────────────────────────────────────────────────────
console.log("\nFiligrane — description du paramétrage");

{
  const mensuel = descriptionParametrage({
    id: "c", libelle: "Loyer", montant: 60000, type: "Fixe", periode: "Mensuel", jourDuMois: 5,
  });
  verifier("PA1", "un mensuel décrit son jour", mensuel.includes("60") && mensuel.includes("5"), mensuel);

  const tranches = descriptionParametrage({
    id: "c", libelle: "Cantine", montant: 0, type: "Variable", periode: "Lun-Ven",
    tranchesHebdo: [
      { id: "t1", jours: "Lun-Ven", montant: 1500 },
      { id: "t2", jours: "Sam-Dim", montant: 1000 },
    ],
  });
  verifier(
    "PA2",
    "les tranches sont décrites jour par jour",
    tranches.includes("lun-ven") && tranches.includes("sam-dim") && tranches.includes("·"),
    tranches,
  );
}

// ────────────────────────────────────────────────────────────
// Besoin réalisé
// ────────────────────────────────────────────────────────────
console.log("\nBesoins — réalisé vs planifié");

{
  const besoin = { id: "b", libelle: "Frigo", montant: 150000, datePrevue: "2026-03-10" };

  const planifie = construireDiagnostic(base([], [], { besoins: [besoin] }), jour(2026, 3, 1), jour(2026, 3, 31));
  verifier("B1", "un besoin planifié pèse sur la projection", planifie.totalSorties === 150000, String(planifie.totalSorties));

  const realise = { ...besoin, realise: true };
  const apresRealisation = construireDiagnostic(base([], [], { besoins: [realise] }), jour(2026, 3, 1), jour(2026, 3, 31));
  verifier("B2", "un besoin réalisé ne pèse plus sur la projection", apresRealisation.totalSorties === 0, String(apresRealisation.totalSorties));

  const planning = depensesPrevues([], [], [realise], "mois", jour(2026, 3, 15));
  verifier("B3", "un besoin réalisé sort du planning", planning.total === 0, String(planning.total));
}

// ────────────────────────────────────────────────────────────
// Bilan
// ────────────────────────────────────────────────────────────
console.log(`\n${reussis} scénario(s) réussi(s), ${echecs.length} échec(s).`);
if (echecs.length > 0) {
  for (const echec of echecs) console.log(`  ✗ ${echec.id} : ${echec.description} — ${echec.detail || ""}`);
  process.exitCode = 1;
}

module.exports = { reussis, echecs };
