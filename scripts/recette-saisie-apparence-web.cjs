const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.F4_PLAYWRIGHT||path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
const {appliquerCommandeFinanciere}=require('../.recette/domain/operations'),{programmesVides}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
const url=process.argv[2]||'http://127.0.0.1:18088/',out=path.resolve(__dirname,process.env.F4_QA_OUTPUT||'../docs/saisie-apparence/navigateur');
const report={url,selection:process.env.F4_QA_ONLY||'tous',checks:[],errors:[],fixture:'Données fictives de recette, profils de navigateur isolés ; aucune donnée personnelle utilisée.'};let browser,page,context;
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Douala',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),plus=n=>{const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const seed=(paid=true)=>{let s={onboardingDone:true,soldeActuel:500000,charges:[{id:'transport',libelle:'Transport recette',montant:5000,type:'Fixe',periode:'Ponctuel',dateSpecifique:today}],entrees:[],engagements:[],besoins:[],validations:[],reglements:[],imprevus:[],journal:[],investissements:[],epargnesRegulieres:[],ecartsNonJustifies:[],epargne:{solde:0,transferts:[]},programmes:programmesVides(),suiviFinancier:registreVide(),horizonResultats:{mode:'fixe',mois:1,finISO:plus(30)}};if(paid)for(const c of [{id:'transport-paye',type:'payer',libelle:'Transport recette',montant:8000,dateISO:today,source:{type:'charge',id:'transport',dateISO:today}},{id:'telephone-paye',type:'payer',libelle:'Téléphone recette',montant:8000,dateISO:today}])s={...s,...appliquerCommandeFinanciere(s,c)};return s;};
const btn=n=>page.getByRole('button',{name:n,exact:true}).filter({visible:true}),det=n=>page.getByRole('button',{name:new RegExp('^Détailler '+n)}).filter({visible:true}),state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('miniF4-storage-v2')).state),argent=s=>s.replace(/\s/g,''),key=()=>page.locator('[data-testid=f4-key-value]').filter({visible:true}),shot=async n=>{await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="f4-reading-sheet"] div[style*="transform"]')].filter(e=>e.getClientRects().length).every(e=>Number(getComputedStyle(e).opacity)>=.99));return page.screenshot({path:path.join(out,n+'.png'),animations:'disabled',timeout:60000});};
async function ouvrir(s=seed(),width=375,height=812){// Chaque profil utilise son navigateur pour libérer la mémoire entre les scénarios.
if(context)await context.close();if(browser)await browser.close();browser=await pw.chromium.launch({channel:'msedge',headless:true,timeout:60000});context=await browser.newContext({viewport:{width,height},locale:'fr-FR',timezoneId:'Africa/Douala'});await context.addInitScript(s=>{if(!sessionStorage.getItem('ecarts-seed')){localStorage.setItem('miniF4-storage-v2',JSON.stringify({version:0,state:s}));sessionStorage.setItem('ecarts-seed','1');}},s);page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>report.errors.push(e.message));await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});report.bundles=[...new Set([...(report.bundles||[]),...await page.locator('script[src]').evaluateAll(es=>es.map(e=>new URL(e.src).pathname))])];await btn('Consulter le solde disponible').waitFor();}
async function test(name,fn){if(process.env.F4_QA_ONLY&&!new RegExp(process.env.F4_QA_ONLY).test(name))return;const start=Date.now();try{const detail=await fn();report.checks.push({name,pass:true,ms:Date.now()-start,detail});console.log('PASS',name,JSON.stringify(detail||''));}catch(e){report.checks.push({name,pass:false,error:e.stack});throw e;}}
async function ecarts(){await btn('Explorer les imprévus et économies').click();}
async function sourceTelephone(){await ecarts();await btn('Voir la composition des imprévus').click();await det('Hors plan').click();await det('Téléphone recette').click();await btn('Ouvrir le paiement source').click();}



(async()=>{try{
 await fs.mkdir(out,{recursive:true});
 for(const width of [320,375,414])await test('SA-01 Suggestions et clavier '+width,async()=>{
  const s=seed(false);s.charges=[{id:'repas',libelle:'Repas du jour',montant:500,type:'Variable',periode:'Ponctuel',dateSpecifique:today}];s.preferencesSaisie={clavierAuto:false};
  await ouvrir(s,width);await page.getByRole('tab',{name:'Saisir une opération',exact:true}).click();
  const input=page.getByRole('textbox',{name:'Saisie naturelle',exact:true});
  await input.fill('500 re');
  await btn('Compléter Repas du jour').waitFor();
  assert.equal(await page.getByTestId('f4-saisie-validation').count(),0);
  assert((await page.getByTestId('f4-saisie-suggestions').getByRole('button').count())<=3);
  await shot('suggestions-'+width);
  await input.press('Space');assert.equal(await input.inputValue(),'500 re ');
  await input.fill('500 re');await btn('Compléter Repas du jour').click();
  assert.equal(await input.inputValue(),'Repas du jour');
  assert.equal((await state()).soldeActuel,500000);
  await input.focus();await input.press('Enter');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('miniF4-storage-v2')).state.soldeActuel===499500);
  assert.equal(await btn('Raccourci Repas du jour').count(),0);
  await page.getByTestId('f4-saisie-validation').waitFor();
  await shot('saisie-'+width);
 });
 await test('SA-02 Fenêtres et icônes mémorisées',async()=>{
  await ouvrir(seed(false));await btn('Réglages').click();
  await btn('Apparence et réglages').click();await btn('Apparence').click();await btn('Icônes').click();
  await btn('F4 Ludique').click();assert.equal((await state()).preferencesIcones.style,'ludique');
  await shot('styles-icones');
  await btn('Personnaliser une catégorie').click();await btn('Transport').click();await btn('Icône Bus').click();
  assert.equal((await state()).preferencesIcones.categories.transport,'bus');
  await page.reload();assert.equal((await state()).preferencesIcones.style,'ludique');assert.equal((await state()).preferencesIcones.categories.transport,'bus');
  await btn('Consulter le solde disponible').click();
  await page.getByTestId('f4-sheet-embleme').waitFor();
  const fond=await page.getByTestId('f4-reading-sheet').evaluate(e=>getComputedStyle(e).backgroundImage);
  assert(fond.includes('linear-gradient'));
  await shot('fiche-solde');
 });
 report.complete=true;
}catch(e){report.complete=false;report.failure=e.stack;console.error(e.stack);if(page)await page.screenshot({path:path.join(out,'echec.png')}).catch(()=>{});process.exitCode=1;}
finally{if(browser)await browser.close();await fs.writeFile(path.join(out,'recette-navigateur.json'),JSON.stringify(report,null,2));}
})();
