import type {AppStore} from '../store/useAppStore';
import {arrondi,dateValide,jourISO,dateLocale} from '../programmes/finance';
import {calculerEcartsPeriode} from './ecarts';
export interface ConstatPlacement {version:1;id:string;investissementId:string;libelle:string;dateISO:string;dateHeure:string;montant:number;inclusEpargne:boolean;note:string}
export type CommandeConstatPlacement=Omit<ConstatPlacement,'version'|'libelle'|'dateHeure'> & {now?:string};
const somme=(ns:number[])=>arrondi(ns.reduce((n,x)=>n+x,0));
export function appliquerConstatPlacement(s:AppStore,c:CommandeConstatPlacement):Partial<AppStore>{
 if(s.contexteMini||s.contexteRevision)throw Error('La valeur des placements se renseigne dans le F4 personnel.');
 if(s.constatsPlacements?.some(v=>v.id===c.id))return {};
 const now=c.now||new Date().toISOString(),i=s.investissements.find(i=>i.id===c.investissementId);
 if(!i||!c.id?.trim()||s.journal.some(j=>j.id===c.id)||!dateValide(c.dateISO)||c.dateISO>jourISO(new Date(now))||!Number.isFinite(c.montant)||c.montant<0||c.montant>1e12||arrondi(c.montant)!==c.montant||typeof c.inclusEpargne!=='boolean'||!Number.isFinite(new Date(now).getTime())||(c.note||'').length>2000)throw Error('Précisez un placement, une date réelle et sa valeur actuelle.');
 const v:ConstatPlacement={version:1,id:c.id,investissementId:i.id,libelle:i.libelle,dateISO:c.dateISO,dateHeure:now,montant:c.montant,inclusEpargne:c.inclusEpargne,note:c.note||''};
 return{constatsPlacements:[...(s.constatsPlacements||[]),v],journal:[...s.journal,{id:c.id,dateHeure:now,typeObjet:'investissement',libelle:'Valeur constatée · '+i.libelle,nouvelleValeur:{type:'constater_placement',constat:v},differenceEstimee:0,commentaire:'Valeur déclarée du placement, sans mouvement de trésorerie ni rendement supposé. '+(c.inclusEpargne?'Déjà comprise dans l’épargne : elle n’est pas additionnée une seconde fois.':'Valeur hors comptes d’épargne. Les versions antérieures restent conservées.')}]};
}
export function epargneAuJour(s:AppStore,dateISO:string){
 if(s.comptabilite){const ids=new Set(s.comptabilite.comptes.filter(c=>c.nature==='epargne').map(c=>c.id));return arrondi(s.epargne.solde-somme(s.comptabilite.ecritures.filter(e=>ids.has(e.compteId)&&e.dateISO>dateISO).map(e=>e.montant)));}
 const transferts=s.epargne.transferts.filter(t=>(t.dateISO||t.date.slice(0,10))>dateISO),retours=s.journal.filter(j=>j.id.startsWith('retour-')&&j.typeObjet==='investissement'&&j.nouvelleValeur?.versEpargne&&(j.nouvelleValeur.dateISO||j.dateHeure.slice(0,10))>dateISO);
 return arrondi(s.epargne.solde-somme(transferts.map(t=>(t.sens==='vers_epargne'?1:-1)*t.montant))-somme(retours.map(j=>j.nouvelleValeur.montantRecu||0)));
}
/** L'épargne et les placements qui y sont déjà compris ne se comptent jamais deux fois. */
export function capitalAuJour(s:AppStore,dateISO:string){
 const ids=new Set([...s.investissements.filter(i=>i.dateDebut.slice(0,10)<=dateISO).map(i=>i.id),...(s.constatsPlacements||[]).filter(v=>v.dateISO<=dateISO).map(v=>v.investissementId)]),aActualiser:string[]=[],valeurs:ConstatPlacement[]=[];
 for(const id of ids){const v=(s.constatsPlacements||[]).filter(v=>v.investissementId===id&&v.dateISO<=dateISO).slice().sort((a,b)=>a.dateISO.localeCompare(b.dateISO)||a.dateHeure.localeCompare(b.dateHeure)).slice(-1)[0];const libelle=s.investissements.find(i=>i.id===id)?.libelle||v?.libelle||'Placement';if(!v){aActualiser.push(libelle);continue;}
  const change=s.epargne.transferts.some(t=>t.affectation?.nature==='investissement'&&t.affectation.regleId===id&&(t.dateISO||t.date.slice(0,10))>=v.dateISO&&(t.dateISO||t.date.slice(0,10))<=dateISO&&t.date>v.dateHeure)||s.journal.some(j=>j.typeObjet==='investissement'&&j.id.startsWith('retour-')&&j.nouvelleValeur?.id===id&&(j.nouvelleValeur.dateISO||j.dateHeure.slice(0,10))>=v.dateISO&&(j.nouvelleValeur.dateISO||j.dateHeure.slice(0,10))<=dateISO&&j.dateHeure>v.dateHeure);
  if(change)aActualiser.push(libelle);else valeurs.push(v);
 }
 const epargne=epargneAuJour(s,dateISO);if(epargne<0)aActualiser.push('Les traces ne permettent pas de reconstituer un stock d’épargne cohérent à cette date.');const inclus=somme(valeurs.filter(v=>v.inclusEpargne).map(v=>v.montant));if(inclus>epargne+.005)aActualiser.push('La part de placements déclarée comprise dans l’épargne dépasse son solde.');
 const placementsExternes=aActualiser.length?null:somme(valeurs.filter(v=>!v.inclusEpargne).map(v=>v.montant));
 return{dateISO,epargne,placementsExternes,total:placementsExternes===null?null:arrondi(epargne+placementsExternes),aActualiser,valeurs};
}
export function evolutionCapital(s:AppStore,debutISO:string,finISO:string){const points:{iso:string;valeur:number}[]=[],epargne:{iso:string;valeur:number}[]=[],consommation:{iso:string;valeur:number}[]=[];let cumul=0;for(let d=dateLocale(debutISO);d<=dateLocale(finISO);d.setDate(d.getDate()+1)){const iso=jourISO(d),c=capitalAuJour(s,iso);if(c.epargne>=0)epargne.push({iso,valeur:c.epargne});if(c.total!==null)points.push({iso,valeur:c.total});cumul=arrondi(cumul+calculerEcartsPeriode(s,iso,iso).depensesReelles);consommation.push({iso,valeur:cumul});}return{fin:capitalAuJour(s,finISO),points,epargne,consommation};}
export function verifierConstatsPlacements(s:AppStore){const vs=s.constatsPlacements;if(vs===undefined)return;if(!Array.isArray(vs)||new Set(vs.map(v=>v.id)).size!==vs.length)throw Error('Registre des valeurs de placement invalide.');for(const v of vs){const preuve=s.journal.find(j=>j.id===v.id)?.nouvelleValeur;if(v.version!==1||!dateValide(v.dateISO)||!Number.isFinite(new Date(v.dateHeure).getTime())||!Number.isFinite(v.montant)||v.montant<0||typeof v.inclusEpargne!=='boolean'||typeof v.note!=='string'||preuve?.type!=='constater_placement'||JSON.stringify(preuve.constat)!==JSON.stringify(v))throw Error('Valeur de placement sans constat correspondant.');}}
