#!/usr/bin/env node
/**
 * Génère un QR code PNG pour ouvrir le projet dans Expo Go.
 * Usage : node scripts/qr-expo.cjs exp://192.168.1.10:8081 [sortie.png]
 */
const path = require("path");
const QRCode = require("qrcode");

const url = process.argv[2];
const out = process.argv[3] || path.join(__dirname, "..", "qr-expo.png");

if (!url) {
  console.error("URL manquante. Exemple : node scripts/qr-expo.cjs exp://192.168.1.10:8081");
  process.exit(1);
}

QRCode.toFile(
  out,
  url,
  {
    width: 640,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#111111", light: "#FFFFFF" },
  },
  (err) => {
    if (err) {
      console.error("Echec de génération :", err.message);
      process.exit(1);
    }
    console.log(`QR code généré pour ${url} -> ${out}`);
  },
);
