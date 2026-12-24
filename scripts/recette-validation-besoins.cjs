const assert=require('node:assert/strict'),G=require('../.recette/domain/validationGroupe'),L=require('../.recette/domain/listes'),V=require('../.recette/domain/validationListe');
const seed=()=>({onboardingDone:true,soldeActuel:500000,charges:[],engagements:[],entrees:[],validations:[],reglements:[],imprevus:[],journal:[],mouvementsSolde:[],epargne:{solde:0,transferts:[]},suiviFinancier:{decisions:[],commandes:[],encaissements:[]},programmes:{items:[],lignes:[],operations:[]},listesDepenses:{},detailsOperations:{},
 besoins:[{id:'f',libelle:'Frigo',montant:180000},{id:'p',libelle:'Permis',montant:90000},{id:'x',libelle:'Payé',montant:0}]});
let s=seed();
const envoyees=G.lignesAEnvoyer(s,['f','p','x']);
assert.deepEqual(envoyees.map(l=>[l.id,l.n,l.g]),[['f~tout',180000,undefined],['p~tout',90000,undefined]]);
const reponse=[{...envoyees[0],pu:165000,n:165000,ok:true},{...envoyees[1],ok:false},{id:'ajout-1',label:'Multiprise',q:1,pu:4000,n:4000,ok:true}];
const cle='groupe|a';s.validationsListes={[cle]:{token:'ab'.repeat(32),envoyees,etat:'recue',reponse}};
assert.equal(G.empechement(s,s.besoins[0]),'En attente de validation');
assert.deepEqual(G.lignesAEnvoyer(s,['f']),[]);
s={...s,...G.executerGroupe(s,cle)};
const b=id=>s.besoins.find(x=>x.id===id),v=s.validationsListes[cle];
assert.equal(s.soldeActuel,500000);assert.equal(v.etat,'execution');
assert.equal(b('f').montant,165000);assert.equal(b('p').montant,90000);assert.equal(G.listeDuBesoin(s,'p'),undefined);assert.equal(G.empechement(s,b('p')),undefined);
assert.equal(G.empechement(s,b('f')),'Déjà en pointage');
assert.equal(Object.keys(v.cibles).length,2);assert.throws(()=>G.executerGroupe(s,cle));
console.log('PASS exécution : montant modifié, non validé inchangé, ligne ajoutée en nouveau besoin, solde intact');
for(const c of Object.values(v.cibles)){const l=G.listeDuBesoin(s,c.besoin),x=l.lignes.find(x=>x.id===c.ligne),op=L.operationDuJour(s,l,'2026-12-24','op-'+c.besoin);s={...s,...L.ecrireListe(s,{...l,lignes:l.lignes.map(y=>y.id===x.id?L.payerLigne(y,y.montant,op,'2026-12-24','2026-12-24T10:00:00.000Z'):y)},'g-'+c.besoin,'2026-12-24T10:00:00.000Z')};}
assert.equal(s.soldeActuel,500000-165000-4000);assert.equal(b('p').montant,90000);assert.equal(s.validations.length,2);
console.log('PASS paiement : chacun sur son besoin, une seule fois');
let t=seed();t.validationsListes={[cle]:{token:'cd'.repeat(32),envoyees,etat:'recue',reponse}};t.besoins[0].montant=170000;
t={...t,...G.executerGroupe(t,cle)};assert.equal(t.besoins[0].montant,170000);assert.deepEqual(t.validationsListes[cle].ignores,['Frigo']);
console.log('PASS besoin changé depuis l’envoi : laissé tel quel et signalé');
assert.equal(V.titreGroupe(envoyees,0,envoyees),undefined);
