// Réinitialisation partielle : soldes inchangés, données relisibles, plan réglé conservé.
const assert=require('node:assert/strict');
const {reinitialiserPartie}=require('../.recette/domain/reinitialisation');
const {appliquerCommandeFinanciere}=require('../.recette/domain/operations');
const {appliquerCommandeCompte}=require('../.recette/domain/comptes');
const {lireSauvegarde}=require('../.recette/domain/sauvegarde');
const {calculerResultats}=require('../.recette/domain/resultats');
const {programmesVides}=require('../.recette/programmes/finance'),{registreVide}=require('../.recette/domain/resultatsTypes');
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Douala',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let s={onboardingDone:true,profile:{},soldeActuel:100000,charges:[{id:'transport',libelle:'Transport',montant:5000,type:'Fixe',periode:'Ponctuel',dateSpecifique:today}],entrees:[{id:'salaire',libelle:'Salaire',montant:200000,periode:'Mensuel',jourDuMois:28,certain:true}],engagements:[{id:'loyer',libelle:'Loyer',montant:30000,datePrevueRemb:today}],besoins:[{id:'frigo',libelle:'Frigo',montant:40000,datePrevue:today}],validations:[],reglements:[],journal:[],imprevus:[],investissements:[],epargnesRegulieres:[],ajustementsSolde:[],impayesIgnores:[],ecartsNonJustifies:[],epargne:{solde:0,objectif:0,transferts:[]},programmes:programmesVides(),suiviFinancier:registreVide()};
const pas=c=>{s={...s,...appliquerCommandeFinanciere(s,c)};};
s={...s,...appliquerCommandeCompte(s,{id:'init',type:'initialiser'})};
pas({id:'p1',type:'payer',libelle:'Transport',montant:5000,dateISO:today,source:{type:'charge',id:'transport',dateISO:today}});
pas({id:'p2',type:'payer',libelle:'Loyer',montant:30000,dateISO:today,source:{type:'engagement',id:'loyer',dateISO:today}});
pas({id:'p3',type:'payer',libelle:'Frigo',montant:15000,dateISO:today,source:{type:'besoin',id:'frigo',dateISO:today}});
pas({id:'p4',type:'payer',libelle:'Pain',montant:1000,dateISO:today});
pas({id:'r1',type:'encaisser',libelle:'Prime',montant:7000,dateISO:today});
const compte=s.comptabilite.comptes.find(c=>c.nature==='gestion');
s={...s,ecartsNonJustifies:[],...appliquerCommandeCompte(s,{id:'rap',type:'rapprocher',compteId:compte.id,solde:s.soldeActuel-2000,motif:'Compté',dateISO:today})};
lireSauvegarde(JSON.stringify(s));
const reste=x=>calculerResultats(x).plan.resteDu;
for(const partie of ['entrees','depenses','plan']){
 const apres={...s,...reinitialiserPartie(s,partie)};
 lireSauvegarde(JSON.stringify(apres));
 assert.equal(apres.soldeActuel,s.soldeActuel,partie+' : solde');
 assert.deepEqual(apres.comptabilite.comptes,s.comptabilite.comptes,partie+' : comptes');
 if(partie==='depenses'){assert.equal(apres.validations.length,0);assert.equal(reste(apres),reste(s),'le réglé reste réglé');}
 if(partie==='entrees'){assert.equal(apres.entrees.length,0);assert.equal(apres.validations.length,s.validations.length);}
 if(partie==='plan'){assert.equal(apres.charges.length+apres.engagements.length+apres.besoins.length,0);assert.equal(apres.validations.length,s.validations.length);assert.equal(reste(apres),0);}
 console.log('PASS',partie);
}
