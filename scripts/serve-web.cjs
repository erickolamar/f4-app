#!/usr/bin/env node
/**
 * Petit serveur statique pour tester le build web (aucune dépendance).
 * Usage : npm run build:web && npm run serve:web
 * Port : 8080 par défaut, surchargeable avec PORT=xxxx.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..", "dist");
const port = Number(process.argv[2] || process.env.PORT || 8080);
const host = process.env.HOST || "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
};

if (!fs.existsSync(path.join(root, "index.html"))) {
  console.error("dist/index.html introuvable. Lance d'abord : npm run build:web");
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let filePath = path.join(root, path.normalize(urlPath).replace(/^(\.\.[/\\])+/, ""));

  if (!filePath.startsWith(root)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }

  if (!fs.existsSync(filePath)) {
    // Repli SPA : toute route inconnue renvoie l'application.
    filePath = path.join(root, "index.html");
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-cache",
  });

  const flux = fs.createReadStream(filePath);
  flux.on("error", (erreur) => {
    console.error(`Lecture impossible : ${filePath} (${erreur.code})`);
    res.destroy();
  });
  flux.pipe(res);
});

server.on("clientError", (erreur, socket) => {
  socket.destroy();
});

server.listen(port, host, () => {
  console.log(`Mini-f4 (web) disponible sur http://${host}:${port}`);
});

module.exports = server;
