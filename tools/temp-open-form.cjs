// Ouvre (ou referme) le formulaire de charge au démarrage — outil de prévisualisation.
// Usage : node tools/temp-open-form.cjs open|close
const fs = require("fs");
const path = require("path");

const mode = process.argv[2];
const fichier = path.join(__dirname, "..", "src", "screens", "ParcoursScreen.tsx");
let source = fs.readFileSync(fichier, "utf8");

const ouvert = /(\n\s*)>\('charge'\);\n(\s*)const \[besoinEdite/;
const ferme = /(\n\s*)>\(null\);\n(\s*)const \[besoinEdite/;

if (mode === "open") {
  if (ouvert.test(source)) {
    console.log("déjà ouvert");
  } else if (ferme.test(source)) {
    source = source.replace(ferme, "$1>('charge');\n$2const [besoinEdite");
    fs.writeFileSync(fichier, source, "utf8");
    console.log("formulaire ouvert au démarrage");
  } else {
    console.error("motif introuvable");
    process.exit(1);
  }
} else if (mode === "close") {
  if (ferme.test(source)) {
    console.log("déjà fermé");
  } else if (ouvert.test(source)) {
    source = source.replace(ouvert, "$1>(null);\n$2const [besoinEdite");
    fs.writeFileSync(fichier, source, "utf8");
    console.log("formulaire refermé");
  } else {
    console.error("motif introuvable");
    process.exit(1);
  }
} else {
  console.error("usage : open|close");
  process.exit(1);
}
