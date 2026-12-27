const assert=require('node:assert/strict'),{monArgent}=require('../.recette/domain/monArgent');
let n=0;const test=(nom,f)=>{f();n++;console.log('PASS',nom);};
const racine=(x={})=>({soldeActuel:0,epargne:{solde:0,transferts:[]},investissements:[],...x});
const compte=(nom,nature,solde,x={})=>({id:nom,nom,nature,inclus:true,solde,...x});
test('ARG-01 Sans comptes séparés : solde principal et épargne, rien d’autre',()=>{
 const a=monArgent(racine({soldeActuel:120000,epargne:{solde:300000,transferts:[]}}));
 assert.deepEqual([a.disponible,a.epargne,a.total,a.reserves.map(x=>x.nom)],[120000,300000,420000,['Épargne']]);
 assert.equal(monArgent(racine()).reserves.length,0);
});
test('ARG-02 Courant, réserve, hors solde et argent confié : chacun compté une seule fois ou pas du tout',()=>{
 const a=monArgent(racine({soldeActuel:999,comptabilite:{comptes:[compte('Poche','gestion',100000),compte('Banque','gestion',50000,{inclus:false}),compte('Tontine','epargne',200000),compte('Vide','epargne',0),compte('Caisse amie','epargne',70000,{aAutrui:true})]}}));
 assert.deepEqual([a.disponible,a.epargne,a.total,a.confie],[100000,250000,350000,70000]);
 assert.deepEqual(a.reserves.map(x=>[x.nom,x.note]),[['Banque','hors solde F4'],['Tontine',undefined],['Vide',undefined]]);
});
test('ARG-03 Cotisations en cours montrées, jamais ajoutées au total',()=>{
 const c=(id,x={})=>({id,libelle:id,type:'cotisation',statut:'actif',montantPeriodique:5000,...x});
 const a=monArgent(racine({soldeActuel:1000,investissements:[c('a'),c('recu',{retourRecu:true}),c('fini',{statut:'termine'}),c('p',{type:'epargne_programmee'})]}));
 assert.deepEqual([a.cotisations.map(x=>x.id),a.total],[['a'],1000]);
});
console.log(n,'contrôles réussis');
