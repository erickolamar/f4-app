import {normaliserSaisie as norm} from './saisieAvancee';

const sensibles=/mot de passe|password|secret|token|identifiant|iban|\d/i;

/** Les noms que la personne a déjà utilisés, du plus fréquent au moins fréquent. Aucun dictionnaire. */
export function nomsUtilises(etat:any):string[]{
 const vus=new Map<string,{nom:string;n:number}>();
 const listes=[etat.charges,etat.entrees,etat.engagements,etat.besoins,etat.investissements,etat.validations,etat.programmes?.lignes,etat.comptabilite?.comptes,etat.comptabilite?.coffres,
  (etat.preferencesSaisie?.associations||[]).filter((a:any)=>a.validee).map((a:any)=>({libelle:a.expression}))];
 for(const liste of listes)for(const x of liste||[]){
  const nom=String(x?.libelle||x?.nom||'').trim();if(nom.length<2||nom.length>60||sensibles.test(nom))continue;
  const cle=norm(nom),deja=vus.get(cle);if(deja)deja.n++;else vus.set(cle,{nom,n:1});
 }
 // À égalité, l’ordre des listes : dépenses, entrées… avant les noms de comptes.
 return Array.from(vus.values()).sort((a,b)=>b.n-a.n).map(x=>x.nom);
}

export interface PropositionNom {debut:number;nom:string;ecrit:number}

/** Une seule proposition, à partir de 2 lettres, pour la fin de ce qui est écrit. Rien si le nom est déjà entier. */
export function proposerNom(texte:string,noms:string[]):PropositionNom|undefined{
 if(texte.length>300||/\s$/.test(texte))return;
 const cles=noms.map(n=>[n,norm(n)] as const);
 // Le plus long morceau d'abord : « tontine du qu » avant « qu ».
 for(const m of texte.matchAll(/\S+/g)){
  const debut=m.index!,morceau=norm(texte.slice(debut));
  if(morceau.replace(/[^\p{L}]/gu,'').length<2||!/^\p{L}/u.test(morceau))continue;
  if(cles.some(([,c])=>c===morceau))return;
  const trouve=cles.find(([,c])=>c.startsWith(morceau));
  if(trouve)return {debut,nom:trouve[0],ecrit:texte.length-debut};
 }
}
