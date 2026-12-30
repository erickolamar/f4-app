/** Recette avec données fictives : feuille de route, écarts, propositions et IMP. */
const assert=require('node:assert/strict');
const {construireRoute,ecartsRecents,joursRepetes,indiceMaitrise,proposerDecisions,brouillonDecisions,surHorizon}=require('../.recette/domain/feuilleRoute');
const {calculerResultats}=require('../.recette/domain/resultats');
const {diagnosticDuPlan}=require('../.recette/domain/revisionPlan');
const {terminerAjustement,simulerAjustement}=require('../.recette/domain/ajustements');
const {registreVide}=require('../.recette/domain/resultatsTypes');
const {programmesVides,jourISO}=require('../.recette/programmes/finance');
const date=jourISO(),now=new Date().toISOString();
const dans=n=>{const d=new Date();d.setDate(d.getDate()+n);return jourISO(d);};
const fin=dans(120);
const base=()=>({onboardingDone:true,soldeActuel:40000,
 charges:[{id:'repas',libelle:'Repas',montant:2500,type:'Variable',periode:'Tous les jours',dateDebut:date,dateEffet:date},{id:'sco',libelle:'Scolarité',montant:90000,type:'Fixe',periode:'Ponctuel',dateSpecifique:dans(20)}],
 entrees:[{id:'sal',libelle:'Salaire',categorie:'Revenus',montant:100000,periode:'Mensuel',jourDuMois:Number(dans(10).slice(8)),certain:true}],
 besoins:[],engagements:[],investissements:[],epargnesRegulieres:[],epargne:{solde:0,transferts:[]},validations:[],reglements:[],imprevus:[],journal:[],ecartsNonJustifies:[],ajustementsSolde:[],plansAjustement:[],diagnosticsPlan:[],programmes:programmesVides(),suiviFinancier:registreVide()});
let tests=0;
function test(n,f){f();tests++;console.log('PASS',n);}
const s=base(),r=calculerResultats(s,fin,date),route=construireRoute(r);
test('Les mois reprennent la trajectoire sans rien inventer',()=>{assert.equal(route.arrivee,r.diagnostic.serie.at(-1).solde);assert.equal(route.pire,Math.min(s.soldeActuel,...r.diagnostic.serie.map(j=>j.solde)));assert.equal(route.premierRisque,r.diagnostic.serie.find(j=>j.solde<0).iso);
 const total=route.mois.reduce((n,m)=>n+m.sorties,0);assert.equal(total,r.diagnostic.serie.reduce((n,j)=>n+j.sorties+j.placements+j.epargne,0));});
const props=proposerDecisions(s,r,now);
test('Propositions vérifiées par le moteur, sans écriture',()=>{const avant=JSON.stringify(s);proposerDecisions(s,r,now);assert.equal(JSON.stringify(s),avant);
 assert.ok(props.some(p=>p.id==='moins-repas'),'réduction');assert.ok(props.some(p=>p.report),'deux fois');assert.equal(props.find(p=>p.id==='moins-repas').modification.montant,2300);});
test('La réduction part des montants réellement prévus, sans relever un jour déjà réduit',()=>{const v={...s,charges:[{...s.charges[0],montant:1000,periodesException:[{id:'x',dateDebut:dans(0),dateFin:dans(14),recurrentAnnuel:false,tranches:[{id:'x',jours:'Tous les jours',montant:2000}]},{id:'y',dateDebut:dans(15),dateFin:fin,recurrentAnnuel:false,tranches:[{id:'y',jours:'Tous les jours',montant:3000}]}]},s.charges[1]]};
 const p=proposerDecisions(v,calculerResultats(v,fin,date),now).find(p=>p.id==='moins-repas');assert.ok(p);assert.equal(p.modification.montant,2700);assert.equal(p.modification.regle.debutISO,dans(15));});
test('Appliquer passe par l’ajustement habituel : prévisions seules',()=>{const p=brouillonDecisions(s,fin,props,now),patch=terminerAjustement({...surHorizon(s,fin),plansAjustement:[p]},p.id,true,now);
 assert.equal(patch.soldeActuel,s.soldeActuel);assert.deepEqual(patch.validations,s.validations);assert.equal(patch.plansAjustement[0].phase,'applique');
 const apres=construireRoute(calculerResultats({...s,...patch},fin,date));assert.ok(apres.pire>route.pire);});
test('IMP : sans plan de départ, plan maintenu',()=>{const i=indiceMaitrise(s,r);assert.equal(i.niveau,2);assert.equal(i.reference,null);});
test('IMP : moins de dépenses renforce ; une dépense en plus fragilise',()=>{const depart=diagnosticDuPlan(s,'personnel','rapide',now,fin),avec={...s,diagnosticsPlan:[depart]};
 const moins={...avec,charges:[{...s.charges[0],montant:2000},s.charges[1]]};assert.ok(indiceMaitrise(moins,calculerResultats(moins,fin,date)).niveau>2);
 const plus={...avec,charges:[{...s.charges[0],montant:2700},s.charges[1]]};assert.ok(indiceMaitrise(plus,calculerResultats(plus,fin,date)).niveau<2);
 assert.equal(indiceMaitrise(avec,calculerResultats(avec,fin,date)).niveau,2);});
test('IMP : un retard déjà prévu ne compte pas comme nouvelle dépense',()=>{const hier=dans(-1),t=base();t.charges.push({id:'vieux',libelle:'Vieux',montant:30000,type:'Fixe',periode:'Ponctuel',dateSpecifique:hier});
 const depart=diagnosticDuPlan(t,'personnel','rapide',now,fin);depart.resultats.diagnostic.serie=depart.resultats.diagnostic.serie.map(j=>({...j,details:j.details.filter(x=>!x.libelle.endsWith(' · impayé')),sorties:j.sorties-j.details.filter(x=>x.libelle.endsWith(' · impayé')).reduce((n,x)=>n+x.montant,0)}));
 const u={...t,diagnosticsPlan:[depart]};assert.equal(indiceMaitrise(u,calculerResultats(u,fin,date)).sorties,0);});
test('Écarts : rien sans fait constaté ; le jour répété n’est dit que s’il est vrai',()=>{assert.equal(ecartsRecents(s,date),null);
 assert.equal(joursRepetes(['2026-12-04','2026-12-05','2026-12-11']),'un vendredi ou un samedi');assert.equal(joursRepetes(['2026-12-04','2026-12-05']),null);assert.equal(joursRepetes(['2026-12-01','2026-12-02','2026-12-03']),null);});
console.log(tests+' contrôles de la feuille de route validés.');
