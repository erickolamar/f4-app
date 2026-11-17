// Injecte un état de démonstration « cockpit » (onboarding déjà fait).
const fs = require("fs");
const path = require("path");

const fichier = path.join(__dirname, "..", "dist", "index.html");
const etat = {
  state: {
    onboardingDone: true,
    soldeActuel: 120000,
    charges: [
      { id: "c1", libelle: "Argent de poche enfant", categorie: "Famille", montant: 500, type: "Variable", periode: "Tous les jours" },
      { id: "c2", libelle: "Loyer", categorie: "Logement", montant: 85000, type: "Fixe", periode: "Mensuel", jourDuMois: 5 },
    ],
    entrees: [{ id: "e1", libelle: "Salaire", montant: 280000, periode: "Mensuel", jourDuMois: 28 }],
    epargne: { solde: 50000, transferts: [] },
    epargnesRegulieres: [
      { id: "r1", libelle: "Epargne mensuelle", montant: 20000, frequence: "Mensuel", jourDuMois: 10 },
    ],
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
console.log("État de démonstration cockpit injecté.");
