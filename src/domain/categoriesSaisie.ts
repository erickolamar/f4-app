import type {AppStore} from '../store/useAppStore';
import type {NatureSaisie} from './saisieRapide';
import type {AssociationSaisie} from './saisieTypes';
import type {SaisieRecente} from './saisieCarnet';
import {vueAjustement} from './ajustements';
import {cleCategorie} from './icones';

/** Catégories proposées à la recherche. Une catégorie n’existe que par son usage : rien n’est créé tant que l’opération n’est pas enregistrée. */
const usuelles:Record<NatureSaisie,string[]>={sortie:['Repas','Courses','Transport','Logement','Télécommunications','Santé','Éducation','Famille','Loisirs','Épargne','Remboursement'],entree:['Revenus','Vente','Remboursement','Famille']};
export const LONGUEUR_CATEGORIE=40;
export const nettoyerCategorie=(v:string)=>{const t=v.trim().replace(/\s+/g,' ').slice(0,LONGUEUR_CATEGORIE).trim();return t?t.charAt(0).toUpperCase()+t.slice(1):'';};
/** D’abord les dernières utilisées, puis celles du plan et de vos associations, enfin les usuelles. Les accents et les majuscules ne créent pas de doublon. */
export function categoriesConnues(root:AppStore,contexte:string,nature:NatureSaisie,recentes:SaisieRecente[],associations:AssociationSaisie[]):string[]{
 const vue=vueAjustement(root,contexte),plan=nature==='entree'?vue.entrees:vue.charges,prefixe=contexte+'|';
 const saisies=Object.entries(root.detailsOperations||{}).filter(([cle])=>cle.startsWith(prefixe)).map(([,d])=>d.categorie);
 const vues=new Map<string,string>();
 for(const c of [...recentes.filter(r=>r.sens===nature).map(r=>r.categorie),...plan.map(c=>c.categorie),...associations.map(a=>a.categorie),...usuelles[nature],...saisies]){
  const nom=c?.trim().replace(/\s+/g,' '),cle=nom?cleCategorie(nom):'';if(!nom||cle==='non classe'||vues.has(cle))continue;vues.set(cle,nom);
 }
 return [...vues.values()];
}
export interface RechercheCategorie {resultats:string[];nouvelle?:string;/** Ce que la touche Entrée retient ; absent s’il reste un doute. */entree?:string}
export function chercherCategories(phrase:string,connues:string[]):RechercheCategorie{
 const q=cleCategorie(phrase);if(!q)return{resultats:connues};
 const resultats=connues.filter(c=>{const n=cleCategorie(c);return n.startsWith(q)||n.split(/[ ’'-]/).some(m=>m.startsWith(q));}),exacte=connues.find(c=>cleCategorie(c)===q);
 const nouvelle=exacte||q==='non classe'?undefined:nettoyerCategorie(phrase);
 return{resultats,nouvelle,entree:exacte||(resultats.length===1?resultats[0]:resultats.length?undefined:nouvelle)};
}
/** Recherche discrète : trois lignes au plus. Sans texte, les premières connues ; avec texte, la première ligne est celle qu’Entrée retient. */
export type LigneCategorie={nom:string;nouvelle?:boolean}|{automatique:true};
export function lignesCategorie(phrase:string,connues:string[],actuelle?:string,choisie=false):LigneCategorie[]{
 const cle=actuelle?cleCategorie(actuelle):'';
 if(!cleCategorie(phrase))return[...(choisie?[{automatique:true as const}]:[]),...connues.filter(c=>cleCategorie(c)!==cle).map(nom=>({nom}))].slice(0,3);
 const r=chercherCategories(phrase,connues),q=cleCategorie(phrase),tri=[...r.resultats].sort((a,b)=>Number(cleCategorie(b)===q)-Number(cleCategorie(a)===q));
 return r.nouvelle?[...tri.slice(0,2).map(nom=>({nom})),{nom:r.nouvelle,nouvelle:true}]:tri.slice(0,3).map(nom=>({nom}));
}
