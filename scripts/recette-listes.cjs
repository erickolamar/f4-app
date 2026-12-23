const assert=require('node:assert/strict'),L=require('../.recette/domain/listes'),{appliquerCommandeFinanciere:F}=require('../.recette/domain/operations'),{appliquerCommandeProgramme:MP}=require('../.recette/programmes/commands'),{operationsRapides:Q}=require('../.recette/domain/operationsRapides'),{operationsEffectuees:O}=require('../.recette/domain/fenetreSuivi'),{calculerEcartsPeriode:E}=require('../.recette/domain/ecarts'),{tracerVariationsSolde:T}=require('../.recette/domain/historiqueSolde'),{appliquerCommandeCompte:C}=require('../.recette/domain/comptes'),{saisiesRecentes:R}=require('../.recette/domain/saisieCarnet'),{enumererEcheances:N}=require('../.recette/domain/echeances'),{programmesVides,jourISO,fondsProgramme}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);},today=jourISO(),plus=k=>{const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+k);return jourISO(d);};
const seed=()=>({onboardingDone:true,soldeActuel:500000,charges:[],engagements:[],besoins:[],entrees:[],validations:[],reglements:[],imprevus:[],journal:[],mouvementsSolde:[],epargne:{solde:0,transferts:[]},epargnesRegulieres:[],investissements:[],ajustementsSolde:[],ecartsNonJustifies:[],suiviFinancier:registreVide(),programmes:programmesVides(),horizonResultats:{mode:'fixe',mois:1,finISO:plus(30)},detailsOperations:{},lotsSaisie:[]});
/** Même suite que le magasin : écriture, suivi des listes, trace du solde. */
const set=(s,p)=>{let x={...s,...p};if(p.validations||p.programmes)x={...x,...L.suivreListes(s,x)};return{...x,mouvementsSolde:[...s.mouvementsSolde,...T(s,x)]};};
const fin=(s,c)=>set(s,F(s,c)),mini=(s,c)=>set(s,MP(s,{programmeId:'mini',...c}));
const charge=(id,libelle,montant,dateISO=today,x={})=>({id,libelle,montant,type:'Variable',periode:'Ponctuel',dateSpecifique:dateISO,...x});
const ligne=(id,libelle,montant,x={})=>({id,libelle,quantite:1,prix:montant,montant,...x}),B=(titre,...lignes)=>({titre,budget:0,lignes});
const liste=(s,ctx='personnel')=>Object.values(s.listesDepenses||{}).find(l=>l.contexte===ctx);
let k=0;const pointer=(s,parts,jour=today)=>{const l=liste(s,parts.ctx||'personnel'),id='geste-'+(++k),now=jour+'T10:00:00.000Z',op=L.operationDuJour(s,l,jour,'op-'+id);return set(s,L.ecrireListe(s,{...l,lignes:l.lignes.map(x=>x.id in parts?L.payerLigne(x,parts[x.id],op,jour,now):x)},id,now));};
const reste=(s,nom,jour=today)=>Q(s,'personnel',jour,'sortie').find(x=>x.libelle===nom)?.montant??0,lignesJour=s=>O(s,'personnel').filter(a=>!/^Annulation/.test(a.libelle));

test('LIS-01 Écriture libre : quantité, prix, milliers, k ; l’autre lecture est proposée, jamais imposée',()=>{
 const f=t=>{const l=L.lireLigne(t);return[l.libelle,l.quantite,l.prix,l.montant,l.autre];};
 assert.deepEqual(f('Bière 4 500'),['Bière',4,500,2000,4500]);assert.deepEqual(f('4 bières 500'),['Bières',4,500,2000,0]);assert.deepEqual(f('Sac 4000'),['Sac',1,4000,4000,0]);assert.deepEqual(f('Loyer 70 000'),['Loyer',1,70000,70000,0]);assert.deepEqual(f('Terrain 1 200 500'),['Terrain',1,1200500,1200500,0]);assert.deepEqual(f('2 x 1500 pain'),['Pain',2,1500,3000,0]);assert.deepEqual(f('riz 3×2 000'),['Riz',3,2000,6000,0]);assert.deepEqual(f('pain 5k'),['Pain',1,5000,5000,0]);assert.deepEqual(f('taxi'),['Taxi',1,0,0,0]);assert.deepEqual(f('Frais fixes 200'),['Frais fixes',1,200,200,0]);assert.deepEqual(f('viande 1,5 3000'),['Viande',1.5,3000,4500,0]);
 const c=L.lireCollage('- Riz 1500\n2. Poisson 2 1000\nSans prix\n\nEau 300; Sel 100');assert.deepEqual([c.lignes.map(x=>x.montant),c.ignorees],[[1500,2000,300,100],1]);
});
test('LIS-02 Dépense proche : même nom, puis catégorie ; jamais le titre ni un mot trop court',()=>{
 const l=[{libelle:'Taxi',categorie:'Transport'},{libelle:'Restaurant',categorie:'Repas'},{libelle:'Gaz',categorie:'Non classé'}];assert.equal(L.depenseProche('Transport','Sortie',l).libelle,'Taxi');assert.equal(L.depenseProche('tax','x',l).libelle,'Taxi');assert.equal(L.depenseProche('Restaurant','Restaurant',l),undefined);assert.equal(L.depenseProche('ta','x',l),undefined);assert.equal(L.depenseProche('Non classé','x',l),undefined);
});
test('LIS-03 Liste d’une dépense imprévue : une opération, un seul débit, la ligne liée règle le plan',()=>{
 let s=seed();s.charges=[charge('taxi','Taxi',1000),charge('t2','Taxi',1000,plus(1))];s=fin(s,{id:'op',type:'payer',libelle:'Restaurant',montant:25000,dateISO:today});
 s=set(s,L.attacherListe(s,'personnel','op',B('Restaurant',ligne('a','Poulet',9000),ligne('b','Transport',1000,{lien:{libelle:'Taxi'}}))));
 assert.equal(s.soldeActuel,475000);assert.equal(s.validations.length,1);assert.equal(reste(s,'Taxi'),0);assert.equal(reste(s,'Taxi',plus(1)),1000);assert.deepEqual(liste(s).lignes.map(x=>[x.libelle,x.montant]),[['Poulet',9000],['Transport',1000],['Non détaillé',15000]]);
 assert.deepEqual(s.detailsOperations['personnel|op'].details.map(d=>[d.libelle,d.montant,d.lien]),[['Poulet',9000,undefined],['Transport',1000,'Taxi']]);
 const e=E(s,today,today);assert.deepEqual([e.depensesReelles,e.horsPlan],[25000,24000]);assert.equal(lignesJour(s).length,1);assert.equal(R(s,'personnel').filter(x=>!x.prevision).length,1);
 s=fin(s,{id:'x',type:'annuler_paiement',validationId:'op',motif:'Erreur'});assert.equal(s.soldeActuel,500000);assert.equal(reste(s,'Taxi'),1000);assert.equal(liste(s),undefined);
});
const prevue=(liee=true)=>{let s=seed();s.charges=[charge('taxi','Taxi',1000)];s=fin(s,{id:'an',type:'planifier',nature:'sortie',libelle:'Anniversaire',montant:34000,dateISO:today});return set(s,L.attacherListe(s,'personnel','an',B('Anniversaire',ligne('g','Gâteau',15000),ligne('b','Boissons',6000,{quantite:10,prix:600}),ligne('t','Transport',1000,liee?{lien:{libelle:'Taxi'}}:{}),ligne('s','Salle',12000))));};
test('LIS-04 Liste à prévoir : solde inchangé ; la ligne liée n’est pas prévue deux fois',()=>{const s=prevue();assert.equal(s.soldeActuel,500000);assert.equal(L.totalListe(liste(s)),34000);assert.equal(reste(s,'Anniversaire'),33000);assert.equal(reste(s,'Taxi'),1000);assert.equal(reste(prevue(false),'Anniversaire'),34000);assert(liste(s).pointage);});
test('LIS-05 Pointage : une opération par jour, partiel sans question, lien réglé, plan et solde justes',()=>{
 let s=prevue();s=pointer(s,{g:15000});s=pointer(s,{s:7000});s=pointer(s,{t:1000});
 assert.equal(s.soldeActuel,477000);assert.equal(s.validations.length,1);assert.equal(s.validations[0].montantReel,23000);assert.equal(reste(s,'Taxi'),0);assert.equal(reste(s,'Anniversaire'),11000);
 const h=lignesJour(s);assert.deepEqual(h.map(a=>[a.libelle,a.montant,a.soldeApres]),[['Anniversaire',23000,477000]]);assert.equal(s.mouvementsSolde.reduce((n,m)=>n+m.montant,0),-23000);
 const a=L.avancementListe(liste(s));assert.deepEqual([a.paye,a.reste,a.payees,a.partielles],[23000,11000,2,1]);
 s=pointer(s,{t:0});assert.equal(reste(s,'Taxi'),1000);assert.equal(reste(s,'Anniversaire'),11000);assert.equal(s.soldeActuel,478000);
 s=pointer(s,{t:1000,b:6000,s:12000});assert.equal(reste(s,'Anniversaire'),0);assert.equal(reste(s,'Taxi'),0);assert.equal(s.soldeActuel,466000);assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),0);
 const e=E(s,today,today);assert.equal(e.depensesReelles,34000);assert.equal(e.depassements,0);
});
test('LIS-06 Trois jours de paiement : trois opérations, une seule prévision, retrait sur la plus récente',()=>{
 let s=seed();s=fin(s,{id:'an',type:'planifier',nature:'sortie',libelle:'Fête',montant:30000,dateISO:today});s=set(s,L.attacherListe(s,'personnel','an',B('Fête',ligne('a','A',10000),ligne('b','B',20000))));
 const l=liste(s),v=(op,d,m)=>({operationId:op,dateISO:d,dateHeure:d+'T10:00:00Z',montant:m});s=set(s,L.ecrireListe(s,{...l,lignes:[{...l.lignes[0],versements:[v('j1',plus(-2),4000),v('j2',plus(-1),6000)]},{...l.lignes[1],versements:[v('j3',today,5000)]}]},'trois'));
 assert.deepEqual(s.validations.map(x=>[x.id,x.date,x.montantReel]).sort(),[['j1',plus(-2),4000],['j2',plus(-1),6000],['j3',today,5000]]);assert.equal(reste(s,'Fête'),15000);assert.equal(s.soldeActuel,485000);
 s=pointer(s,{a:3000});assert.equal(s.soldeActuel,492000);assert.deepEqual(s.validations.filter(x=>!x.annulePar&&!x.annulationDe).map(x=>[x.id,x.montantReel]),[['j1',3000],['j3',5000]]);assert.equal(reste(s,'Fête'),22000);
});
test('LIS-07 Transformer une liste enregistrée : une partie, puis rien, revient au solde et au plan',()=>{
 let s=seed();s=fin(s,{id:'op',type:'payer',libelle:'Restaurant',montant:25000,dateISO:today});s=set(s,L.attacherListe(s,'personnel','op',B('Restaurant',ligne('a','Poulet',9000),ligne('b','Vin',16000))));
 const vers=(m)=>{const l=liste(s),id='tr-'+(++k),op=L.operationDuJour(s,l,today,'n'+id);let r=m;s=set(s,L.ecrireListe(s,{...l,pointage:true,lignes:l.lignes.map(x=>{const p=Math.min(r,x.montant);r-=p;return L.payerLigne(x,p,op,today,today+'T10:00:00Z');})},id));};
 vers(10000);assert.equal(s.soldeActuel,490000);assert.equal(reste(s,'Restaurant'),15000);assert.equal(s.charges.length,1);assert.equal(s.validations.length,1);
 vers(0);assert.equal(s.soldeActuel,500000);assert.equal(reste(s,'Restaurant'),25000);assert(liste(s));
 vers(25000);assert.equal(s.soldeActuel,475000);assert.equal(reste(s,'Restaurant'),0);assert.equal(s.charges.length,1);
});
test('LIS-08 Paiement ordinaire, correction et annulation hors de la liste : elle suit',()=>{
 let s=prevue(false);s=fin(s,{id:'libre',type:'payer',libelle:'Anniversaire',montant:18000,dateISO:today,source:{type:'charge',id:'an',dateISO:today}});let l=liste(s);assert.deepEqual(l.lignes.map(L.payeLigne),[15000,3000,0,0]);assert.deepEqual(s.detailsOperations['personnel|libre'].details.map(d=>d.montant),[15000,3000]);
 s=fin(s,{id:'cor',type:'corriger_paiement',validationId:'libre',montant:16000,dateISO:today,libelle:'Anniversaire',motif:'Erreur'});assert.deepEqual(liste(s).lignes.map(L.payeLigne),[15000,1000,0,0]);s=pointer(s,{b:6000});assert.equal(s.soldeActuel,479000);assert.equal(reste(s,'Anniversaire'),13000);
 s=fin(s,{id:'ann',type:'annuler_paiement',validationId:'cor-paiement',motif:'Erreur'});assert.equal(L.payeListe(liste(s)),0);assert.equal(s.soldeActuel,500000);assert.equal(reste(s,'Anniversaire'),34000);
});
test('LIS-09 Économie confirmée : gardée, suspendue si une ligne est décochée, rendue une fois tout payé',()=>{
 let s=seed();s.charges=[charge('r','Restaurant',25000)];s=fin(s,{id:'op',type:'payer',libelle:'Restaurant',montant:20000,dateISO:today,source:{type:'charge',id:'r',dateISO:today},soldeOccurrence:true});s=set(s,L.attacherListe(s,'personnel','op',B('Restaurant',ligne('a','A',5000),ligne('b','B',15000))));assert.equal(reste(s,'Restaurant'),0);assert.equal(E(s,today,today).economiesConfirmees,5000);
 s=set(s,L.ecrireListe(s,{...liste(s),pointage:true},'t'));s=pointer(s,{a:0});assert.equal(reste(s,'Restaurant'),10000);assert.equal(E(s,today,today).economiesConfirmees,0);s=pointer(s,{a:5000});assert.equal(reste(s,'Restaurant'),0);assert.equal(E(s,today,today).economiesConfirmees,5000);assert.equal(s.soldeActuel,480000);
});
test('LIS-10 Comptes : une seule écriture par changement, soldes identiques',()=>{
 let s=seed();s=set(s,C(s,{id:'init',type:'initialiser'}));s=fin(s,{id:'an',type:'planifier',nature:'sortie',libelle:'Fête',montant:3000,dateISO:today});s=set(s,L.attacherListe(s,'personnel','an',B('Fête',ligne('a','A',1000),ligne('b','B',2000))));s=pointer(s,{a:1000});s=pointer(s,{b:500});s=pointer(s,{b:0});
 assert.equal(s.soldeActuel,499000);assert.equal(s.comptabilite.comptes[0].solde,499000);assert.deepEqual(s.comptabilite.ecritures.map(e=>e.montant),[-1000,-500,500]);assert.equal(new Set(s.comptabilite.ecritures.map(e=>e.id)).size,3);assert.equal(new Set(s.journal.map(j=>j.id)).size,s.journal.length);
});
test('LIS-11 Lien vers un budget : l’enveloppe est consommée, sans second débit',()=>{
 let s=seed();const {periodesBudgets}=require('../.recette/domain/budgetsFinanciers');s.charges=[{id:'bud',libelle:'Transport',categorie:'Transport',montant:20000,type:'Variable',periode:'Tous les jours',dateDebut:today,budget:{version:1,periode:'semaine',debutISO:today,suivi:'solde',repartition:'automatique',cloture:'validation'}}];
 const b=()=>periodesBudgets(s,today,today,today)[0].etat;assert.equal(b().depense,0);
 s=fin(s,{id:'op',type:'payer',libelle:'Sortie',montant:5000,dateISO:today});s=set(s,L.attacherListe(s,'personnel','op',B('Sortie',ligne('a','Taxi',1500,{lien:{libelle:'Transport',source:{type:'charge',id:'bud',dateISO:today}}}),ligne('b','Repas',3500))));
 assert.equal(b().depense,1500);assert.equal(s.soldeActuel,495000);
});
const projet=()=>{let s=seed();for(const c of [{id:'c',type:'creer',titre:'Mission',budget:50000,debutISO:today,finISO:plus(7),mode:'transfert',interfaceF4:true},{id:'f',type:'mouvement',mouvement:{nature:'apport',source:'externe',destination:'mini',montant:50000,dateISO:today,statut:'confirme',certain:true}},{id:'l1',type:'ligne',ligne:{id:'taxi',nature:'depense',libelle:'Taxi',montant:1000,dateISO:today,frequence:'Ponctuel',payeur:'programme'}},{id:'l2',type:'ligne',ligne:{id:'hotel',nature:'depense',libelle:'Hôtel',montant:20000,dateISO:today,frequence:'Ponctuel',payeur:'programme'}}])s=mini(s,c);return s;};
const resteMini=(s,nom)=>Q(s,'mini',today,'sortie').find(x=>x.libelle===nom)?.montant??0;
test('LIS-12 Mini F4 : pointage, lien et retour, sur les fonds du projet',()=>{
 let s=projet();s=set(s,L.ecrireListe(s,{id:'h',contexte:'mini',titre:'Hôtel',dateISO:today,pointage:true,source:{type:'charge',id:'hotel',dateISO:today},lignes:[{...ligne('a','Nuit',19000),versements:[]},{...ligne('t','Course',1000,{lien:{libelle:'Taxi'}}),versements:[]}]},'h1'));assert.equal(fondsProgramme(s.programmes,'mini'),50000);
 const payer=(p)=>{s=pointer(s,{ctx:'mini',...p});};payer({t:1000});assert.equal(resteMini(s,'Taxi'),0);assert.equal(resteMini(s,'Hôtel'),19000);payer({a:9000});assert.equal(fondsProgramme(s.programmes,'mini'),40000);assert.equal(s.programmes.operations.length,1);assert.equal(resteMini(s,'Hôtel'),10000);
 assert.deepEqual(O(s,'mini').map(a=>[a.libelle,a.montant]).filter(a=>a[0]==='Hôtel'),[['Hôtel',10000]]);payer({t:0});assert.equal(resteMini(s,'Taxi'),1000);assert.equal(s.soldeActuel,500000);assert.equal(new Set(s.programmes.commandes).size,s.programmes.commandes.length);
 payer({a:0});assert.equal(fondsProgramme(s.programmes,'mini'),50000);assert.equal(resteMini(s,'Hôtel'),20000);
});
test('LIS-13 Anciennes données : sans liste, rien ne change ; un ancien détail se lit sans être réécrit',()=>{
 let s=fin(seed(),{id:'v',type:'payer',libelle:'Courses',montant:5000,dateISO:today});s.detailsOperations={'personnel|v':{contexte:'personnel',operationId:'v',details:[{id:'1',libelle:'Riz',montant:3000}],origine:'liste'}};const avant=JSON.stringify(s),l=L.listeOuDetails(s,'personnel',{operationId:'v'});assert.deepEqual(l.lignes.map(x=>[x.libelle,x.montant]),[['Riz',3000],['Non détaillé',2000]]);assert.equal(JSON.stringify(s),avant);assert.deepEqual(L.suivreListes(s,s),{});
 s=set(s,L.ecrireListe(s,{...l,pointage:true},'t'));assert.equal(s.soldeActuel,495000);
});
test('LIS-14 Refus sans écriture : ligne sans nom, montant nul, opération annulée',()=>{const s=prevue(false),avant=JSON.stringify(s),l=liste(s);assert.throws(()=>L.ecrireListe(s,{...l,lignes:[{...l.lignes[0],libelle:' '}]},'z'));assert.throws(()=>L.ecrireListe(s,{...l,lignes:[{...l.lignes[0],montant:0}]},'z'));assert.throws(()=>L.ecrireListe(s,{...l,lignes:[]},'z'));assert.equal(JSON.stringify(s),avant);});
test('LIS-15 Même geste rejoué : aucune écriture en double',()=>{let s=prevue(false);const l=liste(s),x={...l,lignes:l.lignes.map(y=>y.id==='g'?L.payerLigne(y,15000,'opx',today,today+'T10:00:00Z'):y)};s=set(s,L.ecrireListe(s,x,'g1'));const solde=s.soldeActuel;s=set(s,L.ecrireListe(s,x,'g1'));assert.equal(s.soldeActuel,solde);assert.equal(s.validations.length,1);});
console.log(n+' contrôles réussis');
