const assert=require('node:assert/strict'),{appliquerFenetre,etatTontine,tontinesVisibles}=require('../.recette/domain/fenetresArgent'),{monArgent}=require('../.recette/domain/monArgent'),V=require('../.recette/domain/fenetresVue'),{montantInvestissementRestantJour}=require('../.recette/domain/diagnostic');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const tontine={id:'t',libelle:'Tontine',type:'cotisation',statut:'actif',montantPeriodique:50000,frequence:'Mensuel',dateDebut:'2026-10-01',retourMontant:500000,retourDate:'2027-03-01'};
const compte=(id,nature,solde,x={})=>({id,nom:id,nature,inclus:nature==='gestion',solde,...x});
let k=0;const racine=(x={})=>({soldeActuel:1000000,epargne:{solde:300000,transferts:[]},investissements:[{...tontine}],validations:[],journal:[],suiviFinancier:{commandes:[],reports:[]},
 comptabilite:{version:1,comptes:[compte('Poche','gestion',1000000),compte('Maison','epargne',300000)],ecritures:[],gestionDefaut:'Poche',epargneDefaut:'Maison',commandes:[]},entrees:[],...x});
const faire=(r,c,jour='2026-12-29')=>({...r,...appliquerFenetre(r,{id:'c'+(++k),now:jour+'T10:00:00.000Z',...c})});
const T=r=>r.investissements[0],etat=(r,j='2026-12-29')=>etatTontine(T(r),j);
test('FEN-01 Échéances passées à confirmer, place et prochaine date',()=>{
 const e=etat(racine());assert.deepEqual(e.aConfirmer,['2026-10-01','2026-11-01','2026-12-01']);
 assert.deepEqual([e.places,e.maPlace,e.prochaine,e.verses,e.bloque],[10,5,'2027-01-01',0,0]);
});
test('FEN-02 Verser avec le courant débite une fois ; « déjà compté » ne débite rien',()=>{
 let r=faire(racine(),{type:'tontine_verser',invId:'t',echeances:['2026-10-01','2026-11-01','2026-12-01']});
 assert.deepEqual([r.soldeActuel,r.comptabilite.comptes[0].solde,etat(r).bloque],[850000,850000,150000]);
 assert.throws(()=>faire(r,{type:'tontine_verser',invId:'t',echeances:['2026-10-01']}));
 const d=faire(racine(),{type:'tontine_verser',invId:'t',echeances:['2026-10-01'],dejaCompte:true});assert.deepEqual([d.soldeActuel,etat(d).bloque],[1000000,50000]);
});
test('FEN-03 Bloqué dans le total, jamais dans le disponible ; versement non recompté dans la prévision',()=>{
 const r=faire(racine(),{type:'tontine_verser',invId:'t',echeances:['2026-12-01']}),a=monArgent(r);
 assert.deepEqual([a.disponible,a.enTontine,a.total],[950000,50000,1300000]);
 assert.equal(montantInvestissementRestantJour(T(r),new Date('2026-12-01T12:00:00')),0);
 assert.equal(montantInvestissementRestantJour(T(r),new Date('2027-01-01T12:00:00')),50000);
});
// Case « entrée d’argent » décochée : la somme reçue reste dans la tontine.
const verse=(entree=false)=>{const r=faire(racine(),{type:'tontine_verser',invId:'t',echeances:['2026-10-01','2026-11-01','2026-12-01']});r.investissements[0].tontine.entree=entree;return r;};
test('FEN-04b Case cochée (par défaut) : le tour reçu entre au courant, rien ne reste dans la tontine',()=>{
 const r=faire(verse(true),{type:'tontine_recevoir',invId:'t',montant:500000},'2027-03-01');
 assert.deepEqual([r.soldeActuel,r.comptabilite.comptes[0].solde,etat(r).garde,T(r).retourRecu,monArgent(r).total],[1350000,1350000,0,true,1650000]);
 const u=verse(true);delete u.investissements[0].tontine.entree;assert.equal(faire(u,{type:'tontine_recevoir',invId:'t',montant:200000},'2027-03-01').soldeActuel,1050000);
});
test('FEN-04 Tour : pas avant la date ; reçu gardé dans la tontine, le courant ne bouge pas',()=>{
 assert.equal(etat(verse()).jourDuTour,false);assert.equal(etat(verse(),'2027-03-01').jourDuTour,true);
 const r=faire(verse(),{type:'tontine_recevoir',invId:'t',montant:500000},'2027-03-01');
 assert.deepEqual([r.soldeActuel,etat(r).garde,etat(r).bloque,T(r).retourRecu,monArgent(r).total],[850000,500000,0,true,1650000]);
});
test('FEN-05 Une partie reçue : le reste reste attendu',()=>{
 const r=faire(verse(),{type:'tontine_recevoir',invId:'t',montant:200000},'2027-03-01');
 assert.deepEqual([etat(r).garde,etat(r).attendu,!!T(r).retourRecu,etat(r).bloque],[200000,300000,false,0]);
});
const recu=()=>faire(verse(),{type:'tontine_recevoir',invId:'t',montant:500000},'2027-03-01');
test('FEN-06 Liste : paiement sans toucher le courant, mention gardée ; au-delà de l’argent, refusé',()=>{
 let r=faire(recu(),{type:'tontine_liste_ajouter',invId:'t',libelle:'Frigo',montant:200000},'2027-03-01');
 r=faire(r,{type:'tontine_liste_ajouter',invId:'t',libelle:'Cuisine',montant:400000},'2027-03-01');
 const ids=T(r).tontine.liste.map(l=>l.id);
 assert.throws(()=>faire(r,{type:'tontine_liste_payer',invId:'t',lignes:ids},'2027-03-02'));
 const p=faire(r,{type:'tontine_liste_payer',invId:'t',lignes:[ids[0]]},'2027-03-02');
 assert.deepEqual([p.soldeActuel,etat(p).garde,p.validations[0].montantReel,p.validations[0].cotisation.nom],[850000,300000,200000,'Tontine']);
});
test('FEN-07 Transfert au courant de ce qui reste, puis plus rien à gérer',()=>{
 const r=faire(recu(),{type:'tontine_transferer',invId:'t',montant:500000},'2027-03-02');
 assert.deepEqual([r.soldeActuel,etat(r).garde,monArgent(r).enTontine],[1350000,0,0]);
 assert.equal(tontinesVisibles(r).length,0);
});
test('FEN-08 Arrêter : plus de versement à venir, l’historique reste',()=>{
 const r=faire(verse(),{type:'tontine_arreter',invId:'t'});
 assert.deepEqual([etat(r).aConfirmer.length,etat(r).prochaine,etat(r).verses,monArgent(r).enTontine],[0,undefined,150000,150000]);
 assert.equal(montantInvestissementRestantJour(T(r),new Date('2027-01-01T12:00:00')),0);
});
test('FEN-09 Une liste « à planifier » ponctuelle n’est pas une tontine',()=>{
 assert.equal(tontinesVisibles(racine({investissements:[{...tontine,id:'p',frequence:'Ponctuel',dateDebut:''}]})).length,0);
});
test('FEN-10 Épargne : transférer, puis supprimer rend le solde et range le compte',()=>{
 let r=faire(racine(),{type:'epargne_transferer',compteId:'Maison',montant:100000});
 assert.deepEqual([r.soldeActuel,r.comptabilite.comptes[1].solde],[1100000,200000]);
 assert.throws(()=>faire(r,{type:'epargne_transferer',compteId:'Maison',montant:900000}));
 r=faire(r,{type:'epargne_supprimer',compteId:'Maison'});
 assert.deepEqual([r.soldeActuel,monArgent(r).reserves.length],[1300000,0]);
});
test('FEN-11 Sans comptes séparés',()=>{
 const base=racine({comptabilite:undefined,investissements:[]});
 const r=faire(base,{type:'epargne_transferer',compteId:'epargne',montant:100000});
 assert.deepEqual([r.soldeActuel,r.epargne.solde],[1100000,200000]);
 assert.equal(V.vueEpargne(r,'epargne','2026-12-29').supprimable,false);
});
test('FEN-12 Fenêtre directe pour un seul élément, réunie pour plusieurs ; dates dites',()=>{
 assert.equal(V.cibleDepuisMonArgent(racine()).type,'groupe');
 assert.deepEqual(V.cibleDepuisMonArgent(racine({investissements:[]})),{type:'epargne',id:'Maison'});
 assert.deepEqual(['30 juin 2027','15/03/2027','1er janvier','31 février 2027'].map(x=>V.lireDateDite(x,'2026-12-29')),['2027-06-30','2027-03-15','2027-01-01',undefined]);
});
console.log(n,'contrôles réussis');
