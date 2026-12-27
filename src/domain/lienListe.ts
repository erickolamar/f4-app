/** Faire valider sans serveur : la liste puis la réponse voyagent dans un lien. Aucun calcul d'argent ici. */
import type {LigneReponse,LigneValidation,SuiviValidation} from './validationListe';

export interface Demande {k:string;titre:string;de:string;lignes:LigneValidation[]}
export interface Reponse {k:string;par:string;mot?:string;lignes:LigneReponse[]}

const versTexte=(x:unknown)=>{const o=new TextEncoder().encode(JSON.stringify(x));let b='';for(const c of o)b+=String.fromCharCode(c);return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const depuisTexte=(t:string):any=>{const b=atob(t.replace(/-/g,'+').replace(/_/g,'/'));return JSON.parse(new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0))));};
const texte=(x:unknown,max:number)=>typeof x==='string'?x.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,max):'';
const nombre=(x:unknown)=>{const n=Number(x);if(!Number.isFinite(n)||n<0||n>1e12)throw Error('Montant illisible.');return n;};
const ligne=(a:any[]):LigneValidation=>{const l={id:texte(a[0],120),label:texte(a[1],80),q:nombre(a[2]),pu:nombre(a[3]),n:Math.round(nombre(a[4]))};if(!l.id||!l.label||!(l.n>0))throw Error('Ligne illisible.');const g=texte(a[a.length-1],80);return g&&typeof a[a.length-1]==='string'?{...l,g}:l;};
const lignes=(x:unknown)=>{if(!Array.isArray(x)||!x.length||x.length>100)throw Error('Liste illisible.');return x as any[][];};
const rang=(l:LigneValidation)=>[l.id,l.label,l.q,l.pu,l.n];

export const codeDemande=(d:Demande)=>versTexte({k:d.k,t:d.titre.slice(0,80),f:d.de.slice(0,40),l:d.lignes.map(l=>[...rang(l),l.g||0])});
export function lireDemande(code:string):Demande|undefined{try{const x=depuisTexte(code);return{k:texte(x.k,80)||'?',titre:texte(x.t,80)||'Ma liste',de:texte(x.f,40)||'Un proche',lignes:lignes(x.l).map(ligne)};}catch{return;}}
export const codeReponse=(r:Reponse)=>versTexte({k:r.k,p:r.par.slice(0,40),m:r.mot?.slice(0,200),l:r.lignes.map(l=>[...rang(l),l.ok?1:0,l.g||0])});
export function lireReponse(message:string):Reponse|undefined{try{const code=/#reponse=([A-Za-z0-9_-]+)/.exec(message)?.[1];if(!code)return;const x=depuisTexte(code);
 return{k:texte(x.k,80),par:texte(x.p,40),mot:texte(x.m,200)||undefined,lignes:lignes(x.l).map(a=>({...ligne(a),ok:a[5]===1}))};}catch{return;}}

/** La première réponse compte. Toutes les lignes envoyées doivent revenir, avec au moins une validée. */
export function recevoirReponse(suivis:Record<string,SuiviValidation>|undefined,message:string,cle?:string):{cle:string;suivi:SuiviValidation}{
 const r=lireReponse(message);if(!r)throw Error('Ce message ne contient pas de réponse lisible. Copiez-le en entier.');
 const trouve=Object.entries(suivis||{}).find(([,v])=>v.token===r.k);
 if(!trouve||cle&&trouve[0]!==cle)throw Error('Cette réponse ne correspond pas à cette liste.');
 const [c,v]=trouve;if(v.etat!=='attente')throw Error('Cette liste a déjà reçu sa réponse.');
 if(!v.envoyees.every(o=>r.lignes.some(l=>l.id===o.id))||!r.lignes.some(l=>l.ok))throw Error('La réponse est incomplète.');
 return{cle:c,suivi:{...v,etat:'recue',reponse:r.lignes,mot:r.mot,par:r.par||undefined}};
}
/** Journal gardé dans F4 : ce qui a changé depuis la dernière fois, ligne par ligne. */
export function journaliser(v:SuiviValidation,paye:{id:string;n:number}[],date:string):SuiviValidation|undefined{
 const partage=JSON.stringify(paye);if(partage===v.partage||!v.partage&&!paye.some(x=>x.n))return;
 let avant:Record<string,number>={};try{avant=Object.fromEntries((JSON.parse(v.partage||'[]') as {id:string;n:number}[]).map(x=>[x.id,x.n]));}catch{}
 const ajouts=paye.flatMap(x=>{const d=x.n-(avant[x.id]||0),l=v.reponse?.find(l=>l.id===x.id);return d&&l?[{date,label:l.label,n:d}]:[];});
 return{...v,partage,journal:[...(v.journal||[]),...ajouts].slice(-200)};
}
