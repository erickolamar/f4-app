const assert=require('node:assert/strict'),{extraireMotif,nomPrete,nomRembourseur,pretsEnCours,repartirRetour}=require('../.recette/domain/motifPret'),{appliquerCommandeFinanciere}=require('../.recette/domain/operations'),{monArgent}=require('../.recette/domain/monArgent'),{aPlanifier}=require('../.recette/domain/aPlanifier');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const now='2026-12-20T10:00:00.000Z',jour='2026-12-20';
const racine=()=>({soldeActuel:100000,charges:[],entrees:[],engagements:[],besoins:[],validations:[],reglements:[],imprevus:[],investissements:[],journal:[],epargne:{solde:0,transferts:[]},suiviFinancier:{commandes:[],decisions:[],encaissements:[],repartitions:[]},programmes:{items:[],operations:[]}});
const faire=(r,c)=>({...r,...appliquerCommandeFinanciere(r,{now,...c})});
const preter=(r,id,montant,x={})=>faire(r,{id,type:'payer',libelle:'Prêt à Paul',montant,dateISO:jour,pret:{nom:'Paul',certain:true,...x}});
const recevoir=(r,id,montant)=>repartirRetour(r,'paul',montant).reduce((s,p,i)=>faire(s,{id:id+(i?'~'+i:''),type:'encaisser',libelle:'Retour de Paul',montant:p.montant,dateISO:jour,entreeId:p.pret.entree.id,occurrenceISO:p.pret.dateISO||jour,soldeOccurrence:false}),r);
test('MOT-01 « pour » introduit le motif, sans montant ni date',()=>{
 for(const [t,texte,motif] of [['Cadeau pour maman 5000','Cadeau 5000','maman'],['Cadeau pour maman 5 000','Cadeau 5 000','maman'],['Taxi 1000 pour aller au marché','Taxi 1000','aller au marché'],['Prêté à Paul 20000 pour son loyer','Prêté à Paul 20000','son loyer'],['Sac pour Ali demain 3000','Sac demain 3000','Ali']])assert.deepEqual(extraireMotif(t),{texte,motif},t);
 for(const t of ['Taxi 500 pour demain','Loyer 50000 pour le 15','Riz pour 3 jours 5000','Pain pour la semaine 2000','pour maman 500','Taxi 500','Pourboire 200'])assert.equal(extraireMotif(t).motif,undefined,t);
});
test('PRT-01 Phrases reconnues',()=>{
 assert.equal(nomPrete('Prêté à Paul'),'Paul');assert.equal(nomPrete('prete a marie'),'Marie');assert.equal(nomPrete('Prêt scolaire'),undefined);
 assert.equal(nomRembourseur('Reçu de Paul'),'Paul');assert.equal(nomRembourseur('Reçu salaire'),undefined);
});
test('PRT-02 Prêt sans date : sort du solde, pas un imprévu, à planifier, compté s’il est certain',()=>{
 const r=preter(racine(),'p1',20000),a=monArgent(r);
 assert.deepEqual([r.soldeActuel,r.imprevus.length,a.recuperable,a.total],[80000,0,20000,100000]);
 assert.deepEqual(aPlanifier(r).map(x=>[x.type,x.montant]),[['entree',20000]]);
 const i=monArgent(preter(racine(),'p1',20000,{certain:false}));assert.deepEqual([i.incertain,i.aRecuperer,i.total],[20000,20000,80000]);
});
test('PRT-03 Remboursement partiel puis total, avec et sans date',()=>{
 for(const x of [{},{retourISO:'2027-01-15'}]){
  let r=recevoir(preter(racine(),'p1',20000,x),'r1',5000);
  assert.deepEqual([r.soldeActuel,pretsEnCours(r)[0].reste,monArgent(r).total],[85000,15000,100000]);
  r=recevoir(r,'r2',15000);assert.deepEqual([r.soldeActuel,pretsEnCours(r).length],[100000,0]);
 }
});
test('PRT-04 Deux prêts à la même personne : soldés du plus ancien au plus récent, jamais plus que dû',()=>{
 let r=preter(preter(racine(),'p1',10000),'p2',5000);assert.throws(()=>repartirRetour(r,'Paul',15001),/ne vous doit que/);
 r=recevoir(r,'r1',12000);assert.deepEqual(pretsEnCours(r).map(p=>p.reste),[3000]);
});
test('PRT-05 Annulations : remboursement d’abord, puis le prêt disparaît avec son retour',()=>{
 let r=recevoir(preter(racine(),'p1',20000),'r1',5000);
 assert.throws(()=>faire(r,{id:'a0',type:'annuler_paiement',validationId:'p1',motif:'erreur'}),/remboursements/);
 r=faire(r,{id:'a1',type:'annuler_encaissement',encaissementId:'r1',motif:'erreur'});r=faire(r,{id:'a2',type:'annuler_paiement',validationId:'p1',motif:'erreur'});
 assert.deepEqual([r.soldeActuel,r.entrees.length],[100000,0]);
});
test('PRT-06 Corriger le montant d’un prêt garde son retour attendu',()=>{
 const r=faire(preter(racine(),'p1',20000,{certain:false}),{id:'c1',type:'corriger_paiement',validationId:'p1',libelle:'Prêt à Paul',montant:12000,dateISO:jour,motif:'montant'});
 assert.deepEqual([r.soldeActuel,pretsEnCours(r).map(p=>[p.reste,p.certain])],[88000,[[12000,false]]]);
});
console.log(n,'contrôles réussis');
