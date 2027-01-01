import type {AppStore} from '../store/useAppStore';
import type {NatureSaisie} from './saisieRapide';
import type {PreferencesSaisie} from './saisieTypes';
import {operationsRapides,type OperationRapide} from './operationsRapides';
import {epinglesActives,postesEpinglables,type SaisieRecente} from './saisieCarnet';
import {normaliserSaisie} from './saisieAvancee';

/** Opération la plus proche du texte en cours. Lecture seule : les noms et les montants viennent toujours du compte. */
export type OrigineProposition='prévu'|'épinglé'|'dernier'|'au plan';
export interface CandidatSaisie {libelle:string;montant:number;nature:NatureSaisie;categorie?:string;origine:OrigineProposition;rapide?:OperationRapide}
/** Ordre de choix : prévu ce jour-là (la plus utilisée d’abord), épingles, récentes saisies, reste du plan. */
export function candidatsSaisie(root:AppStore,contexte:string,dateISO:string,natures:NatureSaisie[],pref:Pick<PreferencesSaisie,'epingles'|'epinglesLibres'>,recentes:SaisieRecente[]):CandidatSaisie[]{
 const plans=natures.map(n=>({n,postes:postesEpinglables(root,contexte,n,dateISO)}));
 const usages=new Map<string,number>();for(const x of recentes.slice(0,60)){const cle=normaliserSaisie(x.libelle);usages.set(cle,(usages.get(cle)||0)+1);}
 const usage=(c:{libelle:string})=>usages.get(normaliserSaisie(c.libelle))||0;
 return [
  ...natures.flatMap(nature=>operationsRapides(root,contexte,dateISO,nature).map(r=>({libelle:r.libelle,montant:r.budgetSoldeSeul?0:r.montant,nature,categorie:r.categorie,origine:'prévu' as const,rapide:r}))).sort((a,b)=>usage(b)-usage(a)),
  ...plans.flatMap(({n,postes})=>epinglesActives(postes,pref,contexte,n).map(p=>({libelle:p.libelle,montant:p.montant,nature:n,categorie:p.categorie,origine:'épinglé' as const}))),
  ...recentes.filter(r=>!r.prevision&&natures.includes(r.sens)).map(r=>({libelle:r.libelle,montant:r.montant,nature:r.sens,categorie:r.categorie,origine:'dernier' as const})),
  ...plans.flatMap(({n,postes})=>postes.map(p=>({libelle:p.libelle,montant:p.montant,nature:n,categorie:p.categorie,origine:'au plan' as const}))),
 ].filter(c=>!!c.libelle.trim());
}
type Lecture={libelle:string;montant?:number;dateISO?:string;frequence?:string;erreur?:string;calcul?:string};
/** `debut` : place des lettres écrites dans le nom proposé. `sur` : le nom, une fois écrit, est relu tel quel par F4 (ni date ni chiffre dedans). */
export interface PropositionSaisie extends CandidatSaisie {ecrit:string;exact:boolean;debut:number;montantEcrit:number;sur:boolean}
/** Première place du mot dans la phrase, jamais au milieu d’un autre mot. */
export function placeDuMot(phrase:string,mot:string):number{
 const a=phrase.toLowerCase(),b=mot.toLowerCase();if(!b)return -1;
 for(let i=a.indexOf(b);i>=0;i=a.indexOf(b,i+1))if(!i||/[\s\d]/.test(a[i-1]))return i;
 return -1;
}
export function proposerSaisie(phrase:string,lire:(t:string)=>Lecture,candidats:CandidatSaisie[],refuse=''):PropositionSaisie|undefined{
 const a=lire(phrase),ecrit=a.libelle.trim(),q=normaliserSaisie(ecrit);if(!q||a.erreur||!/\p{L}/u.test(q)||placeDuMot(phrase,ecrit)<0)return;
 // « 2000 sur 3000 … » et le motif après « pour » s’écrivent librement : l’espace n’y remplace aucun mot.
 const pour=phrase.search(/(^|\s)pour(\s|$)/i);if(/\d\s*sur(\s|$)|(^|\s)sur\s+\d/i.test(phrase)||pour>=0&&placeDuMot(phrase,ecrit)>pour)return;
 const mots=(n:string)=>n.split(/[ ’'-]/),exact=candidats.find(c=>normaliserSaisie(c.libelle)===q);
 const c=exact||(refuse===q?undefined:candidats.find(c=>normaliserSaisie(c.libelle).startsWith(q))||(q.length>1?candidats.find(c=>mots(normaliserSaisie(c.libelle)).some(m=>m.startsWith(q))):undefined));if(!c)return;
 const nom=normaliserSaisie(c.libelle),relu=lire(c.libelle+' 2500');
 const debut=nom.startsWith(q)?0:[' ','’',"'",'-'].reduce((m,x)=>{const i=nom.indexOf(x+q);return i>=0&&(m<0||i+1<m)?i+1:m;},-1);
 return{...c,ecrit,exact:!!exact,debut:Math.max(0,debut),montantEcrit:a.montant||0,sur:normaliserSaisie(relu.libelle)===nom&&relu.montant===2500&&!relu.dateISO&&!relu.frequence&&!relu.calcul&&!relu.erreur};
}
/** Le nom entier remplace les lettres écrites ; montant et date restent à leur place. */
export function completerPhrase(phrase:string,p:PropositionSaisie):{texte:string;fin:number}{
 const i=placeDuMot(phrase,p.ecrit);return{texte:phrase.slice(0,i)+p.libelle+phrase.slice(i+p.ecrit.length),fin:i+p.libelle.length};
}
const chiffres=(n:number)=>String(n).replace('.',',');
/** Toucher la carte : le nom, puis le montant proposé si aucun n’est écrit. */
export const phraseDepuisCarte=(phrase:string,p:PropositionSaisie)=>completerPhrase(phrase,p).texte.trimEnd()+(p.montantEcrit||!p.montant?' ':' '+chiffres(p.montant));
/** `avant`/`apres` : pour rendre ce qui était écrit si l’on efface aussitôt. */
export interface GesteEspace {avant:string;apres:string;refuse:string}
export interface ResultatEspace {texte:string;curseur:number;geste?:GesteEspace;pris?:'nom'|'montant';refuse?:string}
export const MONTANT_REFUSE='€';
/** Espace : 1) prend le nom proposé, 2) prend le montant proposé. Effacer juste après rend les lettres écrites.
 * Un téléphone peut changer deux espaces en « . » : après un nom entier, c’est encore le second espace. */
export function lireEspace(avant:string,apres:string,proposer:(phrase:string)=>PropositionSaisie|undefined,geste?:GesteEspace,refuse=''):ResultatEspace|undefined{
 if(geste&&avant===geste.apres&&apres===geste.apres.slice(0,-1))return{texte:geste.avant,curseur:geste.avant.length,refuse:geste.refuse};
 const point=/ $/.test(avant)&&apres===avant.slice(0,-1)+'. ';let c=0;while(c<avant.length&&avant[c]===apres[c])c++;
 if(!point&&!(apres.length===avant.length+1&&/\s/.test(apres[c])&&apres.slice(c+1)===avant.slice(c)))return;
 const p=proposer(avant);if(!p||!p.sur)return;const fin=c===avant.length||point;
 if(!p.exact){
  // Un mot déjà entier n’est pas complété : la personne continue sa phrase.
  if((normaliserSaisie(p.libelle).slice(p.debut)+' ').startsWith(normaliserSaisie(p.ecrit)+' '))return;
  while(!fin&&/\s/.test(avant[c-1]||''))c--;if(!fin&&c!==placeDuMot(avant,p.ecrit)+p.ecrit.length)return;
  const z=completerPhrase(avant,p),texte=fin?z.texte.trimEnd()+' ':z.texte;return{texte,curseur:fin?texte.length:Math.min(texte.length,z.fin+1),pris:'nom',geste:fin?{avant,apres:texte,refuse:normaliserSaisie(p.ecrit)}:undefined};
 }
 if(!p.montantEcrit&&p.montant&&fin&&/ $/.test(avant)&&refuse!==MONTANT_REFUSE){const texte=avant.trimEnd()+' '+chiffres(p.montant);return{texte,curseur:texte.length,pris:'montant',geste:{avant,apres:texte,refuse:MONTANT_REFUSE}};}
}
