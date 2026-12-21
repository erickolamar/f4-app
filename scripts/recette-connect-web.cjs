const path=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const pw=require(path.resolve(path.dirname(process.execPath),'../node_modules/playwright'));
const {programmesVides}=require('../.recette/programmes/finance');
const {registreVide}=require('../.recette/domain/resultatsTypes');
process.env.F4_DIST='dist-connect';process.env.PORT='0';process.env.HOST='127.0.0.1';
process.env.F4_DB=path.resolve('.recette','test-'+randomUUID()+'.sqlite');
const server=require('./serve-web.cjs');
const seed={onboardingDone:true,soldeActuel:320000,charges:[],entrees:[],engagements:[],besoins:[],investissements:[],epargnesRegulieres:[],validations:[],reglements:[],imprevus:[],journal:[],programmes:programmesVides(),suiviFinancier:registreVide(),ecartsNonJustifies:[],epargne:{solde:0,transferts:[]}};
let browser;const errors=[];
async function setup(width,name){
 const ctx=await browser.newContext({viewport:{width,height:812},locale:'fr-FR',timezoneId:'Africa/Douala'});
 await ctx.addInitScript(s=>{if(!localStorage.getItem('miniF4-storage-v2'))localStorage.setItem('miniF4-storage-v2',JSON.stringify({version:0,state:s}))},seed);
 const p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
 const button=n=>p.getByRole('button',{name:n,exact:typeof n==='string'}).filter({visible:true}).first();
 const click=n=>button(n).click(),field=(l,v)=>p.getByLabel(l,{exact:true}).filter({visible:true}).first().fill(v);
 const tab=n=>p.getByRole('tab',{name:n,exact:true}).click();
 const check=async key=>{await p.waitForTimeout(220);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:path.resolve('.recette',key+'-'+width+'.png')})};
 const refresh=async()=>{if(await button('Mes espaces Connect').isVisible())await click('Mes espaces Connect');await tab('Activité');const response=p.waitForResponse(r=>r.url().endsWith('/api/connect')&&r.request().postDataJSON().type==='sync');await click('Actualiser');await response;await p.waitForTimeout(220)};
 const solde=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('miniF4-storage-v2')).state.soldeActuel);
 await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 await click('Accueil général F4');await p.getByText('F4 Connect',{exact:true}).first().click();
 const pwd=randomUUID();await field('Prénom visible',name);await field('Identifiant Connect',name);await field('Mot de passe',pwd);await click('Créer mon compte');await button('Mon profil Connect').waitFor();
 await check('connect-home');console.log('PASS inscription',width);
 return {ctx,p,click,button,field,tab,check,refresh,solde,pwd};
}
(async()=>{
 try{
 browser=await pw.chromium.launch({channel:'msedge',headless:true});
 const a=await setup(375,'Arnaud'),b=await setup(320,'Diane'),c=await setup(414,'Martin');
 await a.click('Inviter un proche');await a.field('Identifiant Connect du proche','Diane');await a.click('Envoyer l’invitation');await a.button('Annuler la demande').waitFor();
 await b.refresh();await b.tab('Connexions');await b.click('Accepter la connexion');await b.button('Arnaud').waitFor();
 await a.refresh();await a.tab('Espaces');await a.click('Créer un espace');await a.click('Foyer');
 await a.field('Nom de l’espace','Foyer Banaken');await a.field('Première dépense','Loyer');await a.field('Montant en FCFA','100000');await a.click('Choisir le participant');await a.click('Diane');await a.click('Gérer les échéances');await a.click('Envoyer l’invitation');await a.button('Foyer Banaken').waitFor();
 await b.refresh();await b.click('Foyer Banaken');await b.click('Accepter l’invitation');await b.button('Loyer').waitFor();
 await a.refresh();await a.tab('Espaces');await a.button('Contribuer au foyer').waitFor();await a.check('foyer');
 await a.click('Contribuer au foyer');await a.click('Envoyer pour confirmation');await a.button(/Contribution/).waitFor();assert.equal(await a.solde(),320000);
 await b.refresh();await b.click(/Contribution/);await b.click('Confirmer la réception');await b.button(/Contribution/).waitFor();await b.tab('Espaces');await b.click('Ouvrir le foyer');await b.click('Loyer');await b.click('Payer');await b.field('Montant en FCFA','70000');await b.click('Valider le paiement');await b.button('Bilan et opérations').waitFor();await b.click('Bilan et opérations');await b.check('bilan');
 await a.refresh();assert.equal(await a.solde(),220000);assert.equal(await b.solde(),320000);
 await a.tab('Espaces');await a.check('foyer-paye');await a.click('Faire un don personnel');await a.click('Diane');await a.field('Montant en FCFA','10000');await a.click('Envoyer pour confirmation');await a.button('Don à Diane').waitFor();
 await b.click('Mes espaces Connect');await b.refresh();await b.click('Don de Arnaud');await b.click('Confirmer la réception');await b.button('Don de Arnaud').waitFor();
 await a.refresh();assert.equal(await a.solde(),210000);assert.equal(await b.solde(),330000);
 await c.refresh();assert.equal(await c.solde(),320000);assert(!/Banaken|Arnaud|Diane/.test(await c.p.locator('body').innerText()));
 await a.p.reload({waitUntil:'domcontentloaded'});await a.click('Accueil général F4');await a.p.getByText('F4 Connect',{exact:true}).first().click();await a.button('Foyer Banaken').waitFor();assert.equal(await a.solde(),210000);
 console.log('PASS Foyer, règlement partiel, don, confidentialité et rechargement');
 await a.click('＋ Créer');await a.click('Programme confié');
 await a.field('Nom de l’espace','Travaux à Douala');await a.field('Première dépense','Matériaux');await a.field('Montant en FCFA','100000');await a.click('Choisir le participant');await a.click('Diane');await a.click('Envoyer l’invitation');await a.button('Travaux à Douala').waitFor();
 await b.refresh();await b.click('Travaux à Douala');await b.click('Accepter l’invitation');await b.button('Matériaux').waitFor();
 await a.refresh();await a.tab('Espaces');await a.click('Travaux à Douala');await a.click('Financer le programme');await a.click('Envoyer pour confirmation');await a.button(/Contribution · Travaux/).waitFor();
 await b.refresh();await b.click(/Contribution · Travaux/);await b.click('Confirmer la réception');await b.button(/Contribution · Travaux/).waitFor();await b.tab('Espaces');await b.click('Travaux à Douala');await b.click('Matériaux');await b.click('Payer');await b.field('Montant en FCFA','70000');await b.click('Valider le paiement');await b.click('Terminer et restituer');await b.click('Proposer la restitution');await b.button(/Voir la confirmation/).waitFor();
 await a.refresh();await a.click(/Restitution · Travaux/);await a.click('Confirmer et clôturer');await a.button(/Restitution · Travaux/).waitFor();await a.tab('Espaces');await a.click('Travaux à Douala');await a.click('Bilan et opérations');await a.check('bilan-mission');
 assert.equal(await a.solde(),140000);assert.equal(await b.solde(),330000);
 await a.click('Mes espaces Connect');await a.click('Foyer Banaken');await a.click('Accès et partage');await a.click('Retirer l’accès');await a.button('Bilan et opérations').waitFor();
 await b.refresh();await b.tab('Espaces');assert.equal(await b.button('Foyer Banaken').count(),0);
 await a.click('Mes espaces Connect');await a.click('Mon profil Connect');await a.click('Se déconnecter');await a.field('Identifiant Connect','Arnaud');await a.field('Mot de passe',a.pwd);await a.click('Me connecter');await a.button('Mon profil Connect').waitFor();
 assert.equal(await a.solde(),140000);assert.deepEqual(errors,[]);console.log('PASS mandat, clôture, restitution, retrait des accès et reconnexion');
 }catch(e){for(const ctx of browser?.contexts()||[])console.log((await ctx.pages()[0].locator('body').innerText()).slice(-430));console.error(e,errors);process.exitCode=1}
 finally{await browser?.close();server.close()}
})();
