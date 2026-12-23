const assert=require('node:assert/strict');
const {bornesSuivi,correspondRecherche,dansBornes,grouperParJour,operationsEffectuees}=require('../.recette/domain/fenetreSuivi');
const {appliquerCommandeFinanciere}=require('../.recette/domain/operations'),{tracerVariationsSolde}=require('../.recette/domain/historiqueSolde'),{programmesVides,jourISO}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const P={debutISO:'2026-12-01',finISO:'2026-12-23'},ref='2026-12-23';
test('FSU-01 Filtres : jour, semaine du lundi au dimanche, mois civil, période, choix du calendrier',()=>{
 assert.equal(bornesSuivi('tous',ref,P),undefined);
 assert.deepEqual(bornesSuivi('jour',ref,P),{debutISO:ref,finISO:ref});
 assert.deepEqual(bornesSuivi('semaine',ref,P),{debutISO:'2026-12-21',finISO:'2026-12-27'});
 assert.deepEqual(bornesSuivi('semaine','2027-01-01',P),{debutISO:'2026-12-28',finISO:'2027-01-03'});
 assert.deepEqual(bornesSuivi('mois','2028-02-10',P),{debutISO:'2028-02-01',finISO:'2028-02-29'});
 assert.deepEqual(bornesSuivi('periode',ref,P),P);
 const c={debutISO:'2026-12-26',finISO:'2026-12-26'};assert.deepEqual(bornesSuivi('mois',ref,P,c),c);
});
test('FSU-02 Période inversée ou incomplète : signalée, jamais devinée',()=>{
 assert.equal(bornesSuivi('periode',ref,{debutISO:ref,finISO:'2026-12-01'}),null);
 assert.equal(bornesSuivi('periode',ref,{debutISO:'',finISO:ref}),null);
});
test('FSU-03 Une trace sans date reste dans Tous et ne remplit aucun filtre daté',()=>{assert.equal(dansBornes('',undefined),true);assert.equal(dansBornes('',P),false);assert.equal(dansBornes('2026-12-23',P),true);assert.equal(dansBornes('2026-12-24',P),false);});
test('FSU-04 Recherche sans accent ni casse, dans la catégorie et par montant',()=>{
 assert(correspondRecherche('elec',['Électricité'],18000));assert(correspondRecherche('  LOGE ',['Loyer','Logement'],1));
 assert(correspondRecherche('18 000',['Électricité'],18000));assert(!correspondRecherche('taxi',['Électricité',undefined],18000));assert(correspondRecherche('',[],0));
});
test('FSU-05 Regroupement par jour : ordre et lignes conservés',()=>{const l=[{dateISO:'b',i:1},{dateISO:'a',i:2},{dateISO:'b',i:3}];assert.deepEqual(grouperParJour(l).map(([d,x])=>[d,x.map(y=>y.i)]),[['b',[1,3]],['a',[2]]]);});
test('FSU-06 Historique complet : chaque opération effectuée une seule fois, somme égale à la variation du solde, aucune écriture',()=>{
 const jour=k=>{const d=new Date();d.setDate(d.getDate()+k);return jourISO(d);};
 let s={onboardingDone:true,soldeActuel:500000,charges:[{id:'t',libelle:'Transport',montant:5000,type:'Fixe',periode:'Tous les jours',dateDebut:jour(-120)}],entrees:[],engagements:[],besoins:[],validations:[],reglements:[],imprevus:[],journal:[],investissements:[],epargnesRegulieres:[],ecartsNonJustifies:[],ajustementsSolde:[],epargne:{solde:0,transferts:[]},programmes:programmesVides(),suiviFinancier:registreVide(),mouvementsSolde:[]};
 for(const c of [{id:'a',type:'payer',libelle:'Panne',montant:8000,dateISO:jour(-100)},{id:'b',type:'encaisser',libelle:'Gain',montant:3000,dateISO:jour(-1)},{id:'c',type:'payer',libelle:'Transport',montant:5000,dateISO:jour(0),source:{type:'charge',id:'t',dateISO:jour(0)}}]){const x={...s,...appliquerCommandeFinanciere(s,c)};x.mouvementsSolde=[...s.mouvementsSolde,...tracerVariationsSolde(s,x)];s=x;}
 const avant=JSON.stringify(s),l=operationsEffectuees(s,'personnel');
 assert.deepEqual(l.map(a=>a.libelle),['Transport','Gain','Panne']);assert(l.every(a=>a.statut==='effectuee'));
 assert.equal(l.reduce((t,a)=>t+a.effetSolde,0),s.soldeActuel-500000);assert.equal(JSON.stringify(s),avant);
});
console.log(n+' contrôles réussis');
