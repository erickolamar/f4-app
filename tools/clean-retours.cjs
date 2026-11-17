// Supprime les liens « ‹ Retour » du bas (remplacés par le bouton retour en haut).
const fs = require("fs");
const path = require("path");
const fichier = path.join(__dirname, "..", "src", "screens", "ParcoursScreen.tsx");

let source = fs.readFileSync(fichier, "utf8");

const motif =
  /<View style=\{c\.piedRow\}>\s*<TouchableOpacity onPress=\{onRetour\}[\s\S]*?<\/TouchableOpacity>\s*<View style=\{\{ flex: 1 \}\}>\s*([\s\S]*?)\s*<\/View>\s*<\/View>/g;

let remplacements = 0;
source = source.replace(motif, (_m, contenu) => {
  remplacements += 1;
  return `<View style={c.pied}>\n        ${contenu}\n      </View>`;
});

fs.writeFileSync(fichier, source, "utf8");
console.log(`${remplacements} bloc(s) « Retour » retiré(s) du bas.`);
