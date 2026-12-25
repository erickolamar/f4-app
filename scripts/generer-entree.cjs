#!/usr/bin/env node
// Assemble src/entree/entree.html (police et logo intégrés) en module TypeScript.
const fs=require('node:fs'),path=require('node:path'),d=path.join(__dirname,'..','src','entree');
const lire=(f,e='utf8')=>fs.readFileSync(path.join(d,f),e);
const html=lire('entree.html').replace('__FONT__',lire('archivo.woff2','base64')).replace('__LOGO__',lire('logo.svg')).replace('__LOGO2__',lire('logo.svg').replace(/id="logo"/,'id="logo2"'));
fs.writeFileSync(path.join(d,'entreeHtml.ts'),'// Fichier généré par scripts/generer-entree.cjs : modifier entree.html.\nexport default '+JSON.stringify(html)+';\n');
