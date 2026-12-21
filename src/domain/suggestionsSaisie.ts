import {normaliserSaisie,analyserSaisie} from './saisieAvancee';
import type {EtatChamp,SuggestionTexte} from './saisieIntelligente';

export interface EntreeSuggestion {texte:string;frequence:number;derniere:number;acceptations:number;rejets:number;contextes:Record<string,number>}
export interface MemoireSuggestions {version:1;zones:Record<string,EntreeSuggestion[]>}
export interface VoteSuggestion {texte:string;type:'acceptation'|'rejet';contexte?:string}
export const memoireSuggestionsVide=():MemoireSuggestions=>({version:1,zones:{}});
const sensibles=/\b(?:mot de passe|password|secret|token|identifiant|iban|téléphone|telephone|contact|référence|reference)\b|\b[A-Z]{2}\d{8,}|\b\d{8,}\b/i;
// Dictionnaire embarqué, volontairement borné. Les libellés autorisés et les
// mots réellement validés complètent ce lexique sans service distant.
const mots=('Transport Travaux Repas Restaurant Déjeuner Dîner Nourriture Courses Banane Pomme Fruits Légumes Santé Pharmacie Médecin Logement Loyer Internet Téléphone Recharge Carburant Taxi Bus Moto Eau Électricité École Formation Fournitures Entretien Réparation Assurance Abonnement Salaire Revenu Prime Vente Remboursement Virement Épargne Investissement Cotisation Mission Voyage Anniversaire Famille Maison Banque Disponible Prévision Paiement Partiel Exception Avance Dépense Entrée Achat Sortie Projet Réserve Économie Budget Engagement Besoin Financement Matériel Facture Livraison Service Cadeau Collecte Billet Location Mensuel Hebdomadaire Quotidien Aujourd’hui Demain Lundi Mardi Mercredi Jeudi Vendredi Samedi Dimanche Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre Chaque Premier Deuxième Dernier Pendant Pour Avec Chez Sans Avant Après Jusqu’au Prochain Prochaine Semaine Mois Période Fin Début').split(' ');
const phrases=['Chaque premier dimanche','Chaque deuxième dimanche','Fin du mois'];
const norm=normaliserSaisie;
const lexique=new Set(mots.map(norm));
const jours=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];

/** Levenshtein avec transposition adjacente, limité à des mots courts. */
export function distanceMots(a:string,b:string){
 if(a.length>40||b.length>40)return 99;
 const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i===0?j:j===0?i:0));
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
 }
 return d[a.length][b.length];
}

/** N'apprend jamais à partir de la frappe : appel réservé à une validation réelle. */
export function apprendreSuggestion(memoire:MemoireSuggestions|undefined,zone:string,texte:string,votes:VoteSuggestion[]=[],now=Date.now()):MemoireSuggestions{
 // Un import provenant d'une version future ne doit jamais être écrasé.
 if(memoire&&memoire.version!==1)return memoire;
 const m=memoire||memoireSuggestionsVide();
 if(!zone||zone.length>180||!texte.trim()||texte.length>500||sensibles.test(texte))return m;
 const libelle=analyserSaisie(texte).libelle.replace(/\d+(?:[,.]\d+)?[kKmM]?/g,' ').replace(/\s+/g,' ').trim();
 if(!libelle||libelle.length>140)return m;
 const avant=m.zones[zone]||[],parCle=new Map(avant.map(e=>[norm(e.texte),{...e,contextes:{...e.contextes}}]));
 const tokens=libelle.match(/[\p{L}][\p{L}’'-]*/gu)||[];
 const textes=new Set([libelle,...tokens.filter(t=>t.length>=2)]);
 for(const mot of textes){const cle=norm(mot);if(cle.length<2)continue;const e=parCle.get(cle)||{texte:mot,frequence:0,derniere:now,acceptations:0,rejets:0,contextes:{}};e.frequence++;e.derniere=now;parCle.set(cle,e);}
 const premier=tokens[0]&&parCle.get(norm(tokens[0]));if(premier)premier.contextes['^']=(premier.contextes['^']||0)+1;
 for(let i=1;i<tokens.length;i++){const e=parCle.get(norm(tokens[i]));if(e)e.contextes[norm(tokens[i-1])]=(e.contextes[norm(tokens[i-1])]||0)+1;}
 for(const vote of votes){if(sensibles.test(vote.texte)||/\d/.test(vote.texte))continue;const cle=norm(vote.texte),e=parCle.get(cle)||{texte:vote.texte,frequence:0,derniere:now,acceptations:0,rejets:0,contextes:{}};
  if(vote.type==='rejet')e.rejets++;else if(norm(libelle).includes(cle))e.acceptations++;
  parCle.set(cle,e);
 }
 // Les contextes aussi sont bornés, même si un même mot reste utilisé longtemps.
 for(const e of parCle.values())e.contextes=Object.fromEntries(Object.entries(e.contextes).sort((a,b)=>b[1]-a[1]).slice(0,32));
 const zones={...m.zones,[zone]:Array.from(parCle.values()).sort((a,b)=>b.derniere-a.derniere||b.frequence-a.frequence).slice(0,300)};
 const cles=Object.keys(zones);if(cles.length>60){const autres=cles.filter(k=>k!==zone).sort((a,b)=>Math.max(...zones[a].map(e=>e.derniere),0)-Math.max(...zones[b].map(e=>e.derniere),0));for(const k of autres.slice(0,cles.length-60))delete zones[k];}
 return {version:1,zones};
}

/** Score déterministe et une seule proposition. Les candidats financiers
 * temporels correspondent uniquement aux règles déjà prises en charge par F4. */
export function proposerSuggestion(etat:EtatChamp,memoire:MemoireSuggestions|undefined,autorises:string[]=[],now=Date.now()):SuggestionTexte|undefined{
 const texte=etat.text;
 if(etat.composing||etat.selectionStart!==etat.selectionEnd||etat.selectionEnd!==texte.length||texte.length>300||sensibles.test(texte)||/\d[\d,.\s\u202f]*[kKmM]?\s*$/.test(texte))return;
 const match=texte.match(/[\p{L}][\p{L}’'-]*$/u),prefixe=match?norm(match[0]):'',debut=match?texte.length-match[0].length:texte.length;
 const avant=norm(texte.slice(0,debut)),dernier=avant.split(' ').pop()||'',entrees=memoire?.version===1?memoire.zones[etat.zoneId]||[]:[];
 const pool=new Map<string,{texte:string;memo?:EntreeSuggestion;dictionnaire:boolean}>();
 for(const mot of [...mots,...phrases,...autorises.slice(0,300)])if(mot.length<=140&&!sensibles.test(mot)&&!/[\d@]/.test(mot))pool.set(norm(mot),{texte:mot,dictionnaire:true});
 for(const e of entrees)pool.set(norm(e.texte),{texte:e.texte,memo:e,dictionnaire:lexique.has(norm(e.texte))});
 const candidats:{suggestion:SuggestionTexte;resultat:string;unique:boolean;correction:boolean}[]=[];
 const motExact=pool.has(prefixe),protege=motExact||!lexique.has(prefixe)&&((match&&debut>0&&/^\p{Lu}/u.test(match[0]))||['avec','chez','pour'].includes(dernier));
 for(const [cle,p] of pool){
  if(cle===prefixe||cle===norm(texte)||cle===etat.bloque)continue;
  let rangeStart=debut,kind:'suffixe'|'correction'='suffixe',replacement=p.texte,correspondance=0;
  const phrase=cle.includes(' ');
  if(phrase){const pref=norm(texte);if(!pref||!cle.startsWith(pref)||pref.length<3)continue;rangeStart=0;correspondance=40;}
  else if(prefixe.length>=2&&cle.startsWith(prefixe))correspondance=40;
  else if(prefixe.length===1&&p.memo?.contextes[dernier]&&cle.startsWith(prefixe))correspondance=40;
  else if(prefixe.length>=4&&!protege&&Math.abs(cle.length-prefixe.length)<=2){const distance=distanceMots(prefixe,cle),max=prefixe.length<=6?1:2;if(distance>max)continue;kind='correction';correspondance=distance===1?35:30;}
  else continue;
  const e=p.memo,contexte=phrase?25:e?.contextes[dernier||'^']?25:0,frequence=e?Math.min(15,Math.log2(e.frequence+1)*3.75):0,recence=e?Math.max(0,10*(1-(now-e.derniere)/(90*86400000))):0,acceptations=e?Math.min(10,e.acceptations*2):0,penalite=(e?.rejets||0)>=2?15:0;
  let score=Math.min(100,correspondance+contexte+frequence+recence+acceptations-penalite);
  const partie=texte.slice(rangeStart),displayText=kind==='correction'?' → '+replacement:replacement.slice(partie.length);
  if(!displayText||kind==='suffixe'&&norm(replacement).slice(0,norm(partie).length)!==norm(partie))continue;
  const resultat=texte.slice(0,rangeStart)+replacement;
  candidats.push({suggestion:{rangeStart,rangeEnd:texte.length,replacement,displayText,kind,score,revision:etat.revision,cle:cle},resultat,unique:p.dictionnaire&&penalite===0,correction:kind==='correction'});
 }
 // Des candidats produisant le même texte ne sont pas des concurrents distincts.
 const uniques=new Map<string,typeof candidats[number]>();for(const c of candidats){const k=norm(c.resultat),ancien=uniques.get(k);if(!ancien||c.suggestion.score>ancien.suggestion.score)uniques.set(k,c);}
 const liste=Array.from(uniques.values());
 if(liste.length===1&&liste[0].unique){const c=liste[0];c.suggestion.score=Math.max(c.suggestion.score,c.correction?80:65);}
 liste.sort((a,b)=>b.suggestion.score-a.suggestion.score||a.resultat.localeCompare(b.resultat,'fr'));
 const a=liste[0],b=liste[1];if(!a)return;
 const seuil=a.correction?80:65,ecart=a.correction?15:10;
 if(a.suggestion.score<seuil||b&&a.suggestion.score-b.suggestion.score<ecart)return;
 return a.suggestion;
}
