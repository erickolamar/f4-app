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
const crypto = require('node:crypto');

const distDir = process.argv[2] || path.join(__dirname, "..", "dist");
const htmlPath = path.join(distDir, "index.html");

if (!fs.existsSync(htmlPath)) {
  console.error(`index.html introuvable dans ${distDir}`);
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, "utf8");

// Expose Expo icon fonts as public assets. Hosting can omit node_modules paths.
// Only generated asset URLs change; the application code stays identical.
const fontAssets = [];
const fontRoot = path.join(distDir, 'assets');
const publicFonts = path.join(distDir, 'assets/fonts');
function collectFonts(folder) {
  if (path.resolve(folder) === path.resolve(publicFonts)) return;
  if (!fs.existsSync(folder)) return;
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) collectFonts(file);
    else if (entry.isFile() && entry.name.endsWith('.ttf')) {
      fs.mkdirSync(path.join(distDir, 'assets/fonts'), { recursive: true });
      fs.copyFileSync(file, path.join(distDir, 'assets/fonts', entry.name));
      fontAssets.push({ from: '/' + path.relative(distDir, file).split(path.sep).join('/'), to: '/assets/fonts/' + entry.name });
    }
  }
}
collectFonts(fontRoot);
const scripts = [...html.matchAll(/<script[^>]*src="(\/_expo\/static\/js\/web\/[^"\s]+\.js)"/g)];
for (const [, source] of scripts) {
  const file = path.resolve(distDir, '.' + source);
  const original = fs.readFileSync(file, 'utf8');
  let patched = original;
  for (const font of fontAssets) patched = patched.split(font.from).join(font.to);
  if (patched === original) continue;
  const fingerprint = crypto.createHash('sha256').update(patched).digest('hex').slice(0, 32);
  const nextSource = source.replace(/-[a-f0-9]+\.js$/, '-' + fingerprint + '.js');
  fs.writeFileSync(path.resolve(distDir, '.' + nextSource), patched);
  html = html.split(source).join(nextSource);
  if (source !== nextSource) fs.unlinkSync(file);
  const metadata = path.join(distDir, 'metadata.json');
  if (fs.existsSync(metadata)) {
    let value = fs.readFileSync(metadata, 'utf8').split(source.slice(1)).join(nextSource.slice(1));
    for (const font of fontAssets) value = value.split(font.from.slice(1)).join(font.to.slice(1));
    fs.writeFileSync(metadata, value);
  }
  console.log('Bundle : chemins publics des polices et empreinte actualisés.');
}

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

// Reuse the actual JYO cascade in its original order, then the F4 adapter.
const visualFiles = ['vendor/design.css','vendor/jyo.css','vendor/book-reader.css','vendor/editorial.css','f4.css'];
fs.mkdirSync(path.join(distDir,'jyo'),{recursive:true});
for (const name of visualFiles) {
 const target = name.replace('vendor/','');
 fs.copyFileSync(path.join(__dirname,'../src/jyo',name),path.join(distDir,'jyo',target));
}
// Put the original JYO cascade in a layer: native F4 control classes must
// retain their own backgrounds, layout and spacing, even on semantic buttons.
html = html.replace(/<link[^>]*data-f4-jyo[^>]*>/g, '');
html = html.replace(/<style data-f4-jyo>[\s\S]*?<\/style>/g, '');
const foundation = '<style data-f4-jyo>@layer jyo;' + visualFiles.filter(name=>name.startsWith('vendor/')).map(name=>'@import url("/jyo/'+name.replace('vendor/','')+'") layer(jyo);').join('') + '</style>';
html = html.replace('</head>', foundation+'<link data-f4-jyo rel="stylesheet" href="/jyo/f4.css">\n</head>');
html = html.replace(/<title>[^<]*<\/title>/, '<title>F4 — Dessinons le futur de vos finances.</title>');
html = html.replace(/<html([^>]*)>/, '<html lang="fr">');
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">');
html = html.replace(/<(?:meta|link)[^>]*data-f4-meta[^>]*>/g, '');
html = html.replace('</head>', '<meta data-f4-meta name="theme-color" content="#03121f"><meta data-f4-meta name="apple-mobile-web-app-capable" content="yes"><meta data-f4-meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link data-f4-meta rel="manifest" href="/manifest.webmanifest"></head>');
fs.copyFileSync(path.join(__dirname,'../src/jyo/manifest.webmanifest'),path.join(distDir,'manifest.webmanifest'));
fs.copyFileSync(path.join(__dirname,'../src/jyo/f4-icon.svg'),path.join(distDir,'f4-icon.svg'));
for(const f of ['f4-icon-v2.svg','f4-icon-192.png','f4-icon-512.png','apple-touch-icon.png'])fs.copyFileSync(path.join(__dirname,'../src/jyo',f),path.join(distDir,f));
html=html.replace('</head>','<link rel="icon" href="/f4-icon-v2.svg" type="image/svg+xml"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"></head>');
fs.writeFileSync(htmlPath, html, 'utf8');

// OCR chargé à la demande, sans envoi de photo à un service distant.
require('./prepare-ocr.cjs');
