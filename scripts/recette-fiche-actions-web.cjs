const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.env.F4_PLAYWRIGHT||path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
const {appliquerCommandeFinanciere}=require('../.recette/domain/operations'),{programmesVides}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
const url=process.argv[2]||'http://127.0.0.1:18088/',out=path.resolve(__dirname,process.env.F4_QA_OUTPUT||'../docs/fiche-actions-depense/navigateur');
const report={url,selection:process.env.F4_QA_ONLY||'tous',checks:[],errors:[],fixture:'Données fictives de recette, profils de navigateur isolés ; aucune donnée personnelle utilisée.'};let browser,page,context;
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Douala',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),plus=n=>{const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const seed=(paid=true)=>{let s={onboardingDone:true,soldeActuel:500000,charges:[{id:'transport',libelle:'Transport recette',montant:5000,type:'Fixe',periode:'Ponctuel',dateSpecifique:today}],entrees:[],engagements:[],besoins:[],validations:[],reglements:[],imprevus:[],journal:[],investissements:[],epargnesRegulieres:[],ecartsNonJustifies:[],epargne:{solde:0,transferts:[]},programmes:programmesVides(),suiviFinancier:registreVide(),horizonResultats:{mode:'fixe',mois:1,finISO:plus(30)}};if(paid)for(const c of [{id:'transport-paye',type:'payer',libelle:'Transport recette',montant:8000,dateISO:today,source:{type:'charge',id:'transport',dateISO:today}},{id:'telephone-paye',type:'payer',libelle:'Téléphone recette',montant:8000,dateISO:today}])s={...s,...appliquerCommandeFinanciere(s,c)};return s;};
const btn=n=>page.getByRole('button',{name:n,exact:true}).filter({visible:true}),det=n=>page.getByRole('button',{name:new RegExp('^Détailler '+n)}).filter({visible:true}),state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('miniF4-storage-v2')).state),argent=s=>s.replace(/\s/g,''),key=()=>page.locator('[data-testid=f4-key-value]').filter({visible:true}),shot=async n=>{await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="f4-reading-sheet"] div[style*="transform"]')].filter(e=>e.getClientRects().length).every(e=>Number(getComputedStyle(e).opacity)>=.99));await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid^=\"f4-correction-\"]')].filter(e=>e.getClientRects().length).every(e=>Number(getComputedStyle(e).opacity)>=.99));return page.screenshot({path:path.join(out,n+'.png'),animations:'disabled',timeout:60000});};
async function ouvrir(s=seed(),width=375,height=812){// Chaque profil utilise son navigateur pour libérer la mémoire entre les scénarios.
if(context)await context.close();if(browser)await browser.close();browser=await pw.chromium.launch({channel:'msedge',headless:true,timeout:60000});context=await browser.newContext({viewport:{width,height},locale:'fr-FR',timezoneId:'Africa/Douala'});await context.addInitScript(s=>{if(!sessionStorage.getItem('ecarts-seed')){localStorage.setItem('miniF4-storage-v2',JSON.stringify({version:0,state:s}));sessionStorage.setItem('ecarts-seed','1');}},s);page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>report.errors.push(e.message));await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});report.bundles=[...new Set([...(report.bundles||[]),...await page.locator('script[src]').evaluateAll(es=>es.map(e=>new URL(e.src).pathname))])];await btn('Consulter le solde disponible').waitFor();}
async function test(name,fn){if(process.env.F4_QA_ONLY&&!new RegExp(process.env.F4_QA_ONLY).test(name))return;const start=Date.now();try{const detail=await fn();report.checks.push({name,pass:true,ms:Date.now()-start,detail});console.log('PASS',name,JSON.stringify(detail||''));}catch(e){report.checks.push({name,pass:false,error:e.stack});throw e;}}
async function ecarts(){await btn('Explorer les imprévus et économies').click();}
async function sourceTelephone(){await ecarts();await btn('Voir la composition des imprévus').click();await det('Hors plan').click();await det('Téléphone recette').click();await btn('Ouvrir le paiement source').click();}



function normal(){const s=seed(false);s.charges=[{id:'repas',libelle:'Repas',categorie:'Repas',montant:1000,type:'Variable',periode:'Tous les jours',dateDebut:today,dateEffet:today}];s.entrees=[{id:'salaire',libelle:'Salaire certain',montant:20000,periode:'Ponctuel',dateSpecifique:plus(5),certain:true}];return s;}
async function plan(){await page.getByRole('tab',{name:'Plan',exact:true}).click();}
async function long(locator){await locator.scrollIntoViewIfNeeded();await locator.hover();const box=await locator.boundingBox();assert(box);await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await btn('Voir la fiche de dépense').waitFor({timeout:6000});await page.mouse.up();}
async function menu(){await plan();await long(page.getByTestId('f4-expense-card').first());await btn('Voir la fiche de dépense').waitFor();}
async function appliquer(){await btn('Valider et appliquer').click();await btn('Confirmer les corrections').click();await btn('Terminer le plan').click();}
async function dates(du,au){await page.getByLabel('Début de la mesure',{exact:true}).fill(du);await page.getByLabel('Fin de la mesure',{exact:true}).fill(au);await btn('Continuer').click();}
(async()=>{try{
 await fs.mkdir(out,{recursive:true});
 for(const width of [320,375,414])await test('FAW-01 Appui long sans paiement '+width,async()=>{
  await ouvrir(normal(),width);await menu();
  for(const nom of ['Modifier','Décaler','Suspendre','Fractionner','Supprimer'])await btn(nom).waitFor();
  assert.equal(await btn('Payer maintenant').count(),0);assert.equal((await state()).soldeActuel,500000);
  await shot('menu-'+width);await btn('Fermer la fiche').click();
  await page.getByTestId('f4-expense-card').first().click();await btn('Payer maintenant').waitFor();
 });
 await test('FAW-02 Fiche courte et conditionnelle',async()=>{
  await ouvrir(normal());await menu();await btn('Voir la fiche de dépense').click();
  await page.getByTestId('f4-depense-identite').waitFor();const texte=await page.getByTestId('f4-reading-sheet').last().innerText();
  assert(texte.includes('Tous les jours'));assert(!texte.includes('aucune exception'));assert(!texte.includes('Exceptions (0)'));assert.equal(await page.getByTestId('f4-depense-impact').count(),0);
  await shot('fiche-recurrente');await btn('Ajuster cette dépense').click();await btn('Réduire le montant').waitFor();
 });
 await test('FAW-03 Décalage direct, simulation puis validation',async()=>{
  await ouvrir(normal());await menu();await btn('Décaler').click();
  await page.getByLabel('Date envisagée',{exact:true}).fill(plus(2));await btn('Je peux modifier cette dépense').click();await btn('Voir l’effet').click();
  await btn('Valider et appliquer').waitFor();assert.equal((await state()).soldeActuel,500000);
  await shot('decalage-resultat');await appliquer();
  const s=await state();assert.equal(s.validations.length,0);assert.equal(s.plansAjustement[0].phase,'applique');assert(s.journal.length);
 });
 await test('FAW-04 Suspension bornée puis reprise',async()=>{
  await ouvrir(normal());await menu();await btn('Suspendre').click();await dates(plus(1),plus(4));
  await btn('Cette dépense ne sera pas due pendant cette période').click();await btn('Voir l’effet').click();await appliquer();
  const s=await state();assert.equal(s.charges[0].periodesExclusion[0].dateDebut,plus(1));assert.equal(s.charges[0].periodesExclusion[0].dateFin,plus(4));assert.equal(s.soldeActuel,500000);assert.equal(s.validations.length,0);
 });
 await test('FAW-05 Remplacement temporaire du rythme',async()=>{
  await ouvrir(normal());await menu();await btn('Modifier').click();await btn('Une période particulière').click();await btn('Remplacer temporairement').click();
  await btn('Hebdomadaire').click();await btn('Continuer avec cette fréquence').click();await dates(plus(1),plus(10));
  await page.getByLabel('Nouveau montant envisagé (FCFA)',{exact:true}).fill('500');await btn('Vérifier ce montant').click();await btn('Voir l’effet').click();
  assert.equal((await state()).plansAjustement[0].modifications[0].regle.remplacement.periode,'Hebdomadaire');assert.equal((await state()).soldeActuel,500000);
  await shot('remplacement-resultat');await appliquer();assert.equal((await state()).charges[0].periodesException[0].remplacement.periode,'Hebdomadaire');
 });
 await test('FAW-06 Retrait futur confirmé, historique conservé',async()=>{
  await ouvrir(normal());await menu();await btn('Supprimer').click();await btn('Les échéances futures').click();
  await page.getByLabel('Retirer à partir du',{exact:true}).fill(plus(3));assert.equal(await page.getByLabel('Nouveau montant envisagé (FCFA)',{exact:true}).count(),0);
  await btn('Je confirme qu’aucune obligation ne restera due').click();await btn('Voir l’effet').click();await appliquer();
  const s=await state();assert.equal(s.charges[0].montant,0);assert.equal(s.charges[0].dateEffet,plus(3));assert.equal(s.soldeActuel,500000);assert.equal(s.validations.length,0);assert(s.journal.length);
 });
 await test('FAW-07 Fin liée à une entrée réellement déclarée',async()=>{
  const s=normal();s.entrees.push({id:'inc',libelle:'Prime incertaine',montant:10000,periode:'Ponctuel',dateSpecifique:plus(2),certain:false});
  await ouvrir(s);await menu();await btn('Suspendre').click();await btn('Choisir une date liée à mes finances').click();await btn('Une entrée financière certaine').click();
  assert.equal(await btn('Prime incertaine').count(),0);await btn('Salaire certain').click();assert.equal(await page.getByLabel('Fin de la mesure',{exact:true}).inputValue(),plus(5));
 });

 await test('FAW-08 Petit écran et menu accessible',async()=>{
  await ouvrir(normal(),320,568);await page.emulateMedia({reducedMotion:'reduce'});await menu();
  const pied=await btn('Voir la fiche de dépense').boundingBox();assert(pied.y>=0&&pied.y+pied.height<=568);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await btn('Supprimer').click();await page.getByText('Cette action retire uniquement les montants encore prévus. Confirmez que rien ne restera dû.',{exact:true}).waitFor();
  assert.equal((await state()).validations.length,0);await shot('petit-ecran');
 });
 await test('FAW-09 Mini F4 conserve son compte et son rapport',async()=>{
  const {appliquerCommandeProgramme}=require('../.recette/programmes/commands');let s=normal();
  for(const c of [{id:'creer-mini',type:'creer',titre:'Mission recette',budget:50000,debutISO:today,finISO:plus(7),mode:'transfert',interfaceF4:true},{id:'fonds-mini',type:'mouvement',mouvement:{nature:'apport',source:'externe',destination:'mini',montant:50000,dateISO:today,statut:'confirme',certain:true}},{id:'ligne-mini',type:'ligne',ligne:{id:'mini-repas',nature:'depense',libelle:'Repas mission',montant:1000,dateISO:today,frequence:'Tous les jours',payeur:'programme',rubrique:'charge',configuration:{id:'mini-repas',libelle:'Repas mission',montant:1000,type:'Variable',periode:'Tous les jours',dateDebut:today,dateEffet:today}}}])s={...s,...appliquerCommandeProgramme(s,{programmeId:'mini',...c})};
  await ouvrir(s);await btn('Mes programmes').click();await btn('Ouvrir Mission recette').click();await menu();await btn('Décaler').click();
  await page.getByLabel('Date envisagée',{exact:true}).fill(plus(2));await btn('Je peux modifier cette dépense').click();await btn('Voir l’effet').click();await appliquer();
  const n=await state();assert.equal(n.soldeActuel,s.soldeActuel);assert.deepEqual(n.charges,s.charges);assert.equal(n.plansAjustement[0].contexte,'mini');assert.equal(n.programmes.operations.length,0);
  await shot('mini-rapport-conserve');
 });

 await test('FAW-10 Depuis un paiement, ajuster les occurrences futures',async()=>{
  let s=normal();s={...s,...appliquerCommandeFinanciere(s,{id:'paye',type:'payer',libelle:'Repas',montant:1000,dateISO:today,source:{type:'charge',id:'repas',dateISO:today}})};
  await ouvrir(s);await page.getByRole('tab',{name:'Suivi',exact:true}).click();await btn('Historique et journal').click();await btn('Historique des opérations').click();
  await long(page.getByTestId('f4-chronologie-operation').filter({hasText:'Repas'}).first());await btn('Voir la fiche de dépense').click();await btn('Ajuster cette dépense').click();await btn('Réduire le montant').click();
  await page.getByLabel('Nouveau montant envisagé (FCFA)',{exact:true}).waitFor();assert.equal((await state()).soldeActuel,s.soldeActuel);assert.deepEqual((await state()).validations,s.validations);
 });
 await test('FAW-11 Deux groupes de jours dans le même ajustement',async()=>{
  await ouvrir(normal());await menu();await btn('Modifier').click();await btn('Une période particulière').click();await btn('Certains jours seulement').click();await dates(plus(1),plus(14));
  await page.getByLabel('Nouveau montant envisagé (FCFA)',{exact:true}).fill('500');await btn('Jours : Tous les jours').click();await btn('Autres jours').click();await btn('Autres jours').click();await btn('Samedi').click();await btn('Vérifier ce montant').click();
  await btn('Ajouter un autre groupe de jours').click();await page.getByLabel('Nouveau montant envisagé (FCFA)',{exact:true}).fill('2000');await btn('Jours : Tous les jours').click();for(let i=0;i<3;i++)await btn('Autres jours').click();await btn('Dimanche').click();await btn('Vérifier ce montant').click();await btn('Voir l’effet').click();
  const m=(await state()).plansAjustement[0].modifications;assert.equal(m.length,2);assert.deepEqual(m.map(m=>m.regle.jours),['Samedi','Dimanche']);assert.equal((await state()).validations.length,0);
 });
 await test('FAW-12 Fractionnement direct et total conservé',async()=>{
  await ouvrir(normal());await menu();await btn('Fractionner').click();await page.getByLabel('Première fraction (FCFA)',{exact:true}).fill('400');await page.getByLabel('Date de la seconde fraction',{exact:true}).fill(plus(3));await btn('Je peux modifier cette dépense').click();await btn('Voir l’effet').click();
  const p=(await state()).plansAjustement[0];assert.equal(p.modifications[0].fractions.reduce((n,f)=>n+f.montant,0),1000);assert.equal((await state()).soldeActuel,500000);
 });
 await test('FAW-13 Report de plusieurs échéances sans doublon',async()=>{
  await ouvrir(normal());await menu();await btn('Décaler').click();await btn('Décaler plusieurs échéances').click();
  await page.getByTestId('f4-option').filter({visible:true}).nth(0).click();await page.getByTestId('f4-option').filter({visible:true}).nth(1).click();
  await btn('Garder les échéances choisies').click();await page.getByLabel('Date envisagée',{exact:true}).fill(plus(4));await btn('Je peux modifier cette dépense').click();await btn('Voir l’effet').click();
  const m=(await state()).plansAjustement[0].modifications;assert.equal(m.length,2);assert.equal(new Set(m.map(m=>m.cible.dateISO)).size,2);assert(m.every(m=>m.nouvelleDateISO===plus(4)));assert.equal((await state()).validations.length,0);
 });
 assert.deepEqual(report.errors,[]);report.complete=true;
}catch(e){report.complete=false;report.failure=e.stack;console.error(e.stack);if(page)await page.screenshot({path:path.join(out,'echec.png')}).catch(()=>{});process.exitCode=1;}
finally{if(browser)await browser.close();await fs.writeFile(path.join(out,'recette-navigateur.json'),JSON.stringify(report,null,2));}
})();
