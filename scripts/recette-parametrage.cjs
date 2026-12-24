const assert=require('node:assert/strict');
const P=require('../.recette/domain/parametrageDepense'),C=require('../.recette/domain/charges'),{enumererEcheances}=require('../.recette/domain/echeances'),{programmesVides}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes'),{lirePhrase}=require('../.recette/domain/phraseDepense'),M=require('../.recette/domain/montants');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const REF='2026-12-24',base=(p={})=>({id:'m',libelle:'Manger',montant:1000,type:'Fixe',periode:'Lun-Ven',dateEffet:'2026-12-01',...p});
const jour=s=>C.parseJourLocal(s),m=(c,s)=>C.chargeEstApplicableLeJour(c,jour(s))?C.getMontantChargePourDate(c,jour(s)):0;
const exc=(id,p)=>({type:'exception',regle:{id,dateDebut:'2026-12-01',dateFin:'2026-12-31',recurrentAnnuel:false,tranches:[{id:'t',jours:'Tous les jours',montant:2000}],...p}});
const excl=(id,p)=>({type:'exclusion',regle:{id,dateDebut:'2026-12-01',dateFin:'2026-12-31',recurrentAnnuel:false,...p}});

test('PAR-01 Une dépense existante garde exactement ses montants',()=>{
 const c=base({periodesException:[{id:'x',dateDebut:'2027-01-04',dateFin:'2027-01-08',recurrentAnnuel:false,tranches:[{id:'t',jours:'Tous les jours',montant:500}]}],periodesExclusion:[{id:'y',dateDebut:'2027-01-05',dateFin:'2027-01-05',recurrentAnnuel:false}]});
 assert.deepEqual(['2027-01-04','2027-01-05','2027-01-09','2027-01-11'].map(d=>m(c,d)),[500,0,0,1000]);
});
test('PAR-02 Deux fréquences par jour : lecture et écriture identiques',()=>{
 const l=[{montant:1000,jours:[1,2,3,4,5],jour:1,date:REF},{montant:500,jours:[6,0],jour:1,date:REF}],c=P.avecLignes(base(),'jours',l,REF);
 assert.deepEqual(['2027-01-08','2027-01-09','2027-01-10','2027-01-11'].map(d=>m(c,d)),[1000,500,500,1000]);
 assert.deepEqual(P.lignes(c,REF).map(x=>[x.montant,x.jours.join('')]),[[1000,'12345'],[500,'60']]);
});
test('PAR-03 Plusieurs jours du mois, le 31 tombe le dernier jour',()=>{
 const c=P.avecLignes(base(),'mois',[{montant:300,jours:[],jour:31,date:REF},{montant:100,jours:[],jour:5,date:REF}],REF);
 assert.deepEqual(['2027-02-05','2027-02-28','2027-03-28','2027-03-31'].map(d=>m(c,d)),[100,300,0,300]);
 assert.equal(C.calculerTotalMensuelCharge(c,jour('2027-02-01')),400);
});
test('PAR-04 Chaque semaine prend le jour choisi ; la fin arrête la dépense',()=>{
 const c={...P.avecLignes(base(),'semaine',[{montant:2000,jours:[5],jour:1,date:REF}],REF),dateFin:'2027-01-08'};
 assert.deepEqual(['2027-01-01','2027-01-02','2027-01-08','2027-01-15'].map(d=>m(c,d)),[2000,0,2000,0]);
});
test('PAR-05 La règle la plus récente passe devant, et l’ordre peut changer',()=>{
 const x=exc('regle-a'),y=excl('regle-b');
 assert.equal(m(P.avecRegles(base(),[x,y]),'2026-12-08'),2000);
 assert.equal(m(P.avecRegles(base(),[y,x]),'2026-12-08'),0);
});
test('PAR-06 Un ajustement ou un programme reste prioritaire sur les réglages',()=>{
 const c=P.avecRegles(base(),[exc('regle-a')]);
 assert.equal(m({...c,periodesExclusion:[{id:'programme-1',dateDebut:'2026-12-08',dateFin:'2026-12-08',recurrentAnnuel:false}]},'2026-12-08'),0);
 assert.equal(P.regles({...c,periodesExclusion:[{id:'programme-1',dateDebut:'2026-12-08',dateFin:'2026-12-08',recurrentAnnuel:false}]}).length,1);
});
test('PAR-07 Répétition : du 1er au 3 de chaque mois, et chaque vendredi',()=>{
 const c=P.avecRegles(base(),[exc('regle-a',{dateDebut:'2027-01-01',recurrence:{type:'mois',du:1,au:3}}),excl('regle-b',{dateDebut:'2027-01-01',recurrence:{type:'semaine',jours:[5]}})]);
 assert.deepEqual(['2027-02-01','2027-02-04','2027-01-08','2027-01-01'].map(d=>m(c,d)),[2000,1000,0,2000]);
});
test('PAR-08 Montant d’une période réparti en proportion, marge incluse',()=>{
 const e=exc('regle-a',{dateDebut:'2027-01-04',dateFin:'2027-01-08',tranches:[],totalPeriode:{montant:8000,marge:500}}),c=P.avecRegles(base(),[e]);
 assert.equal(m(c,'2027-01-04'),1500);assert.equal(m(c,'2027-01-09'),0);
 assert.equal(P.simuler(c,'2027-01-04','2027-01-10').total,7500);
});
test('PAR-09 La simulation isole l’effet des exceptions et des exclusions',()=>{
 const c=P.avecRegles(base(),[excl('regle-b',{dateDebut:'2027-01-08',dateFin:'2027-01-08'}),exc('regle-a',{dateDebut:'2027-01-04',dateFin:'2027-01-05'})]);
 assert.deepEqual(P.simuler(c,'2027-01-04','2027-01-10'),{total:6000,jours:4,sans:5000,exceptions:2000,exclusions:-1000});
});
test('PAR-10 Le Plan lit les mêmes montants que la Consultation',()=>{
 const c=P.avecRegles(base(),[exc('regle-a',{dateDebut:'2027-01-04',dateFin:'2027-01-05'})]),root={charges:[c],engagements:[],besoins:[],validations:[],reglements:[],programmes:programmesVides(),suiviFinancier:registreVide(),journal:[]};
 assert.equal(enumererEcheances(root,'2027-01-04','2027-01-10',REF).reduce((s,e)=>s+e.prevu,0),P.simuler(c,'2027-01-04','2027-01-10').total);
});
test('PAR-11 Phrases : montants, fréquences et période',()=>{
 let r=lirePhrase('manger 1000 du 15 au 27 Janier',REF);assert.deepEqual([r.nom,r.montant,r.periode],['Manger',1000,{debut:'2027-01-15',fin:'2027-01-27'}]);
 r=lirePhrase('Loyer 50000 le 5 mois',REF);assert.deepEqual([r.freq,r.q,r.montant],['mois',5,50000]);
 r=lirePhrase('Manger 1000 semaine et 500 weekend',REF);assert.equal(r.lignes.length,2);
});
test('PAR-12 Écriture des grands montants',()=>{
 assert.deepEqual([M.montantLisible(1250000),M.montantLisible(300000),M.montantPetit(300000),M.montantPetit(9500),M.montantPetit(-2500000)],['1,25 M','300 000','300 K','9 500','− 2,5 M']);
});
console.log(n+'/12');
