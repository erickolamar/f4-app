/** Lecture seule : critères de Suivi, totaux et dates choisies. Aucun montant n’est recalculé ni écrit. */
import {dateLocale,jourISO} from '../programmes/finance';
import {correspondRecherche,type BornesSuivi,type OngletSuivi} from './fenetreSuivi';

export const TYPES=['Sorties','Entrées','Imprévus'] as const;
export const GROSSES='10 plus grosses dépenses';
export const RACCOURCIS=[GROSSES,'Avec une liste','Avec commentaire'] as const;
export interface Criteres {types:string[];rac:string[];noms:string[];q:string}
export const criteresVides=():Criteres=>({types:[],rac:[],noms:[],q:''});
export const nombreCriteres=(k:Criteres)=>k.types.length+k.rac.length+k.noms.length+(k.q.trim()?1:0);

/** `montant` est signé comme à l’écran ; `valeur` est son effet réel, seul additionné. */
export interface LigneSuivi {cle:string;dateISO:string;nom:string;titre:string;categorie?:string;commentaire?:string;montant:number;valeur:number;imprevu?:boolean;liste?:boolean;
 /** Annulation et opération annulée : comptées dans le net, ni en entrée ni en sortie. */
 neutre?:boolean;
 /** Épargne, virement ou ajustement : jamais parmi les plus grosses dépenses. */
 horsDepense?:boolean;
 /** Correction d’un paiement : elle diminue les sorties au lieu de compter comme entrée. */
 correction?:boolean;
 /** Lignes de liste liées à une autre dépense, retrouvées sous leur vrai nom. */
 liees?:{libelle:string;categorie?:string;montant:number}[];
 listeTitre?:string;
 /** Renseigné sur une ligne liée retrouvée : titre de l’opération qui la contient. */
 dans?:string}

const simple=(t:string)=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g,'');

export function filtrerSuivi<T extends LigneSuivi>(lignes:T[],k:Criteres):T[]{
 const noms=k.noms.map(simple),q=k.q.trim(),top=k.rac.includes(GROSSES);
 const nom=(...t:(string|undefined)[])=>!noms.length||t.some(x=>!!x&&noms.includes(simple(x)));
 const type=(l:T)=>!k.types.length||k.types.some(t=>t==='Sorties'?l.montant<0&&!l.neutre:t==='Entrées'?l.montant>0&&!l.neutre&&!l.correction:!!l.imprevu);
 const r:T[]=[];
 for(const l of lignes){
  if(!type(l)||top&&(l.montant>=0||l.neutre||l.horsDepense)||k.rac.includes(RACCOURCIS[1])&&!l.liste||k.rac.includes(RACCOURCIS[2])&&!l.commentaire)continue;
  if(nom(l.nom,l.titre,l.categorie)&&correspondRecherche(q,[l.titre,l.nom,l.categorie,l.commentaire],Math.abs(l.montant)))r.push(l);
  else if((noms.length||q)&&!top)for(const [i,x] of (l.liees||[]).entries())if(nom(x.libelle,x.categorie)&&correspondRecherche(q,[x.libelle,x.categorie],x.montant))r.push({...l,cle:l.cle+'|'+i,titre:x.libelle,nom:x.libelle,categorie:x.categorie,commentaire:undefined,montant:-x.montant,valeur:-x.montant,liees:undefined,dans:l.listeTitre||l.titre});
 }
 return top?r.sort((a,b)=>a.montant-b.montant).slice(0,10):r;
}

export function totalSuivi(lignes:LigneSuivi[],k:Criteres,onglet:OngletSuivi){
 let en=0,so=0,net=0;
 for(const l of lignes){net+=l.valeur;if(l.neutre)continue;if(l.valeur<0)so-=l.valeur;else if(l.correction)so-=l.valeur;else en+=l.valeur;}
 const p=onglet==='prevision',top=k.rac.includes(GROSSES),actif=nombreCriteres(k)>0;
 const seulSorties=top||!!k.types.length&&!k.types.includes('Entrées')&&en===0||actif&&so>0&&en===0;
 const seulEntrees=!seulSorties&&(k.types.length===1&&k.types[0]==='Entrées'||actif&&en>0&&so===0);
 return{en,so,net,
  nom:top?(lignes.length<10?'Les plus grosses':'Les 10 plus grosses'):seulSorties?p?'À payer':'Dépensé':seulEntrees?p?'À recevoir':'Reçu':p?'Prévu, net':'Entrées − sorties',
  montant:seulSorties?so:seulEntrees?en:net,signe:!seulSorties&&!seulEntrees,positif:seulEntrees||!seulSorties&&net>0};
}

const plus=(iso:string,n:number)=>{const d=dateLocale(iso);d.setDate(d.getDate()+n);return jourISO(d);};
/** Les dates voisines ne font qu’une période. */
export function unirDates(l:BornesSuivi[]):BornesSuivi[]{
 const r:BornesSuivi[]=[];
 for(const x of [...l].sort((a,b)=>a.debutISO.localeCompare(b.debutISO))){const z=r[r.length-1];if(z&&x.debutISO<=plus(z.finISO,1)){if(x.finISO>z.finISO)z.finISO=x.finISO;}else r.push({...x});}
 return r;
}
export const dansDates=(iso:string,l:BornesSuivi[])=>l.some(b=>!!iso&&iso>=b.debutISO&&iso<=b.finISO);
export const moisDe=(iso:string):BornesSuivi=>{const d=dateLocale(iso.slice(0,8)+'01'),f=new Date(d.getFullYear(),d.getMonth()+1,0,12);return{debutISO:jourISO(d),finISO:jourISO(f)};};
export const memesDates=(a:BornesSuivi[]|undefined,b:BornesSuivi)=>!!a&&a.length===1&&a[0].debutISO===b.debutISO&&a[0].finISO===b.finISO;
export function nomDates(l:BornesSuivi[]){
 const u=unirDates(l),f=(iso:string,o:Intl.DateTimeFormatOptions)=>dateLocale(iso).toLocaleDateString('fr-FR',o),court={day:'numeric',month:'short'} as const;
 if(u.length>1)return l.length+' '+(l.every(x=>x.debutISO===x.finISO)?'dates':'périodes');
 const {debutISO:a,finISO:b}=u[0];
 if(a===b)return f(a,{weekday:'short',...court});
 if(memesDates(u,moisDe(a))){const t=f(a,{month:'long',year:'numeric'});return t[0].toUpperCase()+t.slice(1);}
 return f(a,court)+' → '+f(b,court);
}
