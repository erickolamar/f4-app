// Les mêmes sources compilées doivent servir à tous les parcours de régression.
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'docs/suivi-modulable-20261129');
const cas=[['recette-budgets-web.cjs','budgets-mobile/verification.json'],['recette-suivi-modulable-web.cjs','navigateur/verification.json'],['recette-bloc1-web.cjs','bloc1-regression/verification.json']];
const bilan=process.argv.includes('--reprendre')?JSON.parse(fs.readFileSync(path.join(out,'regressions-rapprochements-web.json'),'utf8')).bilan:[];
for(const [nom,preuve]of cas){if(bilan.some(b=>b.nom===nom))continue;const env={...process.env,F4_QA_OUTPUT:'docs/suivi-modulable-20261129/bloc1-regression'},r=cp.spawnSync(process.execPath,['scripts/'+nom],{cwd:root,env,encoding:'utf8',windowsHide:true});console.log(r.stdout);if(r.status){console.error(r.stderr);process.exitCode=1;break}const p=JSON.parse(fs.readFileSync(path.join(out,preuve),'utf8'));assert(p.complete&&!p.error);bilan.push({nom,checks:p.checks,bundle:p.bundle||p.bundles});}
fs.writeFileSync(path.join(out,'regressions-rapprochements-web.json'),JSON.stringify({date:new Date().toISOString(),complete:bilan.length===cas.length,bilan},null,2));
