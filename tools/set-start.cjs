// Change l'étape de départ du parcours (outil de prévisualisation).
// Usage : node tools/set-start.cjs depenses|bienvenue
const fs = require("fs");
const path = require("path");

const cible = process.argv[2];
const etapes = [
  "bienvenue",
  "intro",
  "consultation",
  "synthese",
  "periode",
  "diagnostic",
  "train",
  "isf",
  "jours",
  "recap",
  "ajustement",
  "rapport",
  "route",
];
if (!etapes.includes(cible)) {
  console.error("Étape inconnue :", cible);
  process.exit(1);
}

const fichier = path.join(__dirname, "..", "src", "screens", "ParcoursScreen.tsx");
let source = fs.readFileSync(fichier, "utf8");
const remplacement = source.replace(/useState<Etape>\('[a-z]+'\)/, `useState<Etape>('${cible}')`);

if (remplacement === source) {
  console.error("Motif useState<Etape>('...') introuvable");
  process.exit(1);
}

fs.writeFileSync(fichier, remplacement, "utf8");
console.log(`Étape de départ : ${cible}`);
