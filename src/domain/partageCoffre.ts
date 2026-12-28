/** Partage d'un coffre : le lien porte une photo du coffre. Rien n'est envoyé à un serveur
 *  (ce qui suit « # » ne quitte pas l'appareil), et celui qui reçoit ne peut rien modifier. */
import {LIEUX,OUVERTURES,type ModeleCoffre,type ObjectifCoffre,type OuvertureCoffre} from './coffre';
export interface CoffrePartage{
 nom:string;modele:ModeleCoffre;ouverture:OuvertureCoffre;code?:number[];lieux?:string[];objectif?:ObjectifCoffre;paye:number;preservation:number;niveau:string;
 emplacements:{compteId:string;nom:string;valeur:number}[];liste:{id:string;libelle:string;montant:number;paye:boolean;reste?:number;paiements?:{montant:number;dateISO:string}[]}[];
}
const PREFIXE='#coffre=';
const coder=(t:string)=>btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decoder=(t:string)=>new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
export function lienCoffre(c:CoffrePartage,origine:string){
 // Les identifiants de comptes restent chez le propriétaire.
 return origine+'/'+PREFIXE+coder(JSON.stringify({v:1,...c,emplacements:c.emplacements.map((e,i)=>({...e,compteId:'m'+i})),liste:c.liste.map((l,i)=>({...l,id:'l'+i}))}));
}
/** Un lien peut avoir été fabriqué : chaque champ est vérifié avant d'être montré. */
export function lireLienCoffre(hash:string):CoffrePartage|null{
 if(!hash.startsWith(PREFIXE)||hash.length>20000)return null;
 try{
  const d=JSON.parse(decoder(hash.slice(PREFIXE.length)));if(d.v!==1)return null;
  const texte=(x:unknown)=>String(x??'').slice(0,90),nombre=(x:unknown)=>{const n=Number(x);return Number.isFinite(n)&&n>=0&&n<=1e12?n:0;};
  const liste=(x:unknown)=>(Array.isArray(x)?x.slice(0,60):[]) as any[];
  if(!['royal','titan'].includes(d.modele)||!(d.ouverture in OUVERTURES))return null;
  const code=liste(d.code).map(Number),lieux=liste(d.lieux).map(String);
  if(d.ouverture==='combinaison'&&!(code.length===3&&code.every(n=>Number.isInteger(n)&&n>=0&&n<=9)))return null;
  if(d.ouverture==='secrets'&&!(lieux.length===3&&lieux.every(l=>Object.prototype.hasOwnProperty.call(LIEUX,l))))return null;
  return{nom:texte(d.nom),modele:d.modele,ouverture:d.ouverture,code:d.ouverture==='combinaison'?code:undefined,lieux:d.ouverture==='secrets'?lieux:undefined,
   objectif:d.objectif&&nombre(d.objectif.montant)?{montant:nombre(d.objectif.montant),libelle:texte(d.objectif.libelle)}:undefined,paye:nombre(d.paye),preservation:Math.round(nombre(d.preservation)),niveau:texte(d.niveau),
   emplacements:liste(d.emplacements).map((e,i)=>({compteId:'m'+i,nom:texte(e?.nom),valeur:nombre(e?.valeur)})),liste:liste(d.liste).map((l,i)=>({id:'l'+i,libelle:texte(l?.libelle),montant:nombre(l?.montant),paye:!!l?.paye,...(l?.reste!==undefined?{reste:nombre(l.reste)}:{}),...(Array.isArray(l?.paiements)?{paiements:liste(l.paiements).map(p=>({montant:nombre(p?.montant),dateISO:/^\d{4}-\d\d-\d\d/.test(String(p?.dateISO))?String(p.dateISO).slice(0,10):''})).filter(p=>p.dateISO)}:{})}))};
 }catch{return null;}
}
export const hashCoffre=()=>typeof window!=='undefined'&&window.location?.hash.startsWith(PREFIXE)?window.location.hash:'';
