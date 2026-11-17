#!/usr/bin/env node
// Décode un QR code PNG et affiche son contenu (vérification).
const fs = require("fs");
const { PNG } = require("pngjs");
const jsQR = require("jsqr");

const file = process.argv[2];
if (!file) {
  console.error("Usage : node scripts/decode-qr.cjs chemin.png");
  process.exit(1);
}

const png = PNG.sync.read(fs.readFileSync(file));
const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);

if (!result) {
  console.log("AUCUN QR décodé");
  process.exit(1);
}
console.log("Contenu du QR :", JSON.stringify(result.data));
console.log("Longueur      :", result.data.length, "caractères");
console.log("Version       :", result.version);
