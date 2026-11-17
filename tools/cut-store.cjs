// Retire du store les helpers déplacés dans src/domain/charges.ts et les ré-exporte.
const fs = require("fs");
const path = require("path");

const fichier = path.join(__dirname, "..", "src", "store", "useAppStore.ts");
const lignes = fs.readFileSync(fichier, "utf8").split(/\r?\n/);

const iMoteur = lignes.findIndex((ligne) => ligne.includes("Moteur de calcul"));
const iJours = lignes.findIndex((ligne) => ligne.includes("const JOURS_FR"));
const debut = iMoteur >= 0 ? Math.max(0, iMoteur - 1) : Math.max(0, iJours - 2);

if (iMoteur < 0 && iJours < 0) {
  console.error("Bloc introuvable");
  process.exit(1);
}

const garde = lignes.slice(0, debut).join("\n").replace(/\s+$/, "");
const reste = `

export {
  chargeEstApplicableLeJour,
  getMontantChargePourDate,
  calculerTotalMensuelCharge,
} from '../domain/charges';
`;

fs.writeFileSync(fichier, garde + reste, "utf8");
console.log(`bloc retiré à partir de la ligne ${debut + 1} ; ré-export ajouté`);
