const assert=require('node:assert/strict');
const {lireRemise,lireRetour,reglerCourse,abandonnerPret,courseOuverte,SUITE_MONNAIE}=require('../.recette/domain/course');
const {appliquerCommandeFinanciere}=require('../.recette/domain/operations');
const {appliquerCommandeCompte}=require('../.recette/domain/comptes');
const {pretsEnCours}=require('../.recette/domain/motifPret');
const {erreurTransfert,lireTransfert,codesACompleter,poches,codeDe}=require('../.recette/domain/codesComptes');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const jour=new Date().toISOString().slice(0,10),now=jour+'T10:00:00.000Z';
const racine=()=>({soldeActuel:100000,charges:[],entrees:[],engagements:[],besoins:[],validations:[],reglements:[],imprevus:[],investissements:[],journal:[],epargne:{solde:0,transferts:[]},suiviFinancier:{commandes:[],decisions:[],encaissements:[],repartitions:[]},programmes:{items:[],operations:[],mouvements:[]},detailsOperations:{}});
const faire=(r,c)=>({...r,...appliquerCommandeFinanciere(r,{now,...c})});
const remise=r=>{const x=lireRemise('Course 2000 sur 1500 Arnaud');r=faire(r,{id:'a',type:'payer',libelle:'Course',montant:1500,dateISO:jour});return faire(r,{id:'a'+SUITE_MONNAIE,type:'payer',libelle:'Monnaie attendue de Arnaud',montant:x.rendre,dateISO:jour,pret:{nom:x.nom,certain:true}});};
const regler=(r,cout,rendu,id='k'+cout+'-'+rendu)=>({...r,...reglerCourse(r,{id,now,nom:'arnaud',cout,rendu})});
const actives=r=>r.validations.filter(v=>!v.annulePar&&!v.annulationDe);
const depense=r=>actives(r).find(v=>v.id==='a').montantReel;

test('CRS-01b « sur » : somme donnée puis coût ; le sens suit les montants',()=>{
 for(const t of ['Course 2000 sur 1500 Arnaud','Course 2 000 sur 1 500 Arnaud'])assert.deepEqual(lireRemise(t),{texte:'Course 1500',nom:'Arnaud',remis:2000,cout:1500,rendre:500,du:0},t);
 assert.deepEqual(lireRemise('1500 sur 2000'),{texte:'Course 1500',nom:undefined,remis:1500,cout:2000,rendre:0,du:500});
 assert.deepEqual(lireRemise('Riz 1500 sur 2000 à Paul'),{texte:'Riz 1500',nom:'Paul',remis:1500,cout:2000,rendre:0,du:500});
 for(const t of ['Riz 2000 sur 2000','Riz 6000/300','Course 2000/1500 Arnaud','Repas 300/jr','1500/2000'])assert.equal(lireRemise(t),undefined,t);
});
test('CRS-01c Payé moins que le coût : engagement du reste, annulé avec le paiement',()=>{
 const x=lireRemise('Riz 1500 sur 2000 Paul');let r=faire(racine(),{id:'r',type:'payer',libelle:'Riz',montant:x.remis,dateISO:jour,du:{libelle:'Dû à Paul · Riz',montant:x.du}});
 assert.equal(r.soldeActuel,98500);assert.deepEqual(r.engagements.map(e=>[e.libelle,e.montant]),[['Dû à Paul · Riz',500]]);
 r=faire(r,{id:'r2',type:'annuler_paiement',validationId:'r',motif:'erreur'});assert.equal(r.soldeActuel,100000);assert.equal(r.engagements.length,0);
});
test('CRS-02 La remise sort 2 000, dont 500 attendus',()=>{
 const r=remise(racine());assert.equal(r.soldeActuel,98000);assert.equal(courseOuverte(r,'Arnaud').du,500);assert.equal(courseOuverte(r,'Arnaud').remis,2000);
});
test('CRS-03 Trois façons de le dire',()=>{
 const r=remise(racine());
 assert.deepEqual([lireRetour(r,'Arnaud rend 200').cout,lireRetour(r,'Arnaud rend 200').rendu],[undefined,200]);
 assert.equal(lireRetour(r,'Course 1800 Arnaud rend 200').cout,1800);
 assert.equal(lireRetour(r,'Course 1800 Arnaud').cout,1800);
 assert.equal(lireRetour(r,'Course 2000 sur 1500 Arnaud'),undefined);assert.equal(lireRetour(r,'Taxi 1800 Arnaud'),undefined);assert.equal(lireRetour(r,'Course 1500 Arnaud'),undefined);assert.equal(lireRetour(r,'Paul rend 200'),undefined);
});
test('CRS-04 Course à 1 800, 200 rendus : soldée, sans double compte',()=>{
 const r=regler(remise(racine()),1800,200);
 assert.equal(r.soldeActuel,98200);assert.equal(depense(r),1800);assert.equal(pretsEnCours(r).length,0);assert.equal(r.engagements.length,0);
});
test('CRS-05 Il doit encore 300 : la course reste à 1 500',()=>{
 const r=regler(remise(racine()),1500,200);assert.equal(r.soldeActuel,98200);assert.equal(depense(r),1500);assert.equal(pretsEnCours(r)[0].reste,300);
});
test('CRS-06 Corriger sans rien recevoir : le solde ne bouge pas',()=>{
 const r=regler(remise(racine()),1800,0);assert.equal(r.soldeActuel,98000);assert.equal(depense(r),1800);assert.equal(pretsEnCours(r)[0].reste,200);assert.equal(pretsEnCours(r)[0].nom,'Arnaud');
});
test('CRS-07 Course moins chère : on doit rendre davantage',()=>{
 const r=regler(remise(racine()),1200,0);assert.equal(r.soldeActuel,98000);assert.equal(depense(r),1200);assert.equal(pretsEnCours(r)[0].reste,800);
});
test('CRS-08 Plus cher que la remise : le surplus devient un engagement',()=>{
 const r=regler(remise(racine()),2300,0);assert.equal(r.soldeActuel,98000);assert.equal(depense(r),2000);assert.equal(pretsEnCours(r).length,0);
 assert.deepEqual(r.engagements.map(e=>e.montant),[300]);
});
test('CRS-09 Rejouer la même commande ne change rien, et trop rendre est refusé',()=>{
 const r=regler(remise(racine()),1800,200,'x');assert.deepEqual(reglerCourse(r,{id:'x',now,nom:'Arnaud',cout:1800,rendu:200}),{});
 assert.throws(()=>regler(remise(racine()),1800,300),/ne doit rendre que/);
});
test('CRS-10 Après un remboursement partiel, le coût ne se change pas en silence',()=>{
 const r=regler(remise(racine()),1500,100);assert.throws(()=>regler(r,1800,0),/déjà été rendue/);
});
test('CRS-11 « Je ne le reverrai pas » : aucun solde ne bouge, le prêt disparaît',()=>{
 const r=remise(racine()),id=pretsEnCours(r)[0].entree.id,s={...r,...abandonnerPret(r,{id:'z',now,entreeId:id})};
 assert.equal(s.soldeActuel,98000);assert.equal(pretsEnCours(s).length,0);assert.equal(s.validations.find(v=>v.id==='a~1').pret,undefined);
 const p=regler(remise(racine()),1500,100),q={...p,...abandonnerPret(p,{id:'z2',now,entreeId:pretsEnCours(p)[0].entree.id})};assert.equal(q.soldeActuel,p.soldeActuel);assert.equal(pretsEnCours(q).length,0);
});
const comptes=()=>{let r=racine();const c=x=>{r={...r,...appliquerCommandeCompte(r,{now,...x})};};
 c({id:'i',type:'initialiser'});c({id:'om',type:'creer',nom:'Mobile Money',nature:'gestion'});c({id:'ep',type:'creer',nom:'Projet',nature:'epargne'});return r;};
test('TRF-01 Codes attribués, jamais redonnés après une suppression',()=>{
 let r=comptes();r={...r,codesComptes:codesACompleter(r)};
 const om=r.comptabilite.comptes.find(c=>c.nom==='Mobile Money').id;assert.equal(codeDe(r,om),'C02');assert.equal(codesACompleter(r),undefined);
 r={...r,...appliquerCommandeCompte(r,{id:'s',now,type:'supprimer',compteId:om})};r={...r,...appliquerCommandeCompte(r,{id:'n',now,type:'creer',nom:'Banque',nature:'gestion'})};r={...r,codesComptes:codesACompleter(r)};
 assert.equal(poches(r).find(p=>p.nom==='Banque').code,'C03');
});
test('TRF-02 Par code ou par nom, et rien si un compte n’existe pas',()=>{
 const r=comptes();
 for(const t of ['2000 de C01 dans C02','2000 de c01 vers Mobile Money','transfert 2 000 de mon Mobile Money dans E01'])assert.equal(lireTransfert(r,t)?.montant,2000,t);
 for(const t of ['2000 de C01 dans C09','2000 recu de Arnaud','Taxi 2000 de la gare à la maison','2000 de C01 dans C01'])assert.equal(lireTransfert(r,t),undefined,t);
 assert.equal(lireTransfert(racine(),'2000 de C01 dans C02'),undefined);
});
test('TRF-03 Un code inconnu est signalé, pas enregistré en dépense',()=>{
 const r={...racine(),comptabilite:{comptes:[{id:'c',nom:'Espèces',nature:'gestion'},{id:'d',nom:'Banque',nature:'epargne'}],commandes:[]}};
 assert.match(erreurTransfert(r,'2000 de C01 dans C02'),/C02 introuvable.*C01, E01/);
 assert.match(erreurTransfert(r,'2000 de C01 dans C01'),/différents/);
 assert.equal(erreurTransfert(r,'2000 de C01 dans E01'),undefined);assert.equal(erreurTransfert(r,'500 de pain à Marie'),undefined);
});
test('RCC-01 « 300/jr », « /j » et « /jour » : chaque jour ; « / » entre nombres divise',()=>{
 const {deplier}=require('../.recette/domain/tournures');
 for(const t of ['Repas 300/jr','Repas 300/j','Repas 300 / jour'])assert.equal(deplier(t),'Repas 300 chaque jour',t);
 assert.equal(deplier('Riz 6000/300'),'Riz 6000/300');
});
console.log(n+' cas vérifiés');
