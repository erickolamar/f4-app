const assert=require('node:assert/strict');
const P=require('../.recette/domain/passerEnBudget'),{enumererEcheances}=require('../.recette/domain/echeances'),{programmesVides}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const REF='2026-12-25';
const root=()=>({charges:[{id:'r',libelle:'Repas',montant:2500,type:'Variable',periode:'Tous les jours',dateEffet:'2026-12-01'}],engagements:[],besoins:[],entrees:[],epargnesRegulieres:[],investissements:[],imprevus:[],journal:[],validations:[],reglements:[],programmes:programmesVides(),suiviFinancier:registreVide(),soldeActuel:30000,epargne:{solde:0,transferts:[]}});
const par=(s,a,b)=>{const t={};for(const e of enumererEcheances(s,a,b,REF))t[e.dateISO]=(t[e.dateISO]||0)+e.prevu;return t;};
const total=t=>Object.values(t).reduce((a,b)=>a+b,0);
const d={chargeId:'r',debutISO:'2026-12-28',finISO:'2027-01-03',montant:14000,suivi:'libre'};
test('BUD-T1 Le budget remplace le montant habituel sur sa seule période',()=>{
 const s=P.preparerBudgetTemporaire(root(),d,REF,'2026-12-25T10:00:00Z');
 assert.equal(total(par(s,'2026-12-25','2026-12-27')),7500);
 assert.equal(total(par(s,'2026-12-28','2027-01-03')),14000);
 assert.equal(total(par(s,'2027-01-04','2027-01-10')),17500);
 assert.equal(s.charges[0].montant,2500);
});
test('BUD-T2 Un budget qui commence aujourd’hui',()=>{
 const s=P.preparerBudgetTemporaire(root(),{...d,debutISO:REF,finISO:'2026-12-27',montant:6000},REF,'2026-12-25T10:00:00Z');
 assert.equal(total(par(s,REF,'2026-12-27')),6000);assert.equal(total(par(s,'2026-12-28','2026-12-28')),2500);
});
test('BUD-T3 L’annulation rend le plan habituel et garde la trace',()=>{
 const s=P.annulerBudgetTemporaire(P.preparerBudgetTemporaire(root(),d,REF,'2026-12-25T10:00:00Z'),'r',d.debutISO,'2026-12-25T10:05:00Z');
 assert.equal(total(par(s,'2026-12-28','2027-01-03')),17500);assert.equal(total(par(s,'2027-01-04','2027-01-10')),17500);assert.equal(s.journal.length,3);
});
test('BUD-T4 Passé, dépense ponctuelle et second budget sont refusés',()=>{
 assert.throws(()=>P.preparerBudgetTemporaire(root(),{...d,debutISO:'2026-12-20'},REF));
 const u=root();u.charges[0].periode='Ponctuel';assert.equal(P.depensesEligiblesBudget(u,REF).length,0);
 assert.equal(P.depensesEligiblesBudget(P.preparerBudgetTemporaire(root(),d,REF,'x'),REF).length,0);
});
test('BUD-T5 Après annulation, la dépense peut repasser en budget',()=>{
 const a=P.annulerBudgetTemporaire(P.preparerBudgetTemporaire(root(),d,REF,'2026-12-25T10:00:00Z'),'r',d.debutISO,'2026-12-25T10:05:00Z');
 assert.equal(P.depensesEligiblesBudget(a,REF).length,1);
 const b=P.preparerBudgetTemporaire(a,{...d,montant:10500},REF,'2026-12-25T10:10:00Z');
 assert.equal(total(par(b,'2026-12-28','2027-01-03')),10500);assert.equal(total(par(b,'2027-01-04','2027-01-10')),17500);
});
console.log(n+'/5');
