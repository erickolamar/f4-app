// Ré-applique les corrections sur la version restaurée de ConsultationScreen.
const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "..", "src", "components", "ConsultationScreen.tsx");

let src = fs.readFileSync(file, "utf8");
const journal = [];

// 1. Exposer les formulaires pour que le parcours puisse les réutiliser.
for (const nom of ["ChargeForm", "EngagementForm", "BesoinForm", "EntreeForm", "InvestissementForm"]) {
  const avant = src;
  src = src.replace(`function ${nom}(`, `export function ${nom}(`);
  journal.push(`${nom} exporté : ${avant !== src}`);
}

// 2. Rétablir le bouton d'ajout (« + ») désactivé dans le code d'origine.
const fabRegex = /\{\/\*\s*FAB Floating Action Button[\s\S]*?<\/View>\*\/\}/;
if (fabRegex.test(src)) {
  src = src.replace(
    fabRegex,
    `{/* Bouton d'ajout — sans lui, aucun moyen de saisir une charge ou une entrée */}
      <View style={s.fabWrap}>
        <FAB onPress={getFabAction()} />
      </View>`,
  );
  journal.push("bouton d'ajout rétabli : true");
} else {
  journal.push("bouton d'ajout : MOTIF NON TROUVÉ");
}

// 3. Sous-titre de l'onglet Sorties (un simple « . » dans le code d'origine).
const avantSub = src;
src = src.replace(
  /: '\.'\}/,
  ": 'Recensez vos charges, engagements, besoins, épargne et investissements'}",
);
journal.push(`sous-titre corrigé : ${avantSub !== src}`);

fs.writeFileSync(file, src, "utf8");
console.log(journal.join("\n"));
