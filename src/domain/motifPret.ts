import type {AppStore,EntreeFinanciere} from '../store/useAppStore';
import {arrondi} from '../programmes/finance';

const sansAccent=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// « pour » suivi d’une date, d’une durée ou d’un montant n’est pas un motif.
const PAS_UN_MOTIF=/^(\d|demain|apres|aujourd|hier|ce |cet |cette |chaque |tou[st]|toute|la semaine|le mois|l.annee|le week|fin du|janvier|fevrier|mars|avril|mai\b|juin|juillet|aout|septembre|octobre|novembre|decembre|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) (jours?|semaines?|mois|ans?|an)\b|le \d)/;
// Le motif s’arrête avant un montant ou une date.
const FIN_DU_MOTIF=/\s+(?=\d[\d \u00a0\u202f.]{2,}|\d+(?:[,.]\d+)?\s*(?:k|m|f|fcfa|frs?|francs?)(?![\p{L}])|\d+\s*$|(?:le|avant le)\s+\d|retour\b|demain\b|apr[eè]s-demain\b|hier\b|aujourd|pour\s+(?:demain|le\s+\d)|(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?![\p{L}]))/iu;

/** « Cadeau pour maman 5000 » : la phrase devient « Cadeau 5000 », le motif est « maman ». */
export function extraireMotif(texte:string):{texte:string;motif?:string}{
 const m=texte.match(/(^|\s)pour\s+/iu);if(!m||m.index===undefined)return{texte};
 const avant=texte.slice(0,m.index),apres=texte.slice(m.index+m[0].length);
 if(!apres.trim()||PAS_UN_MOTIF.test(sansAccent(apres)))return{texte};
 const fin=apres.match(FIN_DU_MOTIF),motif=(fin?apres.slice(0,fin.index):apres).trim(),reste=fin?apres.slice(fin.index):'';
 const sortie=(avant+' '+reste).replace(/\s+/g,' ').trim();
 // Sans nom avant « pour », la phrase reste telle quelle.
 if(!motif||!/\p{L}/u.test(avant))return{texte};
 return{texte:sortie+(/ $/.test(texte)?' ':''),motif};
}

const majuscule=(s:string)=>s?s[0].toUpperCase()+s.slice(1):s;
/** Nom de l’emprunteur dans « Prêté à Paul » ; le libellé arrive sans montant ni date. */
export function nomPrete(libelle:string):string|undefined{
 const m=libelle.replace(/\s+(?:retour|remboursement)\s*$/i,'').match(/^\s*(?:j['’]ai\s+)?(?:pr[eéê]t[eé]?)\s+(?:à|a|au)\s+(.+?)\s*$/iu);
 return m&&!/^porter\b/i.test(m[1])?majuscule(m[1]):undefined;
}
/** « Reçu de Paul » : seulement le nom écrit, l’existence du prêt est vérifiée à part. */
export function nomRembourseur(libelle:string):string|undefined{return libelle.match(/^\s*(?:re[çc]u\s+de|remboursement\s+de|retour\s+de)\s+(.+?)\s*$/iu)?.[1];}

export const restePret=(e:EntreeFinanciere)=>Math.max(0,arrondi(e.montant-(e.receptions||[]).reduce((n,r)=>n+r.montant,0)));
export interface Pret {entree:EntreeFinanciere;nom:string;reste:number;recu:number;certain:boolean;dateISO?:string}
export function pretsEnCours(root:Pick<AppStore,'entrees'>):Pret[]{
 return root.entrees.filter(e=>e.pret&&restePret(e)>0).map(e=>({entree:e,nom:e.pret!.nom,reste:restePret(e),recu:arrondi(e.montant-restePret(e)),certain:e.certain!==false,dateISO:e.periode==='Ponctuel'?e.dateSpecifique?.slice(0,10):undefined}));
}
const cleNom=(s:string)=>sansAccent(s).replace(/\s+/g,' ').trim();
/** Un remboursement solde les prêts de la personne, du plus ancien au plus récent. */
export function repartirRetour(root:Pick<AppStore,'entrees'>,nom:string,montant:number){
 const prets=pretsEnCours(root).filter(p=>cleNom(p.nom)===cleNom(nom)),du=arrondi(prets.reduce((n,p)=>n+p.reste,0));
 if(!prets.length)throw Error('Ce prêt est déjà remboursé.');
 if(montant>du+.005)throw Error(prets[0].nom+' ne vous doit que '+new Intl.NumberFormat('fr-FR').format(du)+' FCFA.');
 let reste=montant;const parts:{pret:Pret;montant:number}[]=[];
 for(const pret of prets){const part=Math.min(reste,pret.reste);if(part>0)parts.push({pret,montant:arrondi(part)});reste=arrondi(reste-part);}
 return parts;
}
/** Le plus ancien prêt encore ouvert à ce nom. */
export const pretDe=(root:Pick<AppStore,'entrees'>,nom:string)=>pretsEnCours(root).find(p=>cleNom(p.nom)===cleNom(nom));
