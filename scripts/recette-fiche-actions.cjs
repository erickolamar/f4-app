const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {commencerAjustement,ajouterModificationPlan,simulerAjustement,terminerAjustement}=require('../.recette/domain/ajustements');
const {getMontantChargePourDate,chargeEstApplicableLeJour}=require('../.recette/domain/charges');
const {programmesVides,jourISO}=require('../.recette/programmes/finance');
const {registreVide}=require('../.recette/domain/resultatsTypes');
const today=jourISO(),now=today+'T12:00:00Z';
const plus=n=>{const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+n);return jourISO(d);};
function seed(){return {soldeActuel:500000,charges:[{id:'repas',libelle:'Repas',montant:1000,type:'Variable',periode:'Tous les jours',dateDebut:today,dateEffet:today}],entrees:[],engagements:[],besoins:[],validations:[],reglements:[],journal:[],imprevus:[],ecartsNonJustifies:[],epargne:{solde:0,transferts:[]},epargnesRegulieres:[],investissements:[],programmes:programmesVides(),suiviFinancier:registreVide(),horizonResultats:{mode:'fixe',mois:1,finISO:plus(30)}};}
function sim(mesures){const root=seed();let plan=commencerAjustement(root,'personnel','recette',now);for(const m of mesures)plan=ajouterModificationPlan(plan,m);return {root,plan,simulation:simulerAjustement(root,plan,now)};}
const mesure=(id,montant,extra={})=>({id,cible:{type:'charge',id:'repas',dateISO:plus(1)},libelle:'Repas',montant,motif:'Recette fictive',...extra});
const rapport={checks:[]};
function test(nom,fn){fn();rapport.checks.push({nom,pass:true});console.log('PASS',nom);}
test('FA-01 Remplacement quotidien et impact individuel exact',()=>{
 const {root,plan,simulation:x}=sim([mesure('temp',500,{cible:{type:'charge',id:'repas'},regle:{type:'exception',debutISO:plus(1),finISO:plus(4),remplacement:{periode:'Tous les jours'},conserverPlanning:false}})]);
 assert.equal(x.rapport.avant.depenses-x.rapport.apres.depenses,2000);
 assert.equal(x.rapport.impactsPostes[0].avant-x.rapport.impactsPostes[0].apres,2000);
 assert.equal(root.soldeActuel,x.propose.soldeActuel);
 const fini=terminerAjustement({...root,plansAjustement:[plan]},plan.id,true,now);
 assert.equal(fini.plansAjustement[0].rapport.impactsPostes[0].avant-fini.plansAjustement[0].rapport.impactsPostes[0].apres,2000);
 assert.equal(fini.validations.length,0);assert(fini.journal.length);
 const trace=fini.journal.find(j=>j.id==='decision-recette-temp');
 assert(trace);assert.equal(trace.ancienneValeur.configuration.montant,1000);
 assert.equal(trace.nouvelleValeur.action.regle.remplacement.periode,'Tous les jours');
 assert.equal(trace.nouvelleValeur.impact.avant-trace.nouvelleValeur.impact.apres,2000);
});
test('FA-02 Rythme hebdomadaire temporaire puis reprise sans double occurrence',()=>{
 const {simulation:x}=sim([mesure('hebdo',500,{cible:{type:'charge',id:'repas'},regle:{type:'exception',debutISO:plus(1),finISO:plus(10),remplacement:{periode:'Hebdomadaire'},conserverPlanning:false}})]);
 const c=x.propose.charges[0];
 assert(chargeEstApplicableLeJour(c,new Date(plus(1)+'T12:00:00')));
 assert(!chargeEstApplicableLeJour(c,new Date(plus(2)+'T12:00:00')));
 assert(chargeEstApplicableLeJour(c,new Date(plus(8)+'T12:00:00')));
 assert(chargeEstApplicableLeJour(c,new Date(plus(11)+'T12:00:00')));
 assert.equal(getMontantChargePourDate(c,new Date(plus(11)+'T12:00:00')),1000);
 assert.equal(x.rapport.avant.depenses-x.rapport.apres.depenses,9000);
});
test('FA-03 Deux exceptions internes conservent tous les autres jours',()=>{
 const {simulation:x}=sim(['Samedi','Dimanche'].map((jours,i)=>mesure('jour-'+i,i?2000:500,{cible:{type:'charge',id:'repas'},regle:{type:'exception',debutISO:plus(1),finISO:plus(14),jours,conserverPlanning:true}})));
 const c=x.propose.charges[0];
 for(let i=1;i<=14;i++){const d=new Date(plus(i)+'T12:00:00');assert.equal(getMontantChargePourDate(c,d),d.getDay()===6?500:d.getDay()===0?2000:1000);}
 assert.equal(x.propose.validations.length,0);
});
test('FA-04 Retrait ponctuel et retrait futur préservent le passé',()=>{
 let {simulation:x}=sim([mesure('retrait',0)]);
 assert.equal(x.rapport.avant.depenses-x.rapport.apres.depenses,1000);
 assert.equal(getMontantChargePourDate(x.propose.charges[0],new Date(plus(2)+'T12:00:00')),1000);
 const durable=sim([mesure('fin',0,{cible:{type:'charge',id:'repas'},durable:{dateEffet:plus(3)}})]);
 const {configurationChargePourDate}=require('../.recette/domain/echeances');
 assert.equal(configurationChargePourDate(durable.simulation.propose,'repas',plus(2)).montant,1000);
 assert.equal(configurationChargePourDate(durable.simulation.propose,'repas',plus(3)).montant,0);
 assert.equal(durable.simulation.propose.soldeActuel,durable.root.soldeActuel);
});
test('FA-05 Fractionnement conserve le total et les opérations réalisées',()=>{
 const {simulation:x}=sim([mesure('fractions',1000,{fractions:[{dateISO:plus(1),montant:400},{dateISO:plus(3),montant:600}]})]);
 assert.equal(x.rapport.apres.depenses,x.rapport.avant.depenses);
 assert.equal(x.propose.validations.length,0);
 assert.equal(x.propose.reglements.length,0);
 assert(!x.rapport.impactsPostes.length);
});
test('FA-06 Jour mensuel invalide et règles contradictoires sont refusés',()=>{
 assert.throws(()=>sim([mesure('invalide',100,{cible:{type:'charge',id:'repas'},regle:{type:'exception',debutISO:plus(1),finISO:plus(8),remplacement:{periode:'Mensuel',jourDuMois:32},conserverPlanning:false}})]),/Jour mensuel/);
});
test('FA-07 Abandonner un ancien brouillon dont le projet a disparu',()=>{
 const root=seed();
 const plan={...commencerAjustement(root,'personnel','ancien',now),contexte:'projet-retire'};
 const fini=terminerAjustement({...root,plansAjustement:[plan]},plan.id,false,now);
 assert.equal(fini.plansAjustement[0].phase,'abandonne');
 assert.equal(fini.soldeActuel,root.soldeActuel);assert.deepEqual(fini.charges,root.charges);
 assert(!fini.journal.some(j=>j.id.startsWith('decision-')));
});
test('FA-08 Mini F4 hebdomadaire respecte son remplacement quotidien',()=>{
 const {occurrencesProgramme}=require('../.recette/programmes/finance');
 const projet={id:'mini',titre:'Mission',debutISO:today,finISO:plus(10),budget:50000,mode:'transfert',statut:'actif'};
 const configuration={id:'repas',libelle:'Repas',montant:1000,type:'Variable',periode:'Hebdomadaire',dateDebut:today,periodesException:[{id:'temp',dateDebut:plus(1),dateFin:plus(4),recurrentAnnuel:false,remplacement:{periode:'Tous les jours'},tranches:[{id:'t',jours:'Tous les jours',montant:500}]}]};
 const state={...programmesVides(),items:[projet],lignes:[{id:'repas',programmeId:'mini',libelle:'Repas',montant:1000,nature:'depense',dateISO:today,frequence:'Hebdomadaire',payeur:'programme',rubrique:'charge',configuration}]};
 const occurrences=occurrencesProgramme(state,projet);
 assert.equal(occurrences.length,6);
 for(let i=1;i<=4;i++)assert.equal(occurrences.find(o=>o.dateISO===plus(i)).reste,500);
 assert.equal(occurrences.find(o=>o.dateISO===plus(7)).reste,1000);
 assert.equal(state.operations.length,0);
});
const out=path.resolve(__dirname,'../docs/fiche-actions-depense');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'recette-financiere.json'),JSON.stringify(rapport,null,2));
