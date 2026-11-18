import type {AppStore,Charge,Engagement,Besoin,ValidationSuivi} from '../store/useAppStore';
import type {CommandeFinanciere,ReferenceEcheance} from './resultatsTypes';
import {normaliserRegistre} from './resultatsTypes';
import {chargeEstApplicableLeJour,getMontantChargePourDate} from './charges';
import {dateLocale} from '../programmes/finance';
import {montantInitialSource,etatEcheance,cleEcheance} from './echeances';
import {arrondi,dateValide,jourISO,montantValide,programmePourSource} from '../programmes/finance';
function exige(ok:unknown,message:string):asserts ok {if(!ok)throw Error(message);}
/** Écriture atomique et rejouable : aucune simulation ne passe par cette fonction. */
export function appliquerCommandeFinanciere(root:AppStore,c:CommandeFinanciere):Partial<AppStore> {
 const initial=normaliserRegistre(root.suiviFinancier);if(initial.commandes.includes(c.id))return {};
 exige(c.id,'Référence de l’opération manquante.');
 const registre={...initial,commandes:[...initial.commandes,c.id],decisions:initial.decisions.map(x=>({...x})),encaissements:initial.encaissements.map(x=>({...x}))};
 const now=c.now||new Date().toISOString(),today=jourISO(new Date(now));
 let solde=root.soldeActuel,charges=root.charges,engagements=root.engagements,besoins=root.besoins,entrees=root.entrees,validations=[...root.validations],reglements=[...root.reglements],imprevus=[...root.imprevus];
 const objet=(s:ReferenceEcheance)=>s.type==='charge'?charges.find(x=>x.id===s.id):s.type==='besoin'?besoins.find(x=>x.id===s.id):engagements.find(x=>x.id===s.id);
 const repartir=(echeances:NonNullable<Charge['echeances']>,date:string,montant:number)=>{
  let restant=Math.abs(montant);const sens=montant>=0?1:-1;
  return echeances.map(e=>{if(e.date.slice(0,10)!==date||restant<=0)return e;const initial=e.montantInitial??e.montant;const disponible=sens>0?(e.payee?0:e.montant):Math.max(0,initial-e.montant);const part=Math.min(restant,disponible);restant=arrondi(restant-part);const du=arrondi(e.montant-sens*part);return {...e,montantInitial:initial,montant:du,payee:du<=0};});
 };
 const credit=(s:ReferenceEcheance,montant:number)=>{
  if(s.type==='charge')charges=charges.map(x=>x.id!==s.id?x:x.echelonne?{...x,echeances:repartir(x.echeances||[],s.dateISO,montant)}:{...x,avances:[...(x.avances||[]),{date:s.dateISO,montant}]});
  else if(s.type==='engagement')engagements=engagements.map(x=>x.id!==s.id?x:x.echelonne?{...x,echeances:repartir(x.echeances||[],s.dateISO,montant)}:{...x,montantInitial:x.montantInitial??x.montant,montant:Math.max(0,arrondi(x.montant-montant))});
  else besoins=besoins.map(x=>x.id!==s.id?x:{...x,montantInitial:x.montantInitial??x.montant,montant:Math.max(0,arrondi(x.montant-montant)),realise:x.montant-montant<=0});
 };
 const verifierSource=(s:ReferenceEcheance)=>{exige(dateValide(s.dateISO)&&objet(s),'Échéance introuvable ou date invalide.');exige(!programmePourSource(root.programmes,s.type,s.id,s.dateISO),'Cette ligne finance une Mini-F4. Ouvrez son détail pour affecter les fonds.');if(s.type==='charge'){const charge=charges.find(x=>x.id===s.id)!;exige(charge.echelonne?charge.echeances?.some(e=>e.date.slice(0,10)===s.dateISO):chargeEstApplicableLeJour(charge,dateLocale(s.dateISO)),'Cette charge n’a pas d’échéance à cette date.');}else if(s.type==='engagement'){const e=engagements.find(x=>x.id===s.id)!;exige(e.echelonne?e.echeances?.some(x=>x.date.slice(0,10)===s.dateISO):e.datePrevueRemb?.slice(0,10)===s.dateISO,'Date de l’engagement incorrecte.');}else exige(besoins.find(x=>x.id===s.id)?.datePrevue?.slice(0,10)===s.dateISO,'Date du besoin incorrecte.');const montant=montantInitialSource(root,s),etat=etatEcheance(root,s,objet(s)!.libelle,montant,today);exige(montant>0&&etat.reste>0,'Cette échéance est déjà réglée, soldée ou annulée.');const o=objet(s)!;const residuel='echelonne' in o&&o.echelonne?(o.echeances||[]).filter(e=>e.date.slice(0,10)===s.dateISO&&!e.payee).reduce((n,e)=>n+e.montant,0):s.type==='charge'?getMontantChargePourDate(o as Charge,dateLocale(s.dateISO)):o.montant;if(residuel>etat.reste)credit(s,arrondi(residuel-etat.reste));return etat;};
 if(c.type==='payer'){
  exige(montantValide(c.montant)&&c.libelle.trim()&&dateValide(c.dateISO)&&c.dateISO<=today,'Libellé, montant et date réelle valides requis.');
  const etat=c.source?verifierSource(c.source):undefined;
  const imprevu=!!c.imprevuOrigine||!!(c.source&&objet(c.source)&&'imprevuOrigine' in objet(c.source)!&&(objet(c.source) as Charge).imprevuOrigine);
  const credite=etat?c.soldeOccurrence?etat.reste:Math.min(c.montant,etat.reste):0;
  const affectations=c.source?[{source:c.source,montant:Math.min(c.montant,etat!.reste)}]:[];
  if(c.source){credit(c.source,credite);reglements.push({id:c.id,chargeId:c.source.type==='charge'?c.source.id:c.source.type+':'+c.source.id,libelle:c.libelle,dateISO:c.source.dateISO,montant:Math.min(c.montant,etat!.reste),regleLe:now});}
  if(c.source?.type==='charge'&&c.avancerSurplus&&c.montant>etat!.reste){let surplus=arrondi(c.montant-etat!.reste);const charge=charges.find(x=>x.id===c.source!.id)!;const d=dateLocale(c.source.dateISO);for(let n=1;n<=420&&surplus>0;n++){d.setDate(d.getDate()+1);const date=jourISO(d);if(!chargeEstApplicableLeJour(charge,d))continue;const du=getMontantChargePourDate(charges.find(x=>x.id===charge.id)!,d);const partie=Math.min(surplus,du);if(partie>0){const s={type:'charge' as const,id:charge.id,dateISO:date};credit(s,partie);affectations.push({source:s,montant:partie});reglements.push({id:c.id+'-avance-'+date,chargeId:charge.id,libelle:c.libelle,dateISO:date,montant:partie,regleLe:now});surplus=arrondi(surplus-partie);}}exige(surplus===0,'L’avance ne trouve pas d’échéance dans les 420 prochains jours.');}
  validations.push({id:c.id,affectations:affectations.length?affectations:undefined,date:c.dateISO,chargeId:c.source?(c.source.type==='charge'?c.source.id:c.source.type+':'+c.source.id):'libre-'+c.id,libelle:c.libelle.trim(),montantPrevu:etat?.reste||0,montantReel:arrondi(c.montant),imprévu:imprevu,typeSource:c.source?.type,occurrenceISO:c.source?.dateISO,montantCredite:credite});
  solde=arrondi(solde-c.montant);
  if(imprevu)imprevus.push({id:c.id,date:c.dateISO,libelle:c.libelle.trim(),montant:c.montant});
  if(c.source&&c.soldeOccurrence)registre.decisions.push({id:c.id,source:c.source,type:'soldee',dateHeure:now,montantAvant:etat!.reste,montantPaye:c.montant,economieConfirmee:Math.max(0,arrondi(etat!.reste-c.montant)),motif:'Reste définitivement non dû, confirmé lors du paiement'});
 }else if(c.type==='encaisser'){
  exige(montantValide(c.montant)&&c.libelle.trim()&&dateValide(c.dateISO)&&c.dateISO<=today,'Indiquez un montant reçu et une date réelle valides.');
  const e=c.entreeId?entrees.find(e=>e.id===c.entreeId):undefined;exige(!c.entreeId||e&&!e.dejaRecue,'Entrée prévue introuvable ou déjà encaissée.');
  let attendu=0;
  if(e){exige(c.occurrenceISO&&dateValide(c.occurrenceISO),'Précisez l’échéance de l’entrée.');exige(e.periode==='Ponctuel'?e.dateSpecifique?.slice(0,10)===c.occurrenceISO:e.periode==='Mensuel'&&e.jourDuMois===dateLocale(c.occurrenceISO).getDate(),'Cette entrée n’est pas prévue à la date indiquée.');const rs=(e.receptions||[]).filter(r=>r.occurrenceISO===c.occurrenceISO);exige(!rs.some(r=>r.soldee),'Cette occurrence est déjà clôturée.');attendu=Math.max(0,e.montant-rs.reduce((n,r)=>n+r.montant,0));entrees=entrees.map(x=>x.id===e.id?{...x,receptions:[...(x.receptions||[]),{id:c.id,occurrenceISO:c.occurrenceISO!,montant:c.montant,soldee:!!c.soldeOccurrence}]}:x);}
  else entrees=[...entrees,{id:c.id,libelle:c.libelle.trim(),montant:c.montant,periode:'N/A',dateSpecifique:c.dateISO,certain:true,dejaRecue:true,imprevuOrigine:true}];
  registre.encaissements.push({id:c.id,libelle:c.libelle.trim(),montant:arrondi(c.montant),dateISO:c.dateISO,entreeId:e?.id,occurrenceISO:c.occurrenceISO,soldeOccurrence:!!c.soldeOccurrence,attendu,imprevuOrigine:!e});solde=arrondi(solde+c.montant);
 }else if(c.type==='annuler_paiement'){
  exige(c.motif.trim(),'Précisez le motif de correction.');const v=validations.find(v=>v.id===c.validationId);exige(v&&initial.commandes.includes(v.id)&&!v.annulePar&&!v.annulationDe&&!v.programmeId,'Ce paiement ne peut pas être corrigé ici.');
  const s=v.typeSource&&v.occurrenceISO?{type:v.typeSource,id:v.typeSource==='charge'?v.chargeId:v.chargeId.slice(v.typeSource.length+1),dateISO:v.occurrenceISO}:undefined;
  if(s){credit(s,-(v.montantCredite||0));for(const a of v.affectations||[])if(cleEcheance(a.source)!==cleEcheance(s))credit(a.source,-a.montant);if(s.type==='charge')charges=charges.map(x=>x.id===s.id&&!x.echelonne?{...x,avances:(x.avances||[]).filter(a=>a.montant!==0)}:x);}
  validations=validations.map(x=>x.id===v.id?{...x,annulePar:c.id}:x);validations.push({...v,id:c.id,montantReel:-v.montantReel,annulationDe:v.id,annulePar:undefined});
  registre.decisions=registre.decisions.map(d=>d.id===v.id?{...d,annulePar:c.id}:d);reglements=reglements.filter(r=>r.id!==v.id&&!r.id.startsWith(v.id+'-avance-'));imprevus=imprevus.filter(i=>i.id!==v.id);solde=arrondi(solde+v.montantReel);
 }else if(c.type==='annuler_encaissement'){
  exige(c.motif.trim(),'Précisez le motif de correction.');const e=registre.encaissements.find(e=>e.id===c.encaissementId);exige(e&&!e.annulePar&&!e.annulationDe,'Encaissement déjà corrigé ou introuvable.');
  e.annulePar=c.id;registre.encaissements.push({...e,id:c.id,montant:-e.montant,annulationDe:e.id,annulePar:undefined});entrees=entrees.map(x=>x.id===e.entreeId?{...x,receptions:(x.receptions||[]).filter(r=>r.id!==e.id)}:x.id===e.id?{...x,montant:0}:x);solde=arrondi(solde-e.montant);
 }else if(c.type==='observer'){
  exige(dateValide(c.debutISO)&&dateValide(c.finISO)&&c.finISO>=c.debutISO&&c.finISO<=today,'La période observée doit être valide et entièrement passée.');registre.observation={debutISO:c.debutISO,finISO:c.finISO};
 }else{
  const etat=verifierSource(c.source);exige(c.motif.trim(),'Précisez pourquoi cette échéance change.');
  if(c.type==='reporter_echeance')exige(dateValide(c.nouvelleDateISO)&&c.nouvelleDateISO>today,'Choisissez une nouvelle date à venir.');
  registre.decisions=registre.decisions.map(d=>cleEcheance(d.source)===cleEcheance(c.source)&&d.type==='reportee'?{...d,annulePar:c.id}:d);
  credit(c.source,etat.reste);if(c.type==='reporter_echeance')charges=[...charges,{id:'report-'+c.id,libelle:objet(c.source)!.libelle+' (report)',montant:etat.reste,type:'Fixe',periode:'Ponctuel',dateSpecifique:c.nouvelleDateISO,dateEffet:today,reportDe:c.source}];registre.decisions.push({id:c.id,source:c.source,type:c.type==='annuler_echeance'?'annulee':'reportee',dateHeure:now,montantAvant:etat.reste,montantPaye:0,economieConfirmee:c.type==='annuler_echeance'?etat.reste:0,nouvelleDateISO:c.type==='reporter_echeance'?c.nouvelleDateISO:undefined,motif:c.motif});
 }
 const libelle=c.type==='payer'||c.type==='encaisser'?c.libelle:c.type==='observer'?'Période historique confirmée':'Correction / décision financière';
 const journal=[...root.journal,{id:c.id,dateHeure:now,typeObjet:'validation' as const,libelle,ancienneValeur:{solde:root.soldeActuel},nouvelleValeur:c,differenceEstimee:arrondi(solde-root.soldeActuel)}];
 return {suiviFinancier:registre,soldeActuel:solde,charges,engagements,besoins,entrees,validations,reglements,imprevus,journal};
}
