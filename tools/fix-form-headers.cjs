// Remplace les emoji des en-têtes de formulaire par des icônes vectorielles.
const fs = require("fs");
const path = require("path");

const fichier = path.join(__dirname, "..", "src", "components", "ConsultationScreen.tsx");
let source = fs.readFileSync(fichier, "utf8");

// 1. Signature du composant RecapHeader
source = source.replace(
  "function RecapHeader({ emoji, montant, sousTitre }: { emoji: string; montant: number; sousTitre: string }) {",
  "function RecapHeader({ icone, montant, sousTitre }: { icone: NomIcone; montant: number; sousTitre: string }) {",
);
source = source.replace(
  "<Text style={wiz.recapHeaderEmoji}>{emoji}</Text>",
  "<View style={wiz.recapHeaderEmoji}><Icone nom={icone} taille={30} couleur={Colors.ink} /></View>",
);

// 2. Appels : emoji → nom sémantique
const correspondance = {
  'emoji="💸"': 'icone="depense"',
  'emoji="🗓️"': 'icone="calendrier"',
  'emoji="⚙️"': 'icone="reglage"',
  'emoji="🤝"': 'icone="plan"',
  'emoji="🛍️"': 'icone="economie"',
  'emoji="💰"': 'icone="revenu"',
  'emoji="🏦"': 'icone="epargne"',
  'emoji="📈"': 'icone="investissement"',
};

let remplacements = 0;
for (const [avant, apres] of Object.entries(correspondance)) {
  const morceaux = source.split(avant);
  remplacements += morceaux.length - 1;
  source = morceaux.join(apres);
}

// 3. Import du type
if (!source.includes("NomIcone")) {
  source = source.replace(
    "import { Icone } from './Icone';",
    "import { Icone, type NomIcone } from './Icone';",
  );
}

fs.writeFileSync(fichier, source, "utf8");
console.log(`${remplacements} emoji remplacés dans les en-têtes de formulaire`);
