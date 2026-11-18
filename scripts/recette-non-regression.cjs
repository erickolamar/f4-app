const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ancien=require('../tests/reference-passe0/domain/diagnostic'),nouveau=require('../.recette/domain/diagnostic');
const avantPeriode=require('../tests/reference-passe0/domain/periode'),apresPeriode=require('../.recette/domain/periode');
const {programmesVides}=require('../.recette/programmes/finance');
const cases=[];for(let n=0;n<60;n++){
 const inputs={soldeInitial:(n-10)*1700,charges:[{id:'c',libelle:'Charge '+n,montant:500+n*37,type:'Fixe',periode:n%3===0?'Mensuel':n%3===1?'Tous les jours':'Ponctuel',jourDuMois:18,dateSpecifique:'2026-11-20',avances:n%4===0?[{date:'2026-11-20',montant:100}]:[]}],entrees:[{id:'r',libelle:'Revenu',montant:10000+n*350,periode:'Mensuel',jourDuMois:25,certain:n%5!==0}],engagements:[{id:'e',libelle:'Dette',montant:3000,datePrevueRemb:'2026-11-22'}],besoins:[{id:'b',libelle:'Besoin',montant:1200,datePrevue:'2026-11-23',realise:n%2===0}],epargnesRegulieres:[],investissements:[]};
 const debut=new Date(2026,10,18),fin=new Date(2026,11,18);
 assert.deepEqual(nouveau.construireDiagnostic(inputs,debut,fin),ancien.construireDiagnostic(inputs,debut,fin));
 assert.deepEqual(nouveau.construireDiagnostic({...inputs,programmes:programmesVides()},debut,fin),ancien.construireDiagnostic(inputs,debut,fin));
 const clean=r=>({total:r.total,debutISO:r.debutISO,finISO:r.finISO,items:r.items.map(({sourceId,...i})=>i)});
 for(const vue of ['jour','semaine','mois'])assert.deepEqual(clean(apresPeriode.depensesPrevues(inputs.charges,inputs.engagements,inputs.besoins,vue,debut,programmesVides())),clean(avantPeriode.depensesPrevues(inputs.charges,inputs.engagements,inputs.besoins,vue,debut)));
 cases.push({id:n+1,pass:true});
}
const result={reference:'e5284978e7159422feb75776822121fb2bfdc153',cas:cases.length,comparaisons:cases.length*5,failed:0};fs.mkdirSync(path.join(__dirname,'../docs/passe1'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../docs/passe1/non-regression-financiere.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
