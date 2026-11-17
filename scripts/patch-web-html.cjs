#!/usr/bin/env node
/**
 * Corrige le index.html produit par `expo export --platform web`.
 *
 * Le bundle web embarque `import.meta.env` (via zustand/middleware), syntaxe
 * qui n'est valide que dans un module ES. Or Expo génère un <script> classique,
 * ce qui provoque « Uncaught SyntaxError: Cannot use 'import.meta' outside a module »
 * et une page blanche. On force donc le chargement en module.
 *
 * Idempotent : peut être relancé après chaque export.
 */
const fs = require("fs");
const path = require("path");

const distDir = process.argv[2] || path.join(__dirname, "..", "dist");
const htmlPath = path.join(distDir, "index.html");

if (!fs.existsSync(htmlPath)) {
  console.error(`index.html introuvable dans ${distDir}`);
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, "utf8");

// 1. Le bundle embarque `import.meta.env` (zustand/middleware) : il doit être
//    chargé comme module ES, sinon SyntaxError et page blanche.
if (!html.includes('type="module"')) {
  const updated = html.replace(/<script\s+src=/g, '<script type="module" src=');
  if (updated === html) {
    console.error("Aucune balise <script src=...> trouvée : le format de sortie d'Expo a changé.");
    process.exit(1);
  }
  html = updated;
  console.log("index.html : bundle chargé en module ES (correction import.meta).");
}

// 2. Le reset d'Expo ne remet pas les marges du body à zéro et laisse `#root`
//    en flex-direction: row avec min-width:auto : sur un écran étroit, tout le
//    contenu déborde horizontalement (le pied de page sort de l'écran).
const PREVIEW_CSS = `<style id="preview-reset">
      html, body { margin: 0; padding: 0; height: 100%; width: 100%; max-width: 100%; overflow: hidden; }
      #root { display: flex; flex-direction: column; height: 100%; width: 100%; max-width: 100%; overflow-x: hidden; }
      #root > * { flex: 1 1 auto; min-width: 0; min-height: 0; width: 100%; max-width: 100%; }
      /* Les conteneurs React Native Web gardent une largeur minimale intrinsèque :
         sur un écran étroit, l'app déborde horizontalement. On l'autorise à rétrécir. */
      #root * { min-width: 0; }
      /* Sur grand écran, l'application gère elle-même sa mise en page (barre
         latérale + grilles) : on ne force plus un cadre de téléphone. */
      @media (min-width: 720px) {
        html, body { background: #F5F7FB; }
        #root { max-width: none; margin: 0; box-shadow: none; }
      }
      /* Impression : ne garder que la feuille de route. */
      @media print {
        html, body, #root { height: auto !important; overflow: visible !important; background: #fff !important; }
        #root { max-width: none !important; box-shadow: none !important; margin: 0 !important; }
        body * { visibility: hidden !important; }
        #feuille-route, #feuille-route * { visibility: visible !important; }
        #feuille-route {
          position: absolute !important;
          left: 0;
          top: 0;
          width: 100% !important;
          height: auto !important;
          overflow: visible !important;
        }
      }
    </style>`;

html = html.replace(/\s*<style id="preview-reset">[\s\S]*?<\/style>/g, "");
html = html.replace("</head>", `  ${PREVIEW_CSS}\n  </head>`);
console.log("index.html : reset CSS du body et de #root appliqué (débordement web corrigé).");

fs.writeFileSync(htmlPath, html, "utf8");
