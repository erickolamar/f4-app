import type {AppStore} from '../store/useAppStore';
import type {CibleAjustement} from './exploration';
import {enumererEcheances,configurationChargePourDate} from './echeances';
import {calculerEcartsPeriode,qualificationPaiement} from './ecarts';
import {arrondi, dateValide, jourISO, validationsConsommation} from '../programmes/finance';

export function posteDepense(store:AppStore,cible:CibleAjustement){
 return (cible.type==='charge'?store.charges:cible.type==='besoin'?store.besoins:cible.type==='engagement'?store.engagements:[]).find(p=>p.id===cible.id);
}

/** Lecture par occurrence. Le débit à la date du paiement reste une mesure distincte. */
export function ficheDepense(store:AppStore,cible:CibleAjustement,du:string,au:string,reference=jourISO()){
 if(!dateValide(du)||!dateValide(au)||du>au||(Date.parse(au)-Date.parse(du))/86400000>730)throw Error('Choisissez une période valide de 731 jours au maximum.');
 const poste=posteDepense(store,cible);
 const echeances=(store.echeancesMini||enumererEcheances(store,du,au,reference)).filter(e=>e.source.type===cible.type&&e.source.id===cible.id&&e.source.dateISO>=du&&e.source.dateISO<=au);
 const concerne=(s:{type:string;id:string;dateISO:string})=>s.type===cible.type&&s.id===cible.id;
 const actifs=validationsConsommation(store.validations,store.programmes).filter(v=>!v.annulePar&&!v.annulationDe);
 const paiements=actifs.filter(v=>{
  const q=qualificationPaiement(v);
  return q?.affectations.some(a=>concerne(a.source)&&(a.source.dateISO>=du&&a.source.dateISO<=au||v.date>=du&&v.date<=au))||!q&&(v.chargeId===cible.id||v.chargeId===cible.type+':'+cible.id)&&v.date>=du&&v.date<=au;
 });
 const decaisse=arrondi(paiements.filter(v=>v.date>=du&&v.date<=au).reduce((n,v)=>{
  const q=qualificationPaiement(v);return n+(q?q.affectations.filter(a=>concerne(a.source)).reduce((n,a)=>n+a.montant,0):v.montantReel);
 },0));
 const regles=new Map<string,number>();
 for(const v of actifs)for(const a of qualificationPaiement(v)?.affectations||[])if(concerne(a.source)){const k=a.source.dateISO;regles.set(k,arrondi((regles.get(k)||0)+a.montant));}
 const realiseOccurrence=(e:typeof echeances[number])=>regles.get(e.source.dateISO)??e.paye;
 const somme=(cle:'prevu'|'paye'|'reste'|'economie')=>arrondi(echeances.reduce((n,e)=>n+e[cle],0));
 const prevu=somme('prevu'),realise=arrondi(echeances.reduce((n,e)=>n+realiseOccurrence(e),0)),reste=somme('reste'),economies=somme('economie');
 const finObservation=au<reference?au:reference;
 const ecarts=du<=finObservation?calculerEcartsPeriode(store,du,finObservation):undefined;
 const observations=(ecarts?.observations||[]).filter(o=>{
  if(o.programmeId&&!store.contexteMini)return false;
  if(o.source)return concerne(o.source);
  const v=actifs.find(v=>v.id===o.validationId);
  if(v&&(v.chargeId===cible.id||v.chargeId===cible.type+':'+cible.id))return true;
  if(!o.horsPlan||!poste)return false;
  const candidats=[...store.charges,...store.engagements,...store.besoins].filter(p=>p.libelle.toLowerCase()===o.libelle.toLowerCase()||('categorie' in p&&p.categorie&&p.categorie===o.categorie));
  return candidats.length===1&&candidats[0].id===cible.id;
 });
 const economiesDetail=(ecarts?.economies||[]).filter(e=>concerne(e.source)&&(!e.programmeId||!!store.contexteMini));
 const plafonds=new Map<string,number>();
 for(const o of observations)for(const a of o.reference?.affectations||[])if(concerne(a.source)&&a.montant>0)plafonds.set(a.source.dateISO,a.plafond);
 for(const e of economiesDetail){const echeance=echeances.find(x=>x.source.dateISO===e.source.dateISO);if(echeance&&!plafonds.has(e.source.dateISO))plafonds.set(e.source.dateISO,echeance.prevu);}
 const prevuDate=arrondi([...plafonds.values()].reduce((n,m)=>n+m,0));
 const depassements=arrondi(observations.reduce((n,o)=>n+o.depassement,0));
 const horsPlan=arrondi(observations.reduce((n,o)=>n+o.horsPlan,0));
 const economieConfirmee=arrondi(economiesDetail.reduce((n,e)=>n+e.montant,0));
 const imprevus=arrondi(depassements+horsPlan),net=arrondi(economieConfirmee-imprevus);
 const taux=(n:number)=>prevuDate>0?100*n/prevuDate:null;
 const bilan={prevuDate,depassements,horsPlan,imprevus,economieConfirmee,net,tauxNet:taux(net),tauxImprevus:taux(imprevus),tauxEconomies:taux(economieConfirmee),observations,economiesDetail,depenseDate:arrondi(observations.reduce((n,o)=>n+o.montant,0))};
 const comparables=echeances.filter(e=>(cible.type!=='charge'||configurationChargePourDate(store,cible.id,e.source.dateISO)?.periode===(poste as any)?.periode)&&e.source.dateISO<reference&&e.reste===0&&e.paye>0&&!['annulee','reportee'].includes(e.statut)&&paiements.some(v=>qualificationPaiement(v)?.affectations.some(a=>concerne(a.source)&&a.source.dateISO===e.source.dateISO)));
 const incomplets=echeances.filter(e=>e.source.dateISO<reference&&e.reste>0).length;
 return {poste,du,au,bilan,prevu,realise,decaisse,reste,economies,ecart:arrondi(realise-prevu),depassement:arrondi(echeances.reduce((n,e)=>n+Math.max(0,realiseOccurrence(e)-e.prevu),0)),echeances,paiements,
  historique:paiements.length>0,complet:paiements.every(v=>qualificationPaiement(v)?.origine==='prevu'),comparables:comparables.length,incomplets,
  moyenne:comparables.length?arrondi(comparables.reduce((n,e)=>n+realiseOccurrence(e),0)/comparables.length):null,
  maximum:comparables.length?Math.max(...comparables.map(e=>realiseOccurrence(e))):null,
 };
}
