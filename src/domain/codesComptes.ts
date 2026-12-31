import type {AppStore} from '../store/useAppStore';
import {estTontine} from './fenetresArgent';
export interface Poche{code:string;id:string;nom:string;genre:'C'|'E'|'T'|'CF'}
type Racine=Pick<AppStore,'comptabilite'|'investissements'|'codesComptes'>;
const series=(s:Racine):{genre:Poche['genre'];l:{id:string;nom:string}[]}[]=>{const b=s.comptabilite;return [
 {genre:'C',l:(b?.comptes||[]).filter(c=>c.nature==='gestion')},{genre:'E',l:(b?.comptes||[]).filter(c=>c.nature==='epargne')},
 {genre:'T',l:(s.investissements||[]).filter(estTontine).map(i=>({id:i.id,nom:i.libelle}))},{genre:'CF',l:(b?.coffres||[]).filter(c=>!c.archive).map(c=>({id:c.id,nom:c.nom}))}];};
/** Un code donné ne change plus et n’est jamais redonné, même si le compte disparaît. */
function attribuer(s:Racine){
 const codes:Record<string,string>={...(s.codesComptes||{})};let change=false;
 for(const {genre,l} of series(s))for(const x of l){if(codes[x.id]?.match(/^[A-Z]+/)?.[0]===genre)continue;
  const pris=Object.values(codes).filter(c=>c.match(/^[A-Z]+/)?.[0]===genre).map(c=>Number(c.slice(genre.length)));
  // Un compte qui change de nature garde la trace de son ancien code : il reste réservé.
  if(codes[x.id])codes[x.id+'|'+codes[x.id]]=codes[x.id];
  codes[x.id]=genre+String(Math.max(0,...pris)+1).padStart(2,'0');change=true;}
 return {codes,change};
}
export const codesACompleter=(s:Racine)=>{const r=attribuer(s);return r.change?r.codes:undefined;};
export function poches(s:Racine):Poche[]{const {codes}=attribuer(s);return series(s).flatMap(({genre,l})=>l.map(x=>({genre,id:x.id,nom:x.nom,code:codes[x.id]})));}
export const codeDe=(s:Racine,id:string)=>poches(s).find(p=>p.id===id)?.code||'';
const net=(t:string)=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^(mon |ma |le |la |l['’])/,'').trim();
const trouver=(l:Poche[],t:string)=>{const v=net(t);return l.find(p=>p.code.toLowerCase()===v.replace(/\s/g,''))||l.find(p=>net(p.nom)===v);};
/** « 2000 de C01 dans C02 », ou avec les noms. Rien n’est reconnu si les deux comptes n’existent pas. */
export function lireTransfert(s:Racine,texte:string){
 const q=texte.match(/^\s*(?:transfert\s+)?(\d[\d ]*?)\s+(?:de\s+|du\s+)(.+?)\s+(?:dans|vers|à|au|sur)\s+(.+?)\s*$/i);if(!q||!s.comptabilite)return;
 const l=poches(s),de=trouver(l,q[2]),vers=trouver(l,q[3]),montant=Number(q[1].replace(/ /g,''));
 return de&&vers&&de.id!==vers.id&&montant>0?{de,vers,montant}:undefined;
}
/** Un code de compte écrit mais inconnu se signale : il ne doit pas devenir une dépense. */
export function erreurTransfert(s:Racine,texte:string){
 const q=texte.match(/^\s*(?:transfert\s+)?\d[\d ]*?\s+(?:de\s+|du\s+)(.+?)\s+(?:dans|vers|à|au|sur)\s+(.+?)\s*$/i);if(!q||!s.comptabilite||lireTransfert(s,texte))return;
 const code=(t:string)=>/^(cf|c|e|t)\s?\d{1,3}$/i.test(t.trim());if(!code(q[1])&&!code(q[2]))return;
 const l=poches(s),absent=[q[1],q[2]].find(t=>!trouver(l,t));
 return absent?'Compte '+absent.trim().toUpperCase()+' introuvable. Vos codes : '+l.map(p=>p.code).join(', ')+'.':'Choisissez deux comptes différents.';
}
