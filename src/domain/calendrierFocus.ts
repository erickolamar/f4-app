import type {AppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from './resultats';
import {calculerEcartsPeriode,type EcartsPeriode} from './ecarts';
import {arrondi,dateLocale,jourISO} from '../programmes/finance';
import {bornesPeriode,type PeriodeVue} from './periode';
import {fiabiliteEcheances} from './suiviEcheances';

export type StatutCalendrier='bon'|'partiel'|'danger'|'neutre'|'inconnu';
export type CaseCalendrier={debutISO:string;finISO:string;label:string;intervalle?:string};
export const tauxHistorique=(prevu:number,imprevu:number):StatutCalendrier =>
 prevu===0?(imprevu>0?'danger':'neutre'):imprevu*100<=prevu*5?'bon':imprevu*100<=prevu*20?'partiel':'danger';

export function calendrierPeriodes(ancre:string,vue:PeriodeVue):CaseCalendrier[]{
 const d=dateLocale(ancre),annee=d.getFullYear(),mois=d.getMonth(),cases:CaseCalendrier[]=[];
 const court=(iso:string)=>dateLocale(iso).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
 if(vue==='mois'){
  for(let m=0;m<12;m++){
   const date=new Date(annee,m,1),b=bornesPeriode('mois',date);
   cases.push({debutISO:jourISO(b.debut),finISO:jourISO(b.fin),label:date.toLocaleDateString('fr-FR',{month:'short'})});
  }
 }else{
  const fin=new Date(annee,mois+1,0);
  for(let date=vue==='semaine'?bornesPeriode('semaine',new Date(annee,mois,1)).debut:new Date(annee,mois,1);date<=fin;date.setDate(date.getDate()+(vue==='semaine'?7:1))){
   const b=bornesPeriode(vue,date),debutISO=jourISO(b.debut),finISO=jourISO(b.fin);
   const jeudi=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()+3));
   const semaine=Math.ceil(((jeudi.getTime()-Date.UTC(jeudi.getUTCFullYear(),0,1))/86400000+1)/7);
   cases.push({debutISO,finISO,label:vue==='jour'?String(date.getDate()):'S'+semaine,...(vue==='semaine'?{intervalle:court(debutISO)+' – '+court(finISO)}:{})});
  }
 }
 return cases;
}

/** Utilise les qualifications et plafonds historiques déjà enregistrés.
 * Un plafond par occurrence (ou enveloppe budgétaire), même si plusieurs paiements. */
export function historiqueCalendrier(s:AppStore,c:CaseCalendrier,reference:string,source?:EcartsPeriode){
 const finISO=c.finISO<reference?c.finISO:reference;
 const debutISO=c.debutISO;
 const provisoire=c.debutISO<=reference&&c.finISO>=reference;
 const vide={statut:'inconnu' as StatutCalendrier,prevu:0,imprevu:0,reel:0,taux:null as number|null,provisoire,partiel:c.finISO>reference,debutISO,finISO,impayes:0};
 if(finISO<debutISO)return vide;
 const e=source||calculerEcartsPeriode(s,debutISO,finISO);
 const observations=e.observations.filter(o=>o.dateISO>=debutISO&&o.dateISO<=finISO);
 const preuves=s.suiviFinancier.observation;
 const couvert=!!preuves&&preuves.debutISO<=debutISO&&preuves.finISO>=finISO;
 const plafonds=new Map<string,number>();
 for(const o of observations){
  if(o.reference?.origine!=='prevu')continue;
  const validation=s.validations.find(v=>v.id===o.validationId),budget=validation?.affectationBudget;
  for(const a of o.reference.affectations){
   if(a.montant<=0)continue;
   const key=[o.programmeId||'',a.source.type,a.source.id,budget?budget.debutISO+'|'+budget.finISO:a.source.dateISO].join('|');
   if(!plafonds.has(key))plafonds.set(key,a.plafond);
  }
 }
 const prevu=arrondi([...plafonds.values()].reduce((n,a)=>n+a,0)),imprevu=arrondi(observations.reduce((n,o)=>n+o.horsPlan+o.depassement,0));
 const statut=observations.some(o=>o.statut==='a_qualifier')||!observations.length&&!couvert?'inconnu':tauxHistorique(prevu,imprevu);
 const impayes=statut==='inconnu'||source?0:fiabiliteEcheances(s,debutISO,finISO,reference).datesNonTenues;
 return {...vide,statut,prevu,imprevu,reel:arrondi(observations.reduce((n,o)=>n+o.montant,0)),taux:prevu>0?100*imprevu/prevu:null,impayes};
}

export function futurCalendrier(r:ResultatsFinanciers,c:CaseCalendrier){
 const debutISO=c.debutISO>r.referenceISO?c.debutISO:r.referenceISO,finISO=c.finISO<r.finISO?c.finISO:r.finISO;
 const partiel=debutISO!==c.debutISO||finISO!==c.finISO;
 const poids:Record<StatutCalendrier,number>={inconnu:0,neutre:1,bon:2,partiel:3,danger:4};
 const jours=r.diagnostic.serie.filter(j=>j.iso>=debutISO&&j.iso<=finISO).map(j=>{
  const sorties=arrondi(j.sorties+j.placements+j.epargne);
  const financement=r.diagnostic.dateRisqueMini===j.iso||r.restitutionsARevoir?.some(m=>m.dateISO===j.iso);
  const manque=Math.max(0,-j.solde,j.iso===r.referenceISO?-r.diagnostic.soldeInitial:0,financement?(r.diagnostic.manqueMini||r.restitutionsARevoir?.find(m=>m.dateISO===j.iso)?.manque||0):0);
  const statut:StatutCalendrier=manque>0||financement?'danger':r.analyse.etat==='incomplet'?'inconnu':sorties===0?'neutre':j.solde*100>sorties*20?'bon':'partiel';
  return {dateISO:j.iso,disponible:arrondi(j.solde+sorties),sorties,solde:j.solde,manque,statut,marge:sorties>0?100*j.solde/sorties:null};
 });
 const critique=jours.reduce<typeof jours[number]|undefined>((a,b)=>!a||poids[b.statut]>poids[a.statut]||b.statut===a.statut&&(b.manque>a.manque||b.manque===a.manque&&(b.marge??Infinity)<(a.marge??Infinity))?b:a,undefined);
 return {statut:critique?.statut||'inconnu' as StatutCalendrier,critique,debutISO,finISO,partiel};
}
