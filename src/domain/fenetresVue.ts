/** Ce que les fenêtres Épargne et Tontine montrent : uniquement des données enregistrées. */
import {libelleCadence} from './charges';
import type {AppStore,Investissement} from '../store/useAppStore';
import {arrondi,jourISO} from '../programmes/finance';
import {protegeSur} from './coffre';
import {monArgent} from './monArgent';
import {etatTontine,ID_EPARGNE_SEULE,type InfoFenetre,type MouvementFenetre} from './fenetresArgent';

export interface VueEpargne {type:'epargne';id:string;nom:string;solde:number;libre:number;dispo:1|2|3;teinte:0|1|2;infos:InfoFenetre[];disponibleLe?:string;ouverte?:string;
 /** Solde à la fin de chaque mois connu, le dernier étant aujourd’hui. */mois:{cle:string;solde:number;delta:number}[];sommet:number;mouvements:MouvementFenetre[];supprimable:boolean}
export interface VueTontine {type:'tontine';id:string;nom:string;dispo:1|2|3;teinte:0|1|2;infos:InfoFenetre[];montant:number;frequence:string;noms:string[];tour?:string;debut?:string;fin?:string;
 etat:ReturnType<typeof etatTontine>;objectif?:{n:string;m:number};liste:{id:string;n:string;m:number;payeLe?:string}[];mouvements:MouvementFenetre[];arretee:boolean;entree:boolean;recuLe?:string}
export interface VueGroupe {type:'groupe';epargnes:{id:string;nom:string;detail:string;montant:number;utilisable:boolean}[];cotisations:{id:string;nom:string;detail:string;montant:number}[]}
export type Vue=VueEpargne|VueTontine|VueGroupe;
export type Cible={type:'groupe'}|{type:'epargne'|'tontine';id:string};

export const MOIS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
export const jourCourt=(iso:string)=>{const d=Number(iso.slice(8,10));return (d===1?'1er':d)+' '+MOIS[Number(iso.slice(5,7))-1];};
export const jourLong=(iso:string)=>jourCourt(iso)+' '+iso.slice(0,4);
/** « 30 juin 2027 », « 30/06/2027 », « 30 juin » (la prochaine fois). */
export function lireDateDite(texte:string,aujourdhui=jourISO()):string|undefined{
 const t=texte.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),noms=['janv','fev','mars','avr','mai','juin','juil','aou','sept','oct','nov','dec'];
 let j:number,m:number,a:number|undefined;
 const n=t.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/),l=t.match(/^(\d{1,2})(?:er)?\s+([a-z]+)\.?(?:\s+(\d{4}))?$/);
 if(n){j=+n[1];m=+n[2];a=n[3]?(n[3].length===2?2000+ +n[3]:+n[3]):undefined;}
 else if(l){j=+l[1];m=l[2].startsWith('juil')?7:l[2]==='juin'?6:noms.findIndex(x=>l[2].startsWith(x))+1;a=l[3]?+l[3]:undefined;}
 else return undefined;
 const iso=(an:number)=>an+'-'+String(m).padStart(2,'0')+'-'+String(j).padStart(2,'0');
 const an=a??+aujourdhui.slice(0,4),r=a?iso(an):iso(an)<aujourdhui?iso(an+1):iso(an),d=new Date(r+'T12:00:00');
 return m>=1&&m<=12&&!Number.isNaN(d.getTime())&&d.getDate()===j?r:undefined;
}

export function vueEpargne(root:AppStore,id:string,aujourdhui=jourISO()):VueEpargne|undefined{
 const b=root.comptabilite,a=b?.comptes.find(a=>a.id===id);
 if(b?!a:id!==ID_EPARGNE_SEULE)return undefined;
 const solde=a?a.solde:root.epargne.solde,f=(a?a.fenetre:root.epargne.fenetre)||{};
 const ecritures=(b?b.ecritures.filter(e=>e.compteId===id):root.epargne.transferts.map(t=>({montant:t.sens==='vers_epargne'?t.montant:-t.montant,dateISO:(t.dateISO||t.date).slice(0,10),dateHeure:t.date,libelle:t.sens==='vers_epargne'?'Vers l’épargne':'Vers le courant'})))
  .slice().sort((x,y)=>x.dateISO.localeCompare(y.dateISO)||x.dateHeure.localeCompare(y.dateHeure));
 const debut=ecritures[0]?.dateISO.slice(0,7)||aujourdhui.slice(0,7),mois:VueEpargne['mois']=[];
 for(let cle=aujourdhui.slice(0,7);cle>=debut&&mois.length<6;){
  const apres=ecritures.filter(e=>e.dateISO.slice(0,7)>cle).reduce((n,e)=>n+e.montant,0),dans=ecritures.filter(e=>e.dateISO.slice(0,7)===cle).reduce((n,e)=>n+e.montant,0);
  mois.unshift({cle,solde:arrondi(solde-apres),delta:arrondi(dans)});
  const [an,m]=cle.split('-').map(Number);cle=m===1?(an-1)+'-12':an+'-'+String(m-1).padStart(2,'0');
 }
 return {type:'epargne',id,nom:a?a.nom:'Épargne',solde,libre:arrondi(solde-(b&&a?protegeSur(b,a.id):0)),dispo:f.dispo||1,teinte:f.teinte||0,infos:f.infos||[],disponibleLe:f.disponibleLe,ouverte:ecritures[0]?.dateISO.slice(0,10),
  mois,sommet:Math.max(solde,...mois.map(m=>m.solde)),mouvements:ecritures.slice(-3).reverse().map(e=>({dateISO:e.dateISO,libelle:e.libelle,montant:e.montant})),supprimable:!!b&&!!a&&a.id!==b.gestionDefaut};
}

const FREQUENCES:Record<string,string>={Hebdomadaire:'par semaine',Mensuel:'par mois',Trimestriel:'par trimestre',Annuel:'par an'};
export function vueTontine(root:AppStore,id:string,aujourdhui=jourISO()):VueTontine|undefined{
 const i:Investissement|undefined=root.investissements.find(i=>i.id===id);if(!i)return undefined;
 const t=i.tontine||{},etat=etatTontine(i,aujourdhui);
 const mouvements=[...(t.versements||[]).map(v=>({dateISO:v.dateISO,libelle:'Versement du '+jourCourt(v.echeanceISO),montant:-v.montant})),
  ...(t.recus||[]).map(r=>({dateISO:r.dateISO,libelle:'Mon tour reçu',montant:r.montant})),
  ...(t.sorties||[]).map(s=>({dateISO:s.dateISO,libelle:s.type==='courant'?'Vers le courant':'Payé sur la liste',montant:-s.montant}))];
 return {type:'tontine',id,nom:i.libelle,dispo:t.dispo||1,teinte:t.teinte||0,infos:t.infos||[],montant:i.montantPeriodique,frequence:(i.planning?.cadence?libelleCadence(i.planning):FREQUENCES[i.frequence])||'',noms:t.noms||[],tour:i.retourDate?.slice(0,10),debut:i.dateDebut?.slice(0,10),fin:i.dateFin?.slice(0,10),
  etat,objectif:t.objectif,liste:t.liste||[],mouvements:mouvements.map((m,n)=>({m,n})).sort((a,b)=>b.m.dateISO.localeCompare(a.m.dateISO)||b.n-a.n).slice(0,3).map(x=>x.m),arretee:!!t.arretee,entree:t.entree!==false,recuLe:t.recus?.length?t.recus[t.recus.length-1].dateISO:undefined};
}

export function vueGroupe(root:AppStore,aujourdhui=jourISO()):VueGroupe{
 const a=monArgent(root);
 return {type:'groupe',
  epargnes:a.reserves.map(r=>{const v=vueEpargne(root,r.id!,aujourdhui)!,plusTard=!!v.disponibleLe&&v.disponibleLe>aujourdhui;return {id:r.id!,nom:r.nom,montant:r.montant,utilisable:!plusTard,detail:plusTard?'disponible le '+jourCourt(v.disponibleLe!):'disponible maintenant'};}),
  cotisations:a.cotisations.map(i=>{const e=etatTontine(i,aujourdhui),tour=i.retourDate?.slice(0,10);return {id:i.id,nom:i.libelle,montant:arrondi(e.bloque+e.garde),
   detail:[i.retourRecu?'tour reçu':tour?'mon tour le '+jourCourt(tour):'',e.places&&e.maPlace>=0?(e.maPlace+1)+' sur '+e.places:''].filter(Boolean).join(' · ')};})};
}
/** Un seul élément : sa fenêtre directement ; plusieurs : la fenêtre qui les réunit. */
export function cibleDepuisMonArgent(root:AppStore):Cible{
 const g=vueGroupe(root);
 if(g.epargnes.length+g.cotisations.length!==1)return {type:'groupe'};
 return g.epargnes.length?{type:'epargne',id:g.epargnes[0].id}:{type:'tontine',id:g.cotisations[0].id};
}
export const vuePour=(root:AppStore,c:Cible):Vue|undefined=>c.type==='groupe'?vueGroupe(root):c.type==='epargne'?vueEpargne(root,c.id):vueTontine(root,c.id);
