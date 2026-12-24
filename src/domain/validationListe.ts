/** Validation d'une liste par un proche : ce qui part, ce qui revient, les écarts. Aucun calcul d'argent ici. */
export interface LigneValidation {id:string;label:string;q:number;pu:number;n:number;g?:string}
export type LigneReponse=LigneValidation&{ok:boolean};
export interface JournalValidation {date:string;label:string;n:number}
export interface ValidationServeur {id:string;list:string;title:string;mine:boolean;from:string;by?:string;state:'pending'|'answered';lines:LigneValidation[];answer?:LigneReponse[];note?:string;answered?:string;journal:JournalValidation[];paid?:Record<string,number>}
export interface SuiviValidation {token:string;id?:string;envoyees:LigneValidation[];etat:'attente'|'recue'|'execution';reponse?:LigneReponse[];mot?:string;par?:string;journal?:JournalValidation[];partage?:string;cibles?:Record<string,{besoin:string;ligne:string}>;ignores?:string[]}
export interface Ecart {id:string;label:string;sorte:'Modifiée'|'Non validée'|'Ajoutée';detail:string}
const nb=(n:number)=>String(Math.round(n*1000)/1000).replace(/\B(?=(\d{3})+(?!\d))/g,' ').replace('.',',');
export const totalValidation=(l:{n:number}[])=>Math.round(l.reduce((t,x)=>t+x.n,0));
export function ecartsValidation(envoyees:LigneValidation[],reponse:LigneReponse[]):Ecart[]{
 const avant=new Map(envoyees.map(l=>[l.id,l]));
 return reponse.flatMap((l):Ecart[]=>{const o=avant.get(l.id);
  if(!o)return l.ok?[{id:l.id,label:l.label,sorte:'Ajoutée',detail:nb(l.n)}]:[];
  if(!l.ok)return[{id:l.id,label:o.label,sorte:'Non validée',detail:nb(o.n)}];
  if(o.label===l.label&&o.q===l.q&&o.pu===l.pu&&o.n===l.n)return[];
  return[{id:l.id,label:l.label,sorte:'Modifiée',detail:(o.label!==l.label?o.label+' → '+l.label+' · ':'')+nb(o.q)+' × '+nb(o.pu)+' = '+nb(o.n)+' → '+nb(l.q)+' × '+nb(l.pu)+' = '+nb(l.n)}];
 });
}
/** Rapproche ce que le serveur sait des listes envoyées depuis ce F4. */
export function fusionnerValidations(locales:Record<string,SuiviValidation>|undefined,serveur:ValidationServeur[]|undefined){
 if(!locales||!serveur)return;let change=false;const suite={...locales};
 for(const [cle,l] of Object.entries(locales)){
  const v=serveur.find(x=>x.mine&&x.list===cle&&(l.id?x.id===l.id:JSON.stringify(x.lines)===JSON.stringify(l.envoyees)));if(!v)continue;
  const recue=l.etat==='attente'&&v.state==='answered',n:SuiviValidation={...l,id:v.id,journal:v.journal,...(recue?{etat:'recue' as const,reponse:v.answer,mot:v.note,par:v.by}:{})};
  if(JSON.stringify(n)!==JSON.stringify(l)){suite[cle]=n;change=true;}
 }
 return change?suite:undefined;
}
/** Titre à afficher au-dessus d’une ligne quand la liste réunit plusieurs besoins ; rien pour un besoin d’une seule ligne. */
export function titreGroupe(lignes:LigneValidation[],i:number,envoyees:LigneValidation[]){
 if(!envoyees.some(x=>x.id.includes('~')))return;
 const nom=(l:LigneValidation)=>envoyees.some(x=>x.id===l.id)?l.g:'Ajouté';
 return nom(lignes[i])&&(!i||nom(lignes[i-1])!==nom(lignes[i]))?nom(lignes[i]):undefined;
}
