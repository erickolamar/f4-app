import type {AppStore} from '../store/useAppStore';
import type {CommandeFinanciere} from './resultatsTypes';
import {appliquerCommandeFinanciere} from './operations';
import {calculerResultats,impactSignificatif} from './resultats';
import {jourISO} from '../programmes/finance';

type Prevision=Extract<CommandeFinanciere,{type:'planifier'}>;
export interface PisteAide{id:'reporter'|'repartir';label:string;detail:string;commande:Prevision}
const decaler=(iso:string,jours:number,mois=0)=>{const [a,m,j]=iso.split('-').map(Number),d=new Date(a,m-1+mois,1);const dernier=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(j,dernier));d.setDate(d.getDate()+jours);return jourISO(d);};

/**
 * Avant d’enregistrer une prévision qui met le plan en difficulté : reporter ou répartir,
 * proposés seulement lorsque la simulation montre qu’ils aident.
 */
export function pistesPrevision(store:AppStore,c:Prevision,fin:string):PisteAide[]{
 if(c.nature!=='sortie')return [];
 const simuler=(x:Prevision,finX:string)=>{const avant=calculerResultats(store,finX),apres=calculerResultats({...store,...appliquerCommandeFinanciere(store,x)},finX);return {sur:!impactSignificatif(avant,apres),manque:apres.analyse.manque-avant.analyse.manque};};
 const pistes:PisteAide[]=[];
 try{
  const reference=simuler(c,fin);
  for(let jours=7;jours<=182;jours+=7){
   const date=decaler(c.dateISO,jours),ecart=jours;
   const x:Prevision={...c,dateISO:date,echeances:c.echeances?.map(e=>({...e,date:decaler(e.date,ecart)}))};
   const finX=date>fin?decaler(date,31):fin;
   if(simuler(x,finX).sur){pistes.push({id:'reporter',label:'Reporter',detail:'Au '+date.split('-').reverse().join('/'),commande:x});break;}
  }
  if((c.echeances?.length||0)<2){
   const part=Math.floor(c.montant/3),montants=[part,part,c.montant-2*part],echeances=montants.map((montant,i)=>({montant,date:decaler(c.dateISO,0,i)}));
   const x:Prevision={...c,rangement:'engagement',echeances};
   const r=simuler(x,fin);
   if(part>0&&(r.sur||r.manque<reference.manque))pistes.push({id:'repartir',label:'Répartir',detail:'3 fois, sur 3 mois',commande:x});
  }
 }catch{/* Une piste impossible à simuler n’est simplement pas proposée. */}
 return pistes;
}
