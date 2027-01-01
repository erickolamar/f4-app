const assert=require('node:assert/strict'),{lireRemise}=require('../.recette/domain/course'),{analyserSaisie}=require('../.recette/domain/saisieAvancee'),{appliquerCommandeFinanciere}=require('../.recette/domain/operations'),{calculerResultats}=require('../.recette/domain/resultats'),{dateEngagement}=require('../.recette/domain/resteDu');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const now=new Date().toISOString();
const racine=()=>({soldeActuel:100000,charges:[],entrees:[],engagements:[],besoins:[],epargnesRegulieres:[],validations:[],reglements:[],imprevus:[],investissements:[],journal:[],epargne:{solde:0,transferts:[]},suiviFinancier:{commandes:[],decisions:[],encaissements:[],repartitions:[]},programmes:{items:[],operations:[],mouvements:[],commandes:[]}});
const faire=(r,c)=>({...r,...appliquerCommandeFinanciere(r,{now,...c})});
const {jourISO}=require('../.recette/programmes/finance');
const aujourdhui=jourISO(),fin=jourISO(new Date(Date.now()+30*864e5));
const du=(r,id,montant,date=aujourdhui)=>faire(r,{id,type:'payer',libelle:'achat mandarine',montant,dateISO:date,du:{libelle:'Dû à Arnaud · achat mandarine',montant:1000}});
const aPayer=r=>calculerResultats(r,fin).plan.resteDu;
const source=r=>({type:'engagement',id:r.engagements[0].id,dateISO:dateEngagement(r,r.engagements[0])});

test('PRO-01 « pour » donne le motif, avant ou après le nom',()=>{
 for(const t of ['2000 sur 3000 arnaud pour achat mandarine','achat mandarine 2000 sur 3000 arnaud']){const q=lireRemise(t);assert.deepEqual([q.texte,q.nom,q.remis,q.cout,q.du,q.rendre],['achat mandarine 2000','Arnaud',2000,3000,1000,0],t);}
 assert.equal(lireRemise('2000 sur 3000 arnaud pour achat mandarine').motif,'achat mandarine');
 const r=lireRemise('3000 sur 2000 arnaud');assert.deepEqual([r.rendre,r.du],[1000,0]);
});
test('PRO-02 Montant seul et prévision',()=>{
 assert.equal(analyserSaisie('3000 mandarine',aujourdhui,[]).montant,3000);
 assert.equal(analyserSaisie('3000 mandarine demain',aujourdhui,[]).prevue,true);
});
test('PRO-03 Le reste sans date compte dans « À payer », sans rien écrire sur l’engagement',()=>{
 const r=du(racine(),'a1',2000);
 assert.equal(r.engagements[0].datePrevueRemb,undefined);assert.equal(dateEngagement(r,r.engagements[0]),aujourdhui);
 assert.deepEqual([r.soldeActuel,aPayer(r)],[98000,1000]);
});
test('PRO-04 Un reste ancien, déjà enregistré, reste compté',()=>{
 const hier=jourISO(new Date(Date.now()-90*864e5));assert.equal(aPayer(du(racine(),'a1',2000,hier)),1000);
});
test('PRO-05 Le reste se paie en partie puis en entier, sans double compte',()=>{
 let r=du(racine(),'a1',2000);
 r=faire(r,{id:'p1',type:'payer',libelle:'Dû à Arnaud',montant:400,dateISO:aujourdhui,source:source(r)});assert.deepEqual([r.soldeActuel,aPayer(r)],[97600,600]);
 r=faire(r,{id:'p2',type:'payer',libelle:'Dû à Arnaud',montant:600,dateISO:aujourdhui,source:source(r)});assert.deepEqual([r.soldeActuel,aPayer(r)],[97000,0]);
});
test('PRO-06 Annuler l’achat retire aussi son reste',()=>{
 const r=faire(du(racine(),'a1',2000),{id:'x',type:'annuler_paiement',validationId:'a1',motif:'erreur'});assert.deepEqual([r.soldeActuel,r.engagements.length,aPayer(r)],[100000,0,0]);
});
const {ecrireListe}=require('../.recette/domain/listes');
const ligne=(id,libelle,montant,versements=[])=>({id,libelle,quantite:1,prix:montant,montant,versements});
test('PRO-07 Cocher les 2 000 déjà payés ne bouge aucun argent et laisse 1 000 à payer',()=>{
 let r=du(racine(),'a1',2000);
 const paye=[{operationId:'a1',dateISO:aujourdhui,dateHeure:now,montant:1500}],autre=[{operationId:'a1',dateISO:aujourdhui,dateHeure:now,montant:500}];
 const liste={id:'controle-a1',contexte:'personnel',titre:'achat mandarine',dateISO:aujourdhui,pointage:true,source:source(r),figees:['a1'],lignes:[ligne('m','Mandarine',1500,paye),ligne('c','Citron',500,autre),ligne('s','Sachet',1000)]};
 r={...r,...ecrireListe(r,liste,'g1',now)};
 assert.deepEqual([r.soldeActuel,r.validations.length,r.engagements[0].montant,aPayer(r)],[98000,1,1000,1000]);
});
test('PRO-08 L’espace ne remplace aucun mot dans « … sur … » ni après « pour »',()=>{
 const {proposerSaisie,lireEspace}=require('../.recette/domain/propositionSaisie');
 const noms=[{libelle:'achat mandarine',montant:2000,nature:'sortie',origine:'dernier'},{libelle:'Transport',montant:500,nature:'sortie',origine:'dernier'}];
 const lire=t=>{const r=lireRemise(t);return analyserSaisie(r?r.texte:t,aujourdhui,[]);};
 const proposer=t=>proposerSaisie(t,lire,noms);
 const ecrire=phrase=>{let champ='';for(const c of phrase){const e=lireEspace(champ,champ+c,proposer);champ=e?e.texte:champ+c;}return champ;};
 for(const t of ['2000 sur 3000 Arnaud pour achat mandarine','2000 sur 3000 arnaud achat mandarine','1500 course pour achat mandarine'])assert.equal(ecrire(t),t);
 assert.equal(proposer('tran').libelle,'Transport');
});
test('PRO-09 Ordre libre : payé, objet, personne, « sur » total',()=>{
 const lu=t=>{const q=lireRemise(t);return q&&[q.texte,q.nom,q.du,q.rendre];};
 for(const t of ['2000 achat mandarine chez arnaud sur 3000','achat mandarine 2000 sur 3000 chez arnaud','chez arnaud 2000 achat mandarine sur 3000','2000 sur 3000 achat mandarine chez arnaud','achat mandarine 2000 chez arnaud sur 3000','2000 achat mandarine sur 3000 à arnaud','2000 achat mandarine à Arnaud sur 3000'])assert.deepEqual(lu(t),['achat mandarine 2000','Arnaud',1000,0],t);
 assert.deepEqual(lu('3000 mandarine chez arnaud sur 2000'),['mandarine 2000','Arnaud',0,1000]);
 assert.deepEqual(lu('2000 sac de riz sur 3000'),['sac de riz 2000',undefined,1000,0]);
 for(const t of ['3000 mandarine chez arnaud','2000 crédit sur 3 mois','2000 2 sacs sur 3000','taxi sur 3000'])assert.equal(lireRemise(t),undefined,t);
});
test('PRO-10 Tapée lettre par lettre, la phrase en ordre libre reste intacte',()=>{
 const {proposerSaisie,lireEspace}=require('../.recette/domain/propositionSaisie');
 const noms=[{libelle:'achat mandarine',montant:2000,nature:'sortie',origine:'dernier'},{libelle:'Transport',montant:500,nature:'sortie',origine:'dernier'}];
 const proposer=t=>proposerSaisie(t,x=>{const r=lireRemise(x);return analyserSaisie(r?r.texte:x,aujourdhui,[]);},noms);
 const ecrire=phrase=>{let champ='';for(const c of phrase){const e=lireEspace(champ,champ+c,proposer);champ=e?e.texte:champ+c;}return champ;};
 assert.equal(ecrire('2000 achat mandarine chez arnaud sur 3000'),'2000 achat mandarine chez arnaud sur 3000');
 assert.equal(ecrire('tran '),'Transport ');
 noms.push({libelle:'Dû à Arnaud · achat mandarine',montant:1000,nature:'sortie',origine:'prévu'});noms.shift();
 assert.equal(ecrire('3000 mandarine chez arnaud sur 2000'),'3000 mandarine chez arnaud sur 2000');
 assert.equal(proposer('3000 mandarine chez arnaud sur 2000'),undefined);
});
test('PRO-11 Avec une date passée, le reste à payer n’est plus perdu',()=>{
 const ref='2027-01-01',lu=t=>{const q=lireRemise(t,ref);return q&&[q.texte,q.nom,q.du];};
 for(const t of ['2000 sur 3000 arnaud hier','hier 2000 mandarine chez arnaud sur 3000','2000 mandarine chez arnaud sur 3000 hier','2000 mandarine hier chez arnaud sur 3000']){const q=lu(t);assert.ok(q&&q[0].endsWith('31/12/2026')&&q[1]==='Arnaud'&&q[2]===1000,t+' '+JSON.stringify(q));}
 for(const [t,d] of [['avant-hier','30/12/2026'],['lundi dernier','28/12/2026'],['le 28 décembre','28/12/2026'],['28/12/2026','28/12/2026']])assert.deepEqual(lu('2000 mandarine chez arnaud sur 3000 '+t),['mandarine 2000 '+d,'Arnaud',1000],t);
 const a=analyserSaisie(lireRemise('2000 mandarine sur 3000 hier',ref).texte,ref,[]);assert.deepEqual([a.libelle,a.montant,a.dateISO],['mandarine',2000,'2026-12-31']);
});
test('PRO-12 « reste lundi » date le solde ; une date seule date l’achat',()=>{
 const ref='2027-01-01',{achatAVenir}=require('../.recette/domain/course'),lu=t=>{const q=lireRemise(t,ref);return q&&[q.texte,q.nom,q.du,q.rendre,q.echeance];};
 for(const t of ['2000 sur 3000 arnaud reste lundi','reste lundi 2000 sur 3000 arnaud','2000 sur 3000 arnaud le reste à payer lundi'])assert.deepEqual(lu(t),['Course 2000','Arnaud',1000,0,'2027-01-04'],t);
 assert.deepEqual(lu('2000 sur 3000 arnaud hier reste lundi'),['Course 2000 31/12/2026','Arnaud',1000,0,'2027-01-04']);
 assert.deepEqual(lu('3000 sur 2000 arnaud reste demain'),['Course 2000','Arnaud',0,1000,'2027-01-02']);
 assert.deepEqual(lu('2000 mandarine chez arnaud sur 3000 reste le 15 janvier'),['mandarine 2000','Arnaud',1000,0,'2027-01-15']);
 assert.deepEqual(lu('2000 sur 3000 arnaud hier'),['Course 2000 31/12/2026','Arnaud',1000,0,undefined]);
 assert.equal(lireRemise('2000 sur 3000 arnaud lundi',ref),undefined);assert.equal(achatAVenir('2000 sur 3000 arnaud lundi',ref),'lundi');
 assert.equal(achatAVenir('2000 sur 3000 arnaud reste lundi',ref),undefined);
 const r=faire(racine(),{id:'a1',type:'payer',libelle:'mandarine',montant:2000,dateISO:aujourdhui,du:{libelle:'Dû à Arnaud · mandarine',montant:1000,datePrevueRemb:fin}});
 assert.deepEqual([r.soldeActuel,r.engagements[0].datePrevueRemb],[98000,fin]);
});
test('PRO-13 Petits montants et noms composés en fin de phrase',()=>{
 const lu=t=>{const q=lireRemise(t);return q&&[q.texte,q.nom,q.du];};
 assert.deepEqual(lu('50 bonbon chez arnaud sur 75'),['bonbon 50','Arnaud',25]);
 assert.equal(lu('2 sacs chez arnaud sur 3000'),undefined);
 assert.deepEqual(lu('2000 mandarine sur 3000 chez maman Rose'),['mandarine 2000','Maman Rose',1000]);
 assert.deepEqual(lu('2000 sur 3000 chez maman rose'),['Course 2000','Maman rose',1000]);
 assert.deepEqual(lu('2000 sur 3000 chez arnaud pour achat mandarine'),['achat mandarine 2000','Arnaud',1000]);
 assert.deepEqual(lu('2000 sur 3000 achat mandarine chez arnaud'),['achat mandarine 2000','Arnaud',1000]);
});
console.log(n+' contrôles du protocole de saisie');
