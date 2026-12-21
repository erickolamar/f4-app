import {analyserOperation} from './saisieRapide';
import {lireCalcul} from './langageSaisie';

export interface OptionsSaisieIntelligente {zero:boolean;filigrane:boolean;accepterEspace:boolean;delai:number}
export const optionsSaisieIntelligenteDefaut:OptionsSaisieIntelligente={zero:true,filigrane:true,accepterEspace:false,delai:350};
export interface SuggestionTexte {rangeStart:number;rangeEnd:number;replacement:string;displayText:string;kind:'suffixe'|'correction';score:number;revision:number;cle:string}
export interface EtatChamp {zoneId:string;text:string;selectionStart:number;selectionEnd:number;revision:number;composing:boolean;processedId?:string;bloque?:string;geste?:{type:'montant'|'suggestion';time:number;snapshot:string;cursor:number;expectedText:string;expectedCursor:number;candidat?:SuggestionTexte}}
export interface ModificationChamp {id:string;text:string;start:number;end:number;time:number;type:'espace'|'autre'|'collage'|'composition';fiable:boolean;pointAutomatiqueProuve?:boolean}
export interface ResultatSaisie {etat:EtatChamp;transforme?:boolean;doublon?:boolean;indication?:string;decision?:{type:'acceptation'|'rejet';candidat:SuggestionTexte}}
export const initialiserChamp=(zoneId:string,text='',cursor=text.length):EtatChamp=>({zoneId,text,selectionStart:cursor,selectionEnd:cursor,revision:0,composing:false});
export const interrompreGeste=(etat:EtatChamp):EtatChamp=>({...etat,geste:undefined});

/** Identifie une valeur monétaire simple avec l'analyseur F4. Aucun geste sur
 * une quantité, un calcul, une date, un identifiant ou un téléphone ambigu. */
export function montantSimpleAuCurseur(text:string,cursor:number,modeMontant=false){
 const avant=text.slice(0,cursor),m=avant.match(/(?:^|[^\p{L}\p{N}_])(\d+(?:[ \u00a0\u202f]\d{3})*(?:[,.]\d{1,2})?[kKmM]?)$/u);
 if(!m)return undefined;
 const token=m[1],start=cursor-token.length,suffixe=text.slice(cursor);
 if(/^[\p{L}\p{N}_.,:/]/u.test(suffixe))return undefined;
 if(modeMontant){if(text.slice(0,start).trim()||suffixe.trim())return undefined;}
 else{
  if(/\b(?:tel|téléphone|telephone|numéro|numero|réf|ref|reference|référence|iban|code|contact|identifiant|compte)\b/i.test(text))return undefined;
  if(/^\s*(?:kg|g|litres?|personnes?|unités?|unites?|bananes?|pommes?|articles?|pièces?|pieces?|jours?|mois|ans?)\b/i.test(suffixe))return undefined;
  if(/^\d{8,15}$/.test(token))return undefined;
  const a=analyserOperation(text);let valeur:number;try{valeur=lireCalcul(token.replace(/[ \u00a0\u202f]/g,''));}catch{return undefined;}
  if(a.erreur||a.calcul||a.montant!==valeur)return undefined;
 }
 return {start,end:cursor,token};
}

/** Centimes entiers : aucune multiplication en virgule flottante. */
export function multiplierMilleExact(token:string):string|undefined{
 const m=token.replace(/[ \u00a0\u202f]/g,'').match(/^(\d+)(?:[,.](\d{1,2}))?([kKmM])?$/);if(!m)return;
 const facteur=m[3]?.toLowerCase()==='m'?1000000n:m[3]?.toLowerCase()==='k'?1000n:1n;
 const centimes=(BigInt(m[1])*100n+BigInt((m[2]||'').padEnd(2,'0')))*facteur*1000n;
 if(centimes<=0n||centimes>100000000000000n)return;
 const entier=(centimes/100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f'),fraction=(centimes%100n).toString().padStart(2,'0').replace(/0+$/,'');
 return entier+(fraction?','+fraction:'');
}

/** Arbitre unique : pas d'écriture financière, une seule branche par événement. */
export function traiterModification(etat:EtatChamp,m:ModificationChamp,options:OptionsSaisieIntelligente,suggestion?:SuggestionTexte,modeMontant=false):ResultatSaisie{
 if(m.id===etat.processedId)return {etat,doublon:true};
 const suivant:EtatChamp={...etat,text:m.text,selectionStart:m.start,selectionEnd:m.end,revision:etat.revision+1,processedId:m.id,geste:undefined,composing:m.type==='composition'};
 const normal=()=>({etat:suivant});
 if(!m.fiable||m.type==='collage'||m.type==='composition'||etat.composing||etat.selectionStart!==etat.selectionEnd)return normal();
 if(m.type!=='espace'){suivant.bloque=undefined;return normal();}
 const i=etat.selectionStart,insertion=etat.text.slice(0,i)+' '+etat.text.slice(i);
 const espaceNormal=m.text===insertion&&m.start===i+1&&m.end===m.start;
 const g=etat.geste,rapide=g&&m.time>=g.time&&m.time-g.time<=options.delai&&etat.text===g.expectedText&&i===g.expectedCursor;
 if(!espaceNormal&&!m.pointAutomatiqueProuve)return normal();
 if(rapide&&g.type==='suggestion'){
  const texte=g.snapshot+' ',cursor=g.cursor+1;
  return {etat:{...suivant,text:texte,selectionStart:cursor,selectionEnd:cursor,bloque:g.candidat?.cle},transforme:true,decision:g.candidat?{type:'rejet',candidat:g.candidat}:undefined};
 }
 if(rapide&&g.type==='montant'&&options.zero){
  const montant=montantSimpleAuCurseur(g.snapshot,g.cursor,modeMontant);
  if(montant){const valeur=multiplierMilleExact(montant.token);if(!valeur)return {etat:{...suivant,text:g.snapshot,selectionStart:g.cursor,selectionEnd:g.cursor},transforme:true,indication:'Montant conservé : limite de F4 atteinte.'};
   const text=g.snapshot.slice(0,montant.start)+valeur+g.snapshot.slice(montant.end),cursor=montant.start+valeur.length;
   return {etat:{...suivant,text,selectionStart:cursor,selectionEnd:cursor},transforme:true};
  }
 }
 // Un point volontaire ou un remplacement indiscernable reste au clavier natif.
 if(!espaceNormal)return normal();
 const montant=montantSimpleAuCurseur(etat.text,i,modeMontant);
 if(montant&&options.zero){suivant.geste={type:'montant',time:m.time,snapshot:etat.text,cursor:i,expectedText:m.text,expectedCursor:m.start};return normal();}
 if(options.filigrane&&options.accepterEspace&&suggestion&&suggestion.revision===etat.revision&&suggestion.cle!==etat.bloque&&i===etat.text.length&&!modeMontant&&!montant){
  const text=etat.text.slice(0,suggestion.rangeStart)+suggestion.replacement+etat.text.slice(suggestion.rangeEnd)+' ',cursor=text.length;
  return {etat:{...suivant,text,selectionStart:cursor,selectionEnd:cursor,geste:{type:'suggestion',time:m.time,snapshot:etat.text,cursor:i,expectedText:text,expectedCursor:cursor,candidat:suggestion}},transforme:true,decision:{type:'acceptation',candidat:suggestion}};
 }
 return normal();
}
