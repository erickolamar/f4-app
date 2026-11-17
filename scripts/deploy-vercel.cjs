// Deploie dist/ sur Vercel via l'API v13 (fichiers statiques).
// Usage : VERCEL_TOKEN=xxx node scripts/deploy-vercel.cjs [nom-du-projet]
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const token = process.env.VERCEL_TOKEN;
const projet = process.argv[2] || "f4-jyo-premium";
const scope = process.env.VERCEL_TEAM_ID ? '?teamId=' + encodeURIComponent(process.env.VERCEL_TEAM_ID) : '';
const dist = path.join(__dirname, "..", "dist");

if (!token) {
  console.error("VERCEL_TOKEN manquant");
  process.exit(1);
}

function lister(dossier, base = "") {
  const sortie = [];
  for (const entree of fs.readdirSync(dossier, { withFileTypes: true })) {
    const absolu = path.join(dossier, entree.name);
    const relatif = base ? `${base}/${entree.name}` : entree.name;
    if (entree.isDirectory()) sortie.push(...lister(absolu, relatif));
    else sortie.push({ nom: relatif, contenu: fs.readFileSync(absolu) });
  }
  return sortie;
}

/** Le réseau peut échouer ponctuellement (proxy, DNS) : on réessaie. */
async function fetchAvecReprise(url, options, essais = 4) {
  let derniereErreur;
  for (let tentative = 1; tentative <= essais; tentative++) {
    try {
      return await fetch(url, options);
    } catch (erreur) {
      derniereErreur = erreur;
      console.log(`  réseau instable (${erreur.message}), tentative ${tentative}/${essais}…`);
      await new Promise((r) => setTimeout(r, 1500 * tentative));
    }
  }
  throw derniereErreur;
}

async function envoyer(fichier) {
  const sha = crypto.createHash("sha1").update(fichier.contenu).digest("hex");
  const reponse = await fetchAvecReprise("https://api.vercel.com/v2/files" + scope, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/octet-stream",
      "x-vercel-digest": sha,
    },
    body: fichier.contenu,
  });
  if (!reponse.ok) {
    throw new Error(`upload ${fichier.nom} : ${reponse.status} ${await reponse.text()}`);
  }
  return { file: fichier.nom, sha, size: fichier.contenu.length };
}

(async () => {
  const fichiers = lister(dist);
  console.log(`${fichiers.length} fichiers à envoyer…`);

  const references = [];
  for (const fichier of fichiers) {
    references.push(await envoyer(fichier));
    console.log(`  ✓ ${fichier.nom}`);
  }

  const creation = await fetchAvecReprise("https://api.vercel.com/v13/deployments" + scope, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: projet,
      files: references,
      target: "production",
      projectSettings: { framework: null, buildCommand: null, outputDirectory: null },
    }),
  });

  if (!creation.ok) {
    throw new Error(`deploiement : ${creation.status} ${await creation.text()}`);
  }

  const deploiement = await creation.json();
  console.log(`déploiement créé : ${deploiement.url}`);

  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const etat = await fetch(`https://api.vercel.com/v13/deployments/${deploiement.id}${scope}`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((r) => r.json());
    console.log(`  état : ${etat.readyState}`);
    if (etat.readyState === "READY") {
      console.log("");
      console.log(`URL : https://${etat.url}`);
      const alias = (etat.alias || []).map((a) => `https://${a}`);
      if (alias.length) console.log(`ALIAS : ${alias.join(", ")}`);
      break;
    }
    if (etat.readyState === "ERROR" || etat.readyState === "CANCELED") {
      throw new Error("le deploiement a echoue");
    }
  }
})().catch((erreur) => {
  console.error("ERREUR :", erreur.message);
  process.exit(1);
});
