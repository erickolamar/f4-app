// Change l'onglet ouvert au démarrage du cockpit (prévisualisation).
// Usage : node tools/temp-phase.cjs ajustement|home
const fs = require("fs");
const path = require("path");

const cible = process.argv[2] || "home";
const fichier = path.join(__dirname, "..", "App.tsx");
let source = fs.readFileSync(fichier, "utf8");

const remplacement = source.replace(/useState<Phase>\('[a-z]+'\)/, `useState<Phase>('${cible}')`);
if (remplacement === source) {
  console.error("motif useState<Phase>('...') introuvable ou déjà sur cette valeur");
  process.exit(1);
}
fs.writeFileSync(fichier, remplacement, "utf8");
console.log(`phase initiale : ${cible}`);
