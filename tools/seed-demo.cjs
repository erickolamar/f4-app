// Injecte un jeu de données de démonstration dans dist/index.html (prévisualisation uniquement).
const fs = require("fs");
const path = require("path");

const fichier = path.join(__dirname, "..", "dist", "index.html");
const etat = {
  state: {
    onboardingDone: false,
    soldeActuel: 120000,
    charges: [
      { id: "c1", libelle: "Argent de poche enfant", categorie: "Famille", montant: 500, type: "Variable", periode: "Tous les jours" },
      { id: "c2", libelle: "Loyer", categorie: "Logement", montant: 85000, type: "Fixe", periode: "Mensuel", jourDuMois: 5 },
      { id: "c3", libelle: "Transport", categorie: "Déplacement", montant: 1200, type: "Variable", periode: "Lun-Ven" },
    ],
    engagements: [{ id: "g1", libelle: "Prêt moto", montant: 40000 }],
    besoins: [{ id: "b1", libelle: "Frais de scolarité", montant: 60000 }],
    investissements: [
      { id: "i1", libelle: "Tontine", type: "cotisation", montantPeriodique: 25000, frequence: "Mensuel", dateDebut: "2026-01-01", statut: "actif" },
    ],
    entrees: [{ id: "e1", libelle: "Salaire", montant: 280000, periode: "Mensuel", jourDuMois: 28 }],
    epargne: { solde: 50000, transferts: [] },
  },
  version: 0,
};

let html = fs.readFileSync(fichier, "utf8");
html = html.replace(/\s*<script id="demo-seed">[\s\S]*?<\/script>/g, "");
const script = `<script id="demo-seed">try{localStorage.setItem("miniF4-storage-v2", ${JSON.stringify(
  JSON.stringify(etat),
)})}catch(e){}</script>`;
html = html.replace("</head>", script + "</head>");
fs.writeFileSync(fichier, html, "utf8");
console.log("Données de démonstration injectées dans dist/index.html");
