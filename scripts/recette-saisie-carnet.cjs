const assert=require('node:assert/strict');
const {saisiesRecentes,filtrerRecentes,lireFiltreRecentes,statistiquesRecentes,detailOccurrence,postesEpinglables,epinglesActives,chercherEpingles,basculerEpingle,montantCourt}=require('../.recette/domain/saisieCarnet');
const {appliquerCommandeFinanciere:cmd}=require('../.recette/domain/operations'),{tracerVariationsSolde}=require('../.recette/domain/historiqueSolde'),{operationsRapides}=require('../.recette/domain/operationsRapides'),{analyserSaisie}=require('../.recette/domain/saisieAvancee'),{programmesVides,jourISO}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const jour=k=>{const d=new Date();d.setDate(d.getDate()+k);return jourISO(d);},ref=jour(0);
const charge=(id,libelle,montant,categorie)=>({id,libelle,montant,categorie,type:'Variable',periode:'Tous les jours',dateDebut:jour(-30)});
const vide=()=>({onboardingDone:true,soldeActuel:100000,charges:[charge('repas','Repas',2500,'Alimentation'),charge('rec','Recharge',2000,'Internet')],entrees:[{id:'sal',libelle:'Salaire',montant:50000,periode:'Ponctuel',dateSpecifique:ref,certain:true}],engagements:[{id:'pret',libelle:'Paul',montant:4000,datePrevueRemb:ref}],besoins:[],validations:[],reglements:[],imprevus:[],journal:[],investissements:[],epargnesRegulieres:[],ecartsNonJustifies:[],ajustementsSolde:[],mouvementsSolde:[],epargne:{solde:0,transferts:[]},programmes:programmesVides(),suiviFinancier:registreVide()});
let h=0;const faire=(s,...cs)=>cs.reduce((s,c)=>{const x={...s,...cmd(s,c)};const t=new Date(Date.now()-3600000+(++h)*1000).toISOString();x.mouvementsSolde=[...s.mouvementsSolde,...tracerVariationsSolde(s,x).map(m=>({...m,dateHeure:t}))];return x;},s);
const payer=(id,libelle,montant,source,plus={})=>({id,type:'payer',libelle,montant,dateISO:ref,...(source?{source:{type:'charge',id:source,dateISO:ref}}:{}),...plus});
test('SCA-01 Dernière saisie en premier, une seule ligne par opération, aucune écriture',()=>{
 const s=faire(vide(),payer('a','Repas',2500,'repas'),payer('b','Pharmacie',3000),{id:'c',type:'encaisser',libelle:'Vente',montant:900,dateISO:ref}),avant=JSON.stringify(s),l=saisiesRecentes(s,'personnel');
 assert.deepEqual(l.map(a=>a.libelle),['Vente','Pharmacie','Repas']);assert.equal(l[2].categorie,'Alimentation');assert.equal(l[1].categorie,undefined);assert.equal(l[0].soldeApres,95400);assert.equal(JSON.stringify(s),avant);
});
test('SCA-02 Une opération annulée quitte la liste, sa contrepassation aussi',()=>{
 const s=faire(vide(),payer('a','Repas',2500,'repas'),payer('b','Pharmacie',3000),{id:'x',type:'annuler_paiement',validationId:'b',motif:'Erreur'});
 assert.deepEqual(saisiesRecentes(s,'personnel').map(a=>a.libelle),['Repas']);assert.equal(s.soldeActuel,97500);
});
test('SCA-03 Prévision préparée depuis Saisir : visible au jour de sa saisie, solde inchangé, hors dépenses',()=>{
 const id='saisie-'+Date.now().toString(36)+'-abc',s=faire(vide(),{id,type:'planifier',nature:'sortie',libelle:'Loyer',montant:90000,dateISO:jour(9)}),l=saisiesRecentes(s,'personnel');
 assert.equal(l.length,1);assert(l[0].prevision);assert.equal(l[0].dateISO,jour(9));assert.equal(filtrerRecentes(l,{periode:'jour',type:'prevue'}).length,1);assert.equal(filtrerRecentes(l,{periode:'jour',type:'sortie'}).length,0);assert.equal(statistiquesRecentes(s,'personnel',l).depense,0);assert.equal(s.soldeActuel,100000);
});
test('SCA-04 Filtres : aujourd’hui, 7 jours glissants, tout ; préférence illisible ramenée au défaut',()=>{
 const l=[0,-6,-7].map((k,i)=>({id:''+i,dateISO:jour(k),enregistreLe:new Date().toISOString(),libelle:'x',montant:1,sens:'sortie',prevision:false}));
 assert.deepEqual(['jour','semaine','tout'].map(periode=>filtrerRecentes(l,{periode,type:''}).length),[1,2,3]);assert.deepEqual(lireFiltreRecentes({periode:'z',type:4}),{periode:'jour',type:''});assert.deepEqual(lireFiltreRecentes({periode:'tout',type:'entree'}),{periode:'tout',type:'entree'});
});
test('SCA-05 Éco : dépassement négatif, exception positive, partiel et hors plan neutres',()=>{
 const eco=s=>statistiquesRecentes(s,'personnel',saisiesRecentes(s,'personnel')).eco;
 assert.equal(eco(faire(vide(),payer('a','Repas',2625,'repas',{avancerSurplus:false}))),-5);
 assert.equal(eco(faire(vide(),payer('a','Repas',2375,'repas',{soldeOccurrence:true}))),5);
 assert.equal(eco(faire(vide(),payer('a','Repas',1000,'repas',{soldeOccurrence:false}))),0);
 assert.equal(eco(faire(vide(),payer('a','Repas',2500,'repas'),payer('b','Pharmacie',50000))),0);
 assert.equal(eco(faire(vide(),payer('b','Pharmacie',50000))),null);
});
test('SCA-06 Reste d’une occurrence : partiels cumulés, versements listés, jour suivant intact',()=>{
 const s=faire(vide(),payer('a','Recharge',500,'rec',{soldeOccurrence:false}),payer('b','Recharge',700,'rec',{soldeOccurrence:false})),r=operationsRapides(s,'personnel',ref,'sortie').find(r=>r.posteId==='rec'),d=detailOccurrence(s,'personnel',r);
 assert.deepEqual([d.prevu,d.paye,d.reste,r.montant],[2000,1200,800,800]);assert.deepEqual(d.versements.map(v=>v.montant),[500,700]);
 const demain=operationsRapides(s,'personnel',jour(1),'sortie').find(r=>r.posteId==='rec');assert.deepEqual([demain.montant,detailOccurrence(s,'personnel',demain).paye],[2000,0]);
});
test('SCA-07 Reste d’une entrée reçue en partie et d’un engagement',()=>{
 const s=faire(vide(),{id:'e',type:'encaisser',libelle:'Salaire',montant:20000,dateISO:ref,entreeId:'sal',occurrenceISO:ref,soldeOccurrence:false}),r=operationsRapides(s,'personnel',ref,'entree')[0],d=detailOccurrence(s,'personnel',r);
 assert.deepEqual([d.prevu,d.paye,d.reste,d.versements.length],[50000,20000,30000,1]);
 const p=operationsRapides(s,'personnel',ref,'sortie').find(r=>r.posteId==='pret');assert.deepEqual([detailOccurrence(s,'personnel',p).prevu,detailOccurrence(s,'personnel',p).reste],[4000,4000]);
});
test('SCA-08 Épingles : recherche au fil de l’écriture, inconnue acceptée, déjà épinglée signalée, plan inchangé',()=>{
 const s=vide(),avant=JSON.stringify(s),postes=postesEpinglables(s,'personnel','sortie',ref);let pref={epingles:[]};
 const chercher=q=>chercherEpingles(q,analyserSaisie(q,ref),postes,[],epinglesActives(postes,pref,'personnel','sortie'),'personnel','sortie');
 assert.deepEqual(chercher('re').resultats.map(p=>p.libelle),['Repas','Recharge']);assert.deepEqual(chercher('rech').resultats.map(p=>p.libelle),['Recharge']);assert.equal(chercher('  ').resultats.length,3);
 pref=basculerEpingle(pref,chercher('rech').resultats[0],'personnel');assert.deepEqual(pref.epingles,['personnel|rec']);assert.deepEqual(chercher('rech'),{resultats:[],deja:'Recharge'});
 const libre=chercher('coiffeur 2000').resultats;assert.deepEqual(libre.map(p=>[p.libelle,p.montant]),[['Coiffeur',2000]]);pref=basculerEpingle(pref,libre[0],'personnel');
 assert.deepEqual(epinglesActives(postes,pref,'personnel','sortie').map(p=>p.libelle),['Coiffeur','Recharge']);assert.equal(epinglesActives(postes,pref,'autre','sortie').length,0);assert.equal(epinglesActives([],pref,'personnel','sortie').length,1);
 pref=basculerEpingle(pref,epinglesActives(postes,pref,'personnel','sortie')[0],'personnel');assert.equal(pref.epinglesLibres.length,0);assert.deepEqual(pref.epingles,['personnel|rec']);assert.equal(JSON.stringify(s),avant);
});
test('SCA-09 Compte vide et montants courts',()=>{const s=vide();assert.deepEqual(saisiesRecentes(s,'personnel'),[]);const t=statistiquesRecentes(s,'personnel',[]);assert.deepEqual([t.lignes,t.depense,t.recu,t.eco,t.categorie],[0,0,0,null,undefined]);assert.equal(montantCourt(3500),'3,5K');assert.equal(montantCourt(900),'900');assert.equal(montantCourt(1250000),'1,25M');});
console.log(n+' contrôles réussis');
