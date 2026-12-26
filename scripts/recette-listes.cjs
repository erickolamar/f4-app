const assert=require('node:assert/strict'),L=require('../.recette/domain/listes'),{appliquerCommandeFinanciere:F}=require('../.recette/domain/operations'),{appliquerCommandeProgramme:MP}=require('../.recette/programmes/commands'),{operationsRapides:Q}=require('../.recette/domain/operationsRapides'),{operationsEffectuees:O}=require('../.recette/domain/fenetreSuivi'),{calculerEcartsPeriode:E}=require('../.recette/domain/ecarts'),{tracerVariationsSolde:T}=require('../.recette/domain/historiqueSolde'),{appliquerCommandeCompte:C}=require('../.recette/domain/comptes'),{saisiesRecentes:R}=require('../.recette/domain/saisieCarnet'),{enumererEcheances:N,resteSource}=require('../.recette/domain/echeances'),{programmesVides,jourISO,fondsProgramme}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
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
 vers(10000);assert.equal(s.soldeActuel,490000);assert.equal(reste(s,'Restaurant'),15000);assert.equal(s.besoins.length,1);assert.equal(s.charges.length,0);assert.equal(s.validations.length,1);
 vers(0);assert.equal(s.soldeActuel,500000);assert.equal(reste(s,'Restaurant'),25000);assert(liste(s));
 vers(25000);assert.equal(s.soldeActuel,475000);assert.equal(reste(s,'Restaurant'),0);assert.equal(s.besoins.length,1);assert.equal(s.charges.length,0);
});
test('LIS-08 Paiement ordinaire, correction et annulation hors de la liste : elle suit',()=>{
 let s=prevue(false);s=fin(s,{id:'libre',type:'payer',libelle:'Anniversaire',montant:18000,dateISO:today,source:{type:'charge',id:'an',dateISO:today}});let l=liste(s);assert.deepEqual(l.lignes.map(L.payeLigne),[15000,3000,0,0]);assert.deepEqual(s.detailsOperations['personnel|libre'].details.map(d=>d.montant),[15000,3000]);
 s=fin(s,{id:'cor',type:'corriger_paiement',validationId:'libre',montant:16000,dateISO:today,libelle:'Anniversaire',motif:'Erreur'});assert.deepEqual(liste(s).lignes.map(L.payeLigne),[15000,1000,0,0]);s=pointer(s,{b:6000});assert.equal(s.soldeActuel,479000);assert.equal(reste(s,'Anniversaire'),13000);
 s=fin(s,{id:'ann',type:'annuler_paiement',validationId:'cor-paiement',motif:'Erreur'});assert.equal(L.payeListe(liste(s)),0);assert.equal(s.soldeActuel,500000);assert.equal(reste(s,'Anniversaire'),34000);
});
test('LIS-09 Économie confirmée : gardée, suspendue si une ligne est décochée, rendue une fois tout payé',()=>{
 let s=seed();s.charges=[charge('r','Restaurant',25000)];s=fin(s,{id:'op',type:'payer',libelle:'Restaurant',montant:20000,dateISO:today,source:{type:'charge',id:'r',dateISO:today},soldeOccurrence:true});s=set(s,L.attacherListe(s,'personnel','op',B('Restaurant',ligne('a','A',5000),ligne('b','B',15000))));assert.equal(reste(s,'Restaurant'),0);assert.equal(E(s,plus(-1),today).economiesConfirmees,5000);
 s=set(s,L.ecrireListe(s,{...liste(s),pointage:true},'t'));s=pointer(s,{a:0});assert.equal(reste(s,'Restaurant'),10000);assert.equal(E(s,plus(-1),today).economiesConfirmees,0);s=pointer(s,{a:5000});assert.equal(reste(s,'Restaurant'),0);assert.equal(E(s,plus(-1),today).economiesConfirmees,5000);assert.equal(s.soldeActuel,480000);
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
/** Le plan et la liste disent toujours la même chose de ce qui reste à payer. */
const plan=(s,id)=>{const src=L.sourceActuelle(s,'personnel',liste(s).source);assert(src);return require('../.recette/domain/echeances').resteSource(s,src);},accord=s=>{const l=liste(s),propre=l.lignes.filter(x=>!x.lien?.source).reduce((n,x)=>n+x.montant-L.payeLigne(x),0);assert.equal(plan(s),propre);const ids=[...new Set(l.lignes.flatMap(x=>x.versements.map(v=>v.operationId)))];for(const id of ids)assert.equal(s.validations.find(v=>v.id===id).montantReel,l.lignes.flatMap(x=>x.versements).filter(v=>v.operationId===id).reduce((n,v)=>n+v.montant,0));};
const changer=(s,f,jour=today)=>set(s,L.ecrireListe(s,{...liste(s),lignes:f(liste(s).lignes)},'chg-'+(++k),jour+'T11:00:00.000Z'));
test('LIS-16 Ligne ajoutée, corrigée ou retirée en cours de pointage : la prévision suit, même après un paiement et un autre jour',()=>{
 let s=seed();s=fin(s,{id:'an',now:plus(-2)+'T08:00:00.000Z',type:'planifier',nature:'sortie',libelle:'Fête',montant:30000,dateISO:today});s=set(s,L.attacherListe(s,'personnel','an',B('Fête',ligne('a','A',10000),ligne('b','B',20000)),{now:plus(-2)+'T08:00:00.000Z'}));
 s=pointer(s,{a:10000},plus(-1));accord(s);s=changer(s,l=>[...l,{...ligne('c','C',5000),versements:[]}]);accord(s);assert.equal(plan(s),25000);assert.equal(s.soldeActuel,490000);
 s=pointer(s,{b:20000,c:5000});accord(s);assert.equal(plan(s),0);assert.equal(E(s,plus(-1),today).depassements,0);assert.equal(s.validations.length,2);
 s=changer(s,l=>[...l,{...ligne('d','D',700),versements:[]}]);assert.equal(plan(s),700);s=pointer(s,{d:700});accord(s);s=changer(s,l=>l.filter(x=>x.id!=='b'));accord(s);assert.equal(s.soldeActuel,484300);assert.equal(E(s,plus(-1),today).depassements,0);
});
test('LIS-17 Dépense reportée ou retirée du plan : la liste garde la bonne prévision, ou en recrée une',()=>{
 let s=seed();s=fin(s,{id:'an',type:'planifier',nature:'sortie',libelle:'Fête',montant:30000,dateISO:today});s=set(s,L.attacherListe(s,'personnel','an',B('Fête',ligne('a','A',10000),ligne('b','B',20000))));s=pointer(s,{a:10000});
 s=fin(s,{id:'rep',type:'reporter_echeance',source:{type:'charge',id:'an',dateISO:today},nouvelleDateISO:plus(3),motif:'Plus tard'});assert.equal(plan(s),20000);assert(L.trouverListe(s,'personnel',{source:{type:'charge',id:'report-rep',dateISO:plus(3)}}));
 s=pointer(s,{b:8000});accord(s);assert.equal(s.soldeActuel,482000);assert.equal(plan(s),12000);
 let t=prevue(false);t=pointer(t,{g:15000});t={...t,charges:t.charges.filter(c=>c.id!=='an')};assert.equal(L.sourceActuelle(t,'personnel',liste(t).source),undefined);t=pointer(t,{b:6000});assert.equal(t.soldeActuel,479000);accord(t);assert.equal(plan(t),13000);assert(liste(t).creee);
});
test('LIS-18 Premier pointage sur une ligne liée : la dépense liée est réglée, rien n’est compté en imprévu',()=>{
 let s=prevue();s={...s,charges:s.charges.map(c=>c.id==='an'?{...c,planification:{etat:'confirmee'}}:c)};s=pointer(s,{t:1000});assert.equal(reste(s,'Taxi'),0);assert.equal(plan(s),33000);assert.equal(s.soldeActuel,499000);let e=E(s,today,today);assert.deepEqual([e.horsPlan,e.depassements,e.depensesReelles],[0,0,1000]);assert.equal(s.imprevus.length,0);
 s=pointer(s,{g:15000,b:6000,s:12000});accord(s);e=E(s,today,today);assert.deepEqual([e.horsPlan,e.depassements,e.depensesReelles],[0,0,34000]);
 let u=seed();u.charges=[charge('taxi','Taxi',1000),charge('pain','Pain',500)];u=fin(u,{id:'op',type:'payer',libelle:'Sortie',montant:1500,dateISO:today});assert.equal(u.imprevus.length,1);u=set(u,L.attacherListe(u,'personnel','op',B('Sortie',ligne('a','Taxi',1000,{lien:{libelle:'Taxi'}}),ligne('b','Pain',500,{lien:{libelle:'Pain'}}))));assert.equal(u.imprevus.length,0);assert.equal(E(u,today,today).horsPlan,0);assert.equal(u.soldeActuel,498500);assert.equal(N(u,today,today).reduce((n,x)=>n+x.reste,0),0);
});
test('LIS-19 Lien plus cher que la dépense liée, ou déjà réglée ailleurs : seul le vrai dû est retiré du plan',()=>{
 let s=seed();s.charges=[charge('taxi','Taxi',1000)];s=fin(s,{id:'op',type:'payer',libelle:'Sortie',montant:5000,dateISO:today});s=set(s,L.attacherListe(s,'personnel','op',B('Sortie',ligne('a','Course',1500,{lien:{libelle:'Taxi'}}),ligne('b','Repas',3500))));assert.equal(E(s,today,today).horsPlan,4000);assert.equal(reste(s,'Taxi'),0);
 let t=seed();t.charges=[charge('taxi','Taxi',1000)];const src={type:'charge',id:'taxi',dateISO:today};t=fin(t,{id:'p',type:'payer',libelle:'Taxi',montant:1000,dateISO:today,source:src});t=fin(t,{id:'op',type:'payer',libelle:'Sortie',montant:5000,dateISO:today});t=set(t,L.attacherListe(t,'personnel','op',B('Sortie',ligne('a','Course',1000,{lien:{libelle:'Taxi',source:src}}),ligne('b','Repas',4000))));assert.equal(E(t,today,today).horsPlan,5000);assert.equal(t.soldeActuel,494000);const v=JSON.stringify(t.validations);t=set(t,L.ecrireListe(t,liste(t),'rien'));assert.equal(JSON.stringify(t.validations),v);
});
test('LIS-20 Paiement ordinaire : les lignes propres d’abord ; une avance sur d’autres jours n’entre pas dans la liste',()=>{
 let s=prevue();s=fin(s,{id:'libre',type:'payer',libelle:'Anniversaire',montant:33000,dateISO:today,source:{type:'charge',id:'an',dateISO:today}});assert.deepEqual(liste(s).lignes.map(x=>[x.id,L.payeLigne(x)]),[['g',15000],['b',6000],['t',0],['s',12000]]);assert.equal(reste(s,'Taxi'),1000);accord(s);s=pointer(s,{t:1000});assert.equal(reste(s,'Taxi'),0);assert.equal(s.validations.length,1);assert.equal(s.soldeActuel,466000);
 let t=seed();t.charges=[{id:'r',libelle:'Repas',montant:2500,type:'Variable',periode:'Tous les jours',dateDebut:today}];const src={type:'charge',id:'r',dateISO:today};t=set(t,L.ecrireListe(t,{id:'l',contexte:'personnel',titre:'Repas',dateISO:today,pointage:true,source:src,lignes:[{...ligne('a','Riz',1500),versements:[]},{...ligne('b','Eau',1000),versements:[]}]},'l0'));t=fin(t,{id:'av',type:'payer',libelle:'Repas',montant:7500,dateISO:today,source:src,avancerSurplus:true});assert.equal(L.payeListe(liste(t)),0);
});
test('LIS-21 Historique : un achat entre deux pointages garde des soldes qui s’enchaînent ; cocher puis décocher ne laisse pas de ligne',()=>{
 let s=prevue(false);s=pointer(s,{g:15000});s=fin(s,{id:'cafe',type:'payer',libelle:'Café',montant:400,dateISO:today});s=pointer(s,{b:6000});s=fin(s,{id:'eau',type:'payer',libelle:'Eau',montant:300,dateISO:today});
 const suite=s=>{const l=lignesJour(s).sort((a,b)=>s.mouvementsSolde.findIndex(m=>m.id===a.fluxId)-s.mouvementsSolde.findIndex(m=>m.id===b.fluxId));let solde=500000;for(const a of l){solde+=a.effetSolde;assert.equal(a.soldeApres,solde,a.libelle);}assert.equal(solde,s.soldeActuel);return l.map(a=>[a.libelle,a.montant]);};
 assert.deepEqual(suite(s),[['Café',400],['Anniversaire',21000],['Eau',300]]);
 let t=prevue(false);t=pointer(t,{g:15000});t=fin(t,{id:'cafe',type:'payer',libelle:'Café',montant:400,dateISO:today});t=pointer(t,{g:0});assert.deepEqual(suite(t),[['Café',400]]);assert.equal(O(t,'personnel').length,1);assert.equal(t.journal.filter(j=>/Anniversaire|Paiement|Annul|Correction/.test(j.libelle)).length>1,true);t=pointer(t,{b:6000});assert.deepEqual(suite(t),[['Café',400],['Anniversaire',6000]]);
});
test('LIS-22 Corriger une liste enregistrée ; un paiement baissé ailleurs ne choisit pas la ligne à notre place',()=>{
 let s=seed();s=fin(s,{id:'op',type:'payer',libelle:'Restaurant',montant:25000,dateISO:plus(-1)});s=set(s,L.attacherListe(s,'personnel','op',B('Restaurant',ligne('a','Poulet',9000),ligne('b','Vin',6000))));s=set(s,L.ecrireListe(s,L.corrigerListe(liste(s),[ligne('a','Poulet',9000),ligne('c','Eau',1000)],10000),'c1'));assert.equal(s.soldeActuel,490000);assert.deepEqual(liste(s).lignes.map(x=>x.libelle),['Poulet','Eau']);assert.equal(s.validations[0].date,plus(-1));assert.equal(s.validations.length,1);
 s=set(s,L.ecrireListe(s,L.corrigerListe(liste(s),[ligne('a','Poulet',9000)],12000),'c2'));assert.deepEqual(liste(s).lignes.map(x=>[x.libelle,x.montant]),[['Poulet',9000],['Non détaillé',3000]]);
 s=fin(s,{id:'cor',type:'corriger_paiement',validationId:'op',montant:8000,dateISO:plus(-1),libelle:'Restaurant',motif:'Erreur'});const a=L.avancementListe(liste(s));assert.deepEqual([a.total,a.paye],[12000,8000]);assert.equal(s.soldeActuel,492000);
});
test('LIS-23 Annuler un geste : même liste, même solde, même après le retrait complet de l’opération',()=>{
 let s=prevue();s=pointer(s,{g:15000});const avant=liste(s),solde=s.soldeActuel;s=pointer(s,{g:0});assert.equal(s.soldeActuel,500000);s=set(s,L.ecrireListe(s,L.reprendreListe(s,avant,'r1'),'r1'));assert.equal(s.soldeActuel,solde);accord(s);const l2=liste(s);s=pointer(s,{b:6000,s:12000,t:1000});s=set(s,L.ecrireListe(s,L.reprendreListe(s,l2,'r2'),'r2'));assert.equal(s.soldeActuel,solde);assert.equal(reste(s,'Taxi'),1000);accord(s);assert.equal(lignesJour(s).length,1);
});
test('LIS-24 Sans titre : chaque ligne est comparée à ce qu’il reste, puis enregistrée à part',()=>{
 const {preparerLotSaisie:P}=require('../.recette/domain/lotSaisie');let s=seed();s.charges=[charge('r','Repas',2500),charge('p','Pain',500),charge('t','Taxi',1000)];const l=[ligne('1','Repas',1500),ligne('2','Repas',1000),ligne('3','Pain',500),ligne('4','Taxi',1700),ligne('5','Savon',300),ligne('6','Taxi',200,{horsPlan:true})],v=L.verifierIndependantes(s,'personnel',today,l);assert.deepEqual(v.map(x=>[x.etat,x.prevu]),[['partielle',2500],['prevue',1000],['prevue',500],['depassement',1000],['imprevue',0],['imprevue',0]]);
 const decisions={1:'partiel',4:'surplus'};s=set(s,P(s,'personnel','lot',v.map(({ligne:x,etat,poste})=>({id:x.id,libelle:poste?.libelle||x.libelle,montant:x.montant,dateISO:today,nature:'sortie',prevue:false,details:[],...(etat==='imprevue'?{horsPlan:true}:{source:poste.source,decision:decisions[x.id]})})),'liste'));assert.equal(s.soldeActuel,494800);assert.equal(s.validations.length,6);assert.equal(s.listesDepenses,undefined);const e=E(s,today,today);assert.deepEqual([e.horsPlan,e.depassements],[500,700]);
});
const depart=(montant,...lignes)=>{let s=seed();s=fin(s,{id:'op',type:'payer',libelle:'Sortie',montant,dateISO:today});return set(s,L.attacherListe(s,'personnel','op',B('Sortie',...lignes)));};
const transformer=(s,parts)=>{const l=liste(s),id='tr-'+(++k),op=L.operationDuJour(s,l,today,'op-'+id);return set(s,L.ecrireListe(s,{...l,pointage:true,lignes:l.lignes.map(x=>x.id in parts?L.payerLigne(x,parts[x.id],op,today,today+'T10:00:00.000Z'):x)},id));};
const prevu=s=>resteSource(s,L.sourceActuelle(s,'personnel',liste(s).source)),corriger=(s,montant,validationId='op',id='cor')=>fin(s,{id,type:'corriger_paiement',validationId,montant,dateISO:today,libelle:'Sortie',motif:'Erreur'});
test('LIS-25 Montant relevé par une correction : la prévision née de la liste ne garde aucun reste',()=>{
 let s=depart(20500,ligne('a','A',8000),ligne('b','B',8500));const l=liste(s);s=set(s,L.ecrireListe(s,{...l,pointage:true,lignes:[...l.lignes,{...ligne('c','C',600),versements:[]}]},'ajout'));assert.equal(prevu(s),600);
 s=corriger(s,21500);assert.equal(L.avancementListe(liste(s)).reste,0);assert.equal(prevu(s),0);assert.equal(s.soldeActuel,478500);
});
test('LIS-26 Correction puis pointage : la ligne de l’historique garde le montant réellement payé',()=>{
 let s=depart(3000,ligne('a','A',500),ligne('b','B',1500));s=corriger(s,3000);s=pointer(s,{a:250});assert.equal(s.soldeActuel,497250);
 const h=O(s,'personnel').find(a=>a.operationId==='cor-paiement');assert.deepEqual([h.montant,h.soldeApres],[2750,497250]);
});
test('LIS-27 Report puis retrait de la ligne restante : le plan se vide, sans économie comptée',()=>{
 let s=depart(21000,ligne('a','A',8000),ligne('b','B',6500),ligne('c','C',6500));s=transformer(s,{b:0});assert.equal(prevu(s),6500);
 s=fin(s,{id:'rep',type:'reporter_echeance',source:liste(s).source,nouvelleDateISO:plus(3),motif:'Plus tard'});assert(s.charges.some(c=>c.id==='report-rep'));
 const l=liste(s);s=set(s,L.ecrireListe(s,{...l,lignes:l.lignes.filter(x=>x.id!=='b')},'retrait'));
 assert(!s.charges.some(c=>c.id==='report-rep'));assert.equal(E(s,today,plus(3)).economiesConfirmees,0);assert.equal(N(s,today,plus(3)).reduce((n,e)=>n+e.reste,0),0);
 s=set(s,L.ecrireListe(s,{...liste(s),pointage:true,lignes:[...liste(s).lignes,{...ligne('d','D',700),versements:[]}]},'retour'));assert.equal(prevu(s),700);
});
test('LIS-28 Retour en arrière : la prévision de la liste se pointe encore, un paiement ordinaire y entre',()=>{
 let s=depart(19000,ligne('a','A',9000),ligne('b','B',10000));s=corriger(s,18000);const avant=liste(s);const l=liste(s);s=set(s,L.ecrireListe(s,{...l,pointage:true,lignes:l.lignes.filter(x=>x.id!=='a')},'sans-a'));
 s=set(s,L.ecrireListe(s,L.reprendreListe(s,avant,'ret'),'ret'));assert(liste(s).pointage);assert.equal(prevu(s),1000);
 s=fin(s,{id:'ord',type:'payer',libelle:'Sortie',montant:400,dateISO:today,source:liste(s).source});assert.equal(L.avancementListe(liste(s)).reste,600);assert.equal(prevu(s),600);
});
const courses=()=>{const s=seed();s.besoins=[{id:'bz',libelle:'Courses',montant:7500,datePrevue:today,planification:{etat:'confirmee'}}];return set(s,L.ecrireListe(s,{id:'cr',contexte:'personnel',titre:'Courses',dateISO:today,creee:true,pointage:true,source:{type:'besoin',id:'bz',dateISO:today},lignes:[['a','Riz',3000],['b','Huile',2000],['c','Poisson',2500]].map(([i,l,n])=>({...ligne(i,l,n),versements:[]}))},'ouvrir'));};
const valider=(s,parts)=>{const l=liste(s),id='val-'+(++k),op='op-'+id,now=today+'T12:'+String(k%60).padStart(2,'0')+':00.000Z';return set(s,L.ecrireListe(s,{...l,lignes:l.lignes.map(x=>x.id in parts?L.payerLigne(x,parts[x.id],op,today,now):x)},id,now));};
const modifier_=(s,f)=>{const l=liste(s);return set(s,L.ecrireListe(s,{...l,lignes:f(l.lignes)},'chg-'+(++k)));};
const plus_=(id,l,n)=>x=>[...x,{...ligne(id,l,n),versements:[]}],sans=id=>x=>x.filter(y=>y.id!==id),montant=(id,n)=>x=>x.map(y=>y.id===id?{...y,prix:n,montant:n}:y);
const champs=(s,i)=>{const l=liste(s),d=L.detailExecution(l,l.executions[i].operationId),f=a=>a.map(x=>x.libelle+' '+x.montant);return[f(d.effectue),f(d.ajoutes),f(d.retires),d.reste];};
test('LIS-29 Une validation = une ligne ; chaque exécution garde son effectué, ses ajouts et son reste',()=>{
 let s=courses();assert.equal(liste(s).depart.length,3);s=valider(s,{a:3000});s=modifier_(s,plus_('d','Savon',500));assert.equal(s.soldeActuel,497000);assert.equal(reste(s,'Courses'),5000);s=modifier_(s,montant('b',2200));s=valider(s,{b:2200,c:1000});
 assert.equal(lignesJour(s).length,2);assert.equal(s.soldeActuel,493800);assert.equal(reste(s,'Courses'),2000);
 assert.deepEqual(champs(s,0),[['Riz 3000'],[],[],4500]);assert.deepEqual(champs(s,1),[['Huile 2200','Poisson 1000'],['Savon 500'],[],2000]);
 const b=L.bilanListe(liste(s));assert.deepEqual([b.depart,b.prevu,b.paye,b.reste,b.ecart,b.executions],[7500,8200,6200,2000,700,2]);assert.deepEqual(b.prix.map(x=>[x.libelle,x.montant]),[['Huile',200]]);
});
test('LIS-30 Ajouter et retirer à répétition pendant le pointage : montants stables, rien en double',()=>{
 let s=valider(courses(),{a:3000});const solde=s.soldeActuel;
 for(let i=0;i<15;i++){s=modifier_(s,plus_('t'+i,'Essai '+i,100));assert.equal(reste(s,'Courses'),4600);s=modifier_(s,sans('t'+i));assert.equal(reste(s,'Courses'),4500);}
 for(let i=0;i<10;i++)s=modifier_(s,plus_('g'+i,'Gardée '+i,100));
 assert.equal(reste(s,'Courses'),5500);assert.equal(s.soldeActuel,solde);assert.equal(s.validations.length,1);assert.equal(s.besoins.length,1);assert.equal(liste(s).lignes.length,13);assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),5500);assert.equal(L.changementsRecents(liste(s)).ajoutes.length,10);assert.deepEqual(L.bilanListe(liste(s)).retires,[]);
});
test('LIS-31 Ajouter après que tout est payé, puis payer : la prévision revient et se solde',()=>{
 let s=valider(courses(),{a:3000,b:2000,c:2500});assert.equal(reste(s,'Courses'),0);s=modifier_(s,plus_('d','Savon',500));assert.equal(reste(s,'Courses'),500);assert.equal(s.soldeActuel,492500);s=valider(s,{d:500});assert.equal(reste(s,'Courses'),0);assert.equal(s.soldeActuel,492000);assert.equal(lignesJour(s).length,2);assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),0);
});
test('LIS-32 Annuler une exécution : solde et prévision rendus, les autres restent',()=>{
 let s=valider(courses(),{a:3000});s=valider(s,{b:2000});const [un,deux]=liste(s).executions.map(e=>e.operationId);
 s=set(s,L.ecrireListe(s,L.annulerExecution(liste(s),deux),'an-2'));assert.equal(s.soldeActuel,497000);assert.equal(reste(s,'Courses'),4500);assert.equal(lignesJour(s).length,1);assert.deepEqual(liste(s).executions.map(e=>e.operationId),[un]);
 s=set(s,L.ecrireListe(s,L.annulerExecution(liste(s),un),'an-1'));assert.equal(s.soldeActuel,500000);assert.equal(reste(s,'Courses'),7500);assert.equal(lignesJour(s).length,0);assert.equal(liste(s).depart.length,3);s=valider(s,{a:3000});assert.equal(s.soldeActuel,497000);
});
test('LIS-33 Clôture par retrait : reste retiré du plan, ligne partielle ramenée au payé, liste close',()=>{
 let s=valider(courses(),{a:3000,c:1000});s=set(s,L.cloturerListe(s,liste(s),'cl'));const l=liste(s),b=L.bilanListe(l);
 assert(l.clotureeLe);assert.equal(s.soldeActuel,496000);assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),0);assert.deepEqual([b.depart,b.paye,b.reste,b.ecart],[7500,4000,0,-3500]);assert.deepEqual(b.retires.map(x=>[x.libelle,x.montant]),[['Huile',2000],['Poisson',1500]]);assert.deepEqual(b.prix,[]);assert.equal(L.peutCloturer(l),false);
});
test('LIS-34 Clôture par report : nouvelle liste à la date, avec sa prévision ; aucun débit',()=>{
 let s=valider(courses(),{a:3000});s=set(s,L.cloturerListe(s,liste(s),'cl',plus(3)));const toutes=Object.values(s.listesDepenses),suite=toutes.find(l=>l.id!=='cr'),close=toutes.find(l=>l.id==='cr');
 assert.equal(toutes.length,2);assert.equal(s.soldeActuel,497000);assert.deepEqual(suite.lignes.map(x=>[x.libelle,x.montant]),[['Huile',2000],['Poisson',2500]]);assert(suite.pointage&&suite.source&&suite.dateISO===plus(3));assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),0);assert.equal(N(s,plus(3),plus(3)).reduce((n,e)=>n+e.reste,0),4500);assert.deepEqual(L.bilanListe(close).retires,[]);assert.equal(L.bilanListe(close).reportees.length,2);
 assert.throws(()=>L.cloturerListe(s,close,'cl2'));
});
const enreg=(s,parts,jour=today)=>{const l=liste(s),op=L.operationEnCours(s,l,jour,'op-enc-'+(++k)),now=jour+'T10:'+String(k%60).padStart(2,'0')+':00.000Z';return set(s,L.ecrireListe(s,L.enregistrerPaiements(l,x=>x.id in parts?parts[x.id]:L.payeLigne(x),op,jour,now),'enc-'+k,now));};
const figer=s=>set(s,L.ecrireListe(s,L.validerListe(liste(s)),'fig-'+(++k)));
const corrige_=(s,id,c)=>{const l=liste(s),x=l.lignes.find(x=>x.id===id);return set(s,L.ecrireListe(s,L.corrigerLigneValidee(l,id,{libelle:x.libelle,quantite:x.quantite,prix:x.prix,montant:x.montant,paye:L.payeLigne(x),...c},today+'T20:00:'+String(++k%60).padStart(2,'0')+'.000Z'),'cor-'+k));};
test('LIS-35 Enregistrer : une seule ligne en cours par jour, rien de figé, décocher rend le solde',()=>{
 let s=enreg(courses(),{a:3000});s=enreg(s,{b:2000});assert.equal(s.soldeActuel,495000);assert.equal(liste(s).enCours.length,1);assert.equal(lignesJour(s).length,1);assert(!liste(s).executions?.length);assert(!L.ligneValidee(liste(s),liste(s).lignes[0]));
 s=set(s,L.ecrireListe(s,L.decocherLigne(liste(s),'a'),'dec'));assert.equal(s.soldeActuel,498000);assert.equal(reste(s,'Courses'),5500);assert.equal(lignesJour(s).length,1);
 s=set(s,L.ecrireListe(s,L.decocherLigne(liste(s),'b'),'dec2'));assert.equal(s.soldeActuel,500000);assert.equal(lignesJour(s).length,0);assert(!liste(s).enCours);
});
test('LIS-36 Valider fige : une exécution avec ajout, la ligne suivante reste à part',()=>{
 let s=enreg(courses(),{b:2000});s=modifier_(s,plus_('d','Savon',500));s=enreg(s,{c:2500});assert.equal(liste(s).enCours.length,1);s=figer(s);
 const l=liste(s);assert(!l.enCours);assert.equal(l.executions.length,1);assert.deepEqual(champs(s,0),[['Huile 2000','Poisson 2500'],['Savon 500'],[],3500]);assert(L.ligneValidee(l,l.lignes[1]));assert.equal(s.soldeActuel,495500);
 s=enreg(s,{a:3000});assert.equal(lignesJour(s).length,2);assert.equal(liste(s).executions.length,1);s=figer(s);assert.equal(liste(s).executions.length,2);
});
test('LIS-37 Achats sur deux jours : deux lignes, chaque date gardée à la validation',()=>{
 let s=enreg(courses(),{a:3000},plus(-1));s=enreg(s,{b:2000});assert.equal(liste(s).enCours.length,2);s=figer(s);
 assert.deepEqual(liste(s).lignes.slice(0,2).map(x=>x.versements[0].dateISO),[plus(-1),today]);assert.equal(liste(s).executions.length,2);assert.equal(s.soldeActuel,495000);
});
test('LIS-38 Corriger une ligne validée : date et heure gardées, seule la différence compte',()=>{
 let s=figer(enreg(courses(),{a:3000,b:2000,c:2500}));const avant=liste(s).lignes.map(x=>x.versements[0]);
 s=corrige_(s,'a',{prix:2800,montant:2800,paye:2800});let l=liste(s);assert.equal(s.soldeActuel,492700);assert.deepEqual([l.lignes[0].versements[0].dateHeure,l.lignes[0].versements[0].dateISO,l.lignes[0].versements[0].operationId],[avant[0].dateHeure,avant[0].dateISO,avant[0].operationId]);assert.deepEqual(l.lignes.slice(1).map(x=>x.versements[0]),avant.slice(1));assert.equal(l.executions.length,1);assert.equal(l.executions[0].reste,0);assert.deepEqual(l.corrections.map(c=>[c.libelle,c.avant,c.apres]),[['Riz',3000,2800]]);assert.equal(lignesJour(s).length,1);
 s=corrige_(s,'b',{paye:0});l=liste(s);assert.equal(s.soldeActuel,494700);assert.equal(reste(s,'Courses'),2000);assert.equal(l.executions[0].reste,2000);assert.equal(l.executions.length,1);assert(!L.ligneValidee(l,l.lignes[1]));
 s=corrige_(s,'c',{paye:1000});assert.equal(s.soldeActuel,496200);assert.equal(liste(s).executions[0].reste,3500);
});
test('LIS-39 Corriger à la hausse, puis après clôture sans rouvrir la prévision',()=>{
 let s=figer(enreg(courses(),{a:3000,b:2000}));s=corrige_(s,'a',{prix:3200,montant:3200,paye:3200});assert.equal(s.soldeActuel,494800);assert.equal(reste(s,'Courses'),2500);
 s=set(s,L.cloturerListe(s,liste(s),'cl'));s=corrige_(s,'a',{prix:2900,montant:2900,paye:2900});let l=liste(s);assert(l.clotureeLe);assert.equal(s.soldeActuel,495100);assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),0);
 s=corrige_(s,'b',{paye:1500});l=liste(s);assert.equal(l.lignes.find(x=>x.id==='b').montant,1500);assert.equal(s.soldeActuel,495600);assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),0);
 s=corrige_(s,'b',{paye:0});l=liste(s);assert.deepEqual(l.lignes.map(x=>x.id),['a']);assert.equal(s.soldeActuel,497100);assert.equal(N(s,today,today).reduce((n,e)=>n+e.reste,0),0);
});
console.log(n+' contrôles réussis');
