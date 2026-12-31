import {dateEngagement} from './resteDu';
import {rangementPonctuel} from './rangement';
import type {AppStore} from '../store/useAppStore';
import type {DetailsOperation} from './saisieTypes';
import type {LiaisonPaiement,ReferenceEcheance} from './resultatsTypes';
import {ajusterPaiement,appliquerCommandeFinanciere} from './operations';
import {ajusterOperationMini,appliquerCommandeProgramme} from '../programmes/commands';
import {cleEcheance,configurationChargePourDate,resteSource} from './echeances';
import {chargeEstApplicableLeJour} from './charges';
import {operationsRapides} from './operationsRapides';
import {ligneDepuisF4} from '../programmes/vueF4';
import {arrondi,dateLocale,jourISO,occurrencesProgramme} from '../programmes/finance';
import {normaliserSaisie} from './saisieAvancee';

/** Liste de dépenses : une seule opération par jour, dont le montant est toujours la somme de ce qui est payé sur ses lignes. */
export interface VersementLigne {operationId:string;dateISO:string;dateHeure:string;montant:number}
export interface LienLigne {libelle:string;source?:ReferenceEcheance}
export interface LigneListe {id:string;libelle:string;quantite:number;prix:number;montant:number;categorie?:string;info?:string;lien?:LienLigne;versements:VersementLigne[];historique?:{dateHeure:string;montant:number}[];nonDetaille?:boolean}
export interface ListeDepense {id:string;contexte:string;titre:string;dateISO:string;categorie?:string;lignes:LigneListe[];pointage:boolean;source?:ReferenceEcheance;
 /** Prévision née de cette liste : les lignes liées y sont comptées à part, dans leur propre prévision. */
 creee?:boolean;
 /** Reste non dû, confirmé à l’enregistrement : il s’applique quand tout est payé. */
 solder?:boolean;compteId?:string;origine?:DetailsOperation['origine'];
 /** Achat payé en partie : la personne écrit ses lignes puis coche ce que la somme déjà payée couvre. */
 controle?:{operationId:string;montant:number;total:number};
 /** Paiements antérieurs à la prévision de la liste : ils cochent des lignes sans la solder. */
 figees?:string[];
 /** Liste de départ d’un pointage : la base des ajouts, retraits et écarts de prix. */
 depart?:LigneInstantane[];
 /** Une trace par validation : la liste telle qu’elle était à ce moment. */
 executions?:ExecutionListe[];
 /** Paiements enregistrés mais pas encore validés : ils restent modifiables. */
 enCours?:string[];
 /** Corrections de lignes validées, avec l’ancien et le nouveau montant payé. */
 corrections?:CorrectionLigne[];
 /** Clôture demandée : la liste passe en lecture seule. */
 clotureeLe?:string;
 /** Restes laissés à la clôture : reportés (avec leur date) ou retirés. */
 soldees?:(LigneInstantane&{dateISO?:string})[]}
export interface CorrectionLigne {dateHeure:string;operationId:string;libelle:string;avant:number;apres:number}
export interface LigneInstantane {id:string;libelle:string;montant:number}
export interface ExecutionListe {operationId:string;dateHeure:string;reste:number;lignes:LigneInstantane[]}
/** Ligne en préparation, avant tout enregistrement. */
export type LigneBrouillon=Omit<LigneListe,'versements'|'historique'|'nonDetaille'>&{horsPlan?:boolean};
export interface BrouillonListe {titre:string;budget:number;lignes:LigneBrouillon[];origine?:DetailsOperation['origine']}
export const brouillonListeVide=():BrouillonListe=>({titre:'',budget:0,lignes:[]});

const maj=(t:string)=>t.charAt(0).toLocaleUpperCase()+t.slice(1);
/** Écriture libre : « Bière 4 500 », « 4 bières 500 », « Sac 4000 », « 2 x 1500 pain ». `autre` : l’autre lecture possible de « 4 500 ». */
export interface LectureLigne {libelle:string;quantite:number;prix:number;montant:number;autre:number}
const mots=/(^|[\s\d])(?:fcfa|f|à|x|×)(?=$|[\s\d])/gi;
export const nettoyerNom=(t:string)=>t.replace(/\d+(?:[.,]\d+)?/g,' ').replace(mots,'$1 ').replace(/[×*=]/g,' ').replace(/\s+/g,' ').trim();
export function lireLigne(texte:string):LectureLigne{
 const t=texte.trim().replace(/[\u202f\u00a0]/g,' ').replace(/(\d+(?:[.,]\d+)?)\s*k(?![\p{L}])/giu,(_,n:string)=>String(Math.round(parseFloat(n.replace(',','.'))*1000)));
 const nom=(x:string)=>maj(nettoyerNom(x)),nb=(x:string)=>Number(x.replace(/ /g,'').replace(',','.')),fait=(libelle:string,quantite:number,prix:number,autre=0)=>({libelle,quantite,prix,montant:arrondi(quantite*prix),autre});
 let m=t.match(/(\d+(?:[.,]\d+)?)\s*(?:[x×*]|à)\s*(\d{1,3}(?: \d{3})+|\d+(?:[.,]\d+)?)(?!\d)/i);
 if(m)return fait(nom(t.replace(m[0],' ')),nb(m[1]),nb(m[2]));
 m=t.match(/(?:^|\s)(\d{1,3}(?: \d{3}){2,}|\d{1,3} 000)(?=\s|$)/);
 if(m)return fait(nom(t.replace(m[1],' ')),1,nb(m[1]));
 const n=[...t.matchAll(/\d+(?:[.,]\d+)?/g)].map(x=>nb(x[0]));
 if(n.length>1){const [q,p]=n[0]<=n[1]?[n[0],n[1]]:[n[1],n[0]],g=t.match(/(?:^|\D)(\d{1,3}) (\d{3})(?!\d)/);if(q>0)return fait(nom(t),q,p,g?nb(g[1]+g[2]):0);}
 return fait(nom(t),1,n[0]||0);
}
/** Collage ou photo : une ligne par dépense ; ce qui n’a pas de nom ou de montant est compté, jamais deviné. */
export function lireCollage(texte:string):{lignes:LectureLigne[];ignorees:number}{
 const lignes:LectureLigne[]=[];let ignorees=0;
 for(const t of texte.split(/\n|;/)){if(!t.trim())continue;const l=lireLigne(t.replace(/^\s*(?:[-•*]|\d+[.)])\s+/,''));if(l.libelle&&l.montant>0)lignes.push(l);else ignorees++;}
 return{lignes,ignorees};
}
export const totalLignes=(l:{montant:number}[])=>arrondi(l.reduce((n,x)=>n+x.montant,0));
export const payeLigne=(l:LigneListe)=>arrondi(l.versements.reduce((n,v)=>n+v.montant,0));
export const totalListe=(l:ListeDepense)=>totalLignes(l.lignes);
export const payeListe=(l:ListeDepense)=>arrondi(l.lignes.reduce((n,x)=>n+payeLigne(x),0));
export function avancementListe(l:ListeDepense){const total=totalListe(l),paye=payeListe(l),payees=l.lignes.filter(x=>payeLigne(x)>=x.montant).length,partielles=l.lignes.filter(x=>payeLigne(x)>0&&payeLigne(x)<x.montant).length;return{total,paye,reste:arrondi(total-paye),lignes:l.lignes.length,payees,partielles};}
const cles=(l:ListeDepense)=>[...new Set(l.lignes.flatMap(x=>x.versements.map(v=>v.operationId)))];
/** Un montant remplit les lignes dans l’ordre, sans dépasser leur reste. */
export function repartirMontant(l:LigneListe[],montant:number):{ligne:LigneListe;part:number}[]{let reste=montant;return l.flatMap(ligne=>{const part=arrondi(Math.max(0,Math.min(reste,ligne.montant-payeLigne(ligne))));reste=arrondi(reste-part);return part>0?[{ligne,part}]:[];});}

/** Dépense existante la plus proche d’un nom : même nom, sinon même catégorie. Proposée, jamais imposée. */
export function depenseProche<T extends {libelle:string;categorie?:string}>(nom:string,titre:string,connues:T[]):T|undefined{
 const k=normaliserSaisie(nom),t=normaliserSaisie(titre);if(k.length<3)return;
 const l=connues.filter(c=>normaliserSaisie(c.libelle)!==t),n=(c:T)=>normaliserSaisie(c.libelle);
 const meme=l.find(c=>n(c)===k)||l.find(c=>n(c).startsWith(k)||n(c).split(' ').includes(k));if(meme)return meme;
 return l.find(c=>{const cat=normaliserSaisie(c.categorie||'');return !!cat&&cat!=='non classe'&&(cat===k||cat.startsWith(k));});
}
/** Prévision ouverte ce jour-là pour une dépense liée ; sans elle, le lien sert seulement à retrouver la ligne. */
export function sourceLien(root:AppStore,contexte:string,libelle:string,dateISO:string):ReferenceEcheance|undefined{const k=normaliserSaisie(libelle);return operationsRapides(root,contexte,dateISO,'sortie').find(r=>r.source&&normaliserSaisie(r.libelle)===k)?.source;}

interface OperationListe {id:string;montant:number;dateISO:string;active:boolean;source?:ReferenceEcheance;libelle:string;liaisons?:LiaisonPaiement[];correctionDe?:string;soldee:boolean;avance:boolean}
function lireOperation(root:AppStore,contexte:string,id:string):OperationListe|undefined{
 if(contexte==='personnel'){const v=root.validations.find(v=>v.id===id&&!v.programmeId);return v&&{id,montant:v.montantReel,dateISO:v.date,active:!v.annulePar&&!v.annulationDe,libelle:v.libelle,liaisons:v.liaisons,correctionDe:v.correctionDe,source:v.typeSource&&v.occurrenceISO?{type:v.typeSource,id:v.typeSource==='charge'?v.chargeId:v.chargeId.slice(v.typeSource.length+1),dateISO:v.occurrenceISO}:undefined,soldee:root.suiviFinancier.decisions.some(d=>d.id===id&&!d.annulePar&&d.type==='soldee'),avance:(v.affectations||[]).filter(a=>!a.lien).length>1};}
 const o=root.programmes.operations.find(o=>o.id===id&&o.programmeId===contexte);return o&&{id,montant:o.montant,dateISO:o.dateISO,active:!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===id),libelle:o.libelle,liaisons:o.liaisons,correctionDe:o.correctionDe,soldee:!!o.soldeOccurrence,avance:!!o.avancerSurplus,source:o.ligneId?{type:'charge',id:o.ligneId,dateISO:o.occurrenceISO||o.dateISO}:undefined};
}
const memeSource=(a?:ReferenceEcheance,b?:ReferenceEcheance)=>a?.id===b?.id&&a?.dateISO===b?.dateISO;
const cleListe=(l:Pick<ListeDepense,'contexte'|'id'>)=>l.contexte+'|'+l.id;
/** Liste d’une opération effectuée ou d’une prévision. */
export function trouverListe(root:AppStore,contexte:string,cible:{operationId?:string;source?:ReferenceEcheance;posteId?:string}):ListeDepense|undefined{
 const l=Object.values(root.listesDepenses||{}).filter(l=>l.contexte===contexte);
 return (cible.operationId?l.find(l=>l.lignes.some(x=>x.versements.some(v=>v.operationId===cible.operationId))):undefined)||(cible.source?l.find(l=>l.source&&(l.creee||l.pointage)&&(memeSource(l.source,cible.source)||memeSource(sourceActuelle(root,contexte,l.source),cible.source))):undefined)||(cible.posteId?l.find(l=>l.creee&&(l.source?.id===cible.posteId||sourceActuelle(root,contexte,l.source)?.id===cible.posteId)):undefined);
}
/** Une ancienne opération détaillée se lit comme une liste, sans être réécrite. */
export function listeDepuisDetails(root:AppStore,contexte:string,operationId:string):ListeDepense|undefined{
 const d=root.detailsOperations?.[contexte+'|'+operationId],o=lireOperation(root,contexte,operationId);if(!d?.details.length||!o?.active)return;
 const versement=(montant:number):VersementLigne[]=>[{operationId,dateISO:o.dateISO,dateHeure:root.journal.find(j=>j.id===operationId)?.dateHeure||o.dateISO+'T12:00:00',montant}];
 const lignes:LigneListe[]=d.details.map(x=>({id:x.id,libelle:x.libelle,quantite:1,prix:x.montant,montant:x.montant,categorie:x.categorie,versements:versement(x.montant)})),reste=arrondi(o.montant-totalLignes(lignes));
 if(reste<0)return;if(reste)lignes.push({id:'non-detaille',libelle:'Non détaillé',quantite:1,prix:reste,montant:reste,nonDetaille:true,versements:versement(reste)});
 return{id:'liste-'+operationId,contexte,titre:o.libelle,dateISO:o.dateISO,categorie:d.categorie,lignes,pointage:false,source:o.source,origine:d.origine};
}
export const listeOuDetails=(root:AppStore,contexte:string,cible:Parameters<typeof trouverListe>[2])=>trouverListe(root,contexte,cible)||(cible.operationId?listeDepuisDetails(root,contexte,cible.operationId):undefined);

/** Le total ne descend jamais sous ce qui est déjà payé ; la part sans détail garde le budget choisi. */
export function completerNonDetaille(lignes:LigneListe[],total:number):LigneListe[]{
 const l=lignes.filter(x=>!x.nonDetaille),nd=lignes.find(x=>x.nonDetaille),m=arrondi(total-totalLignes(l));
 return m>0?[...l,{id:'non-detaille',libelle:'Non détaillé',quantite:1,versements:[],...nd,prix:m,montant:m,nonDetaille:true}]:nd&&payeLigne(nd)>0?[...l,{...nd,prix:payeLigne(nd),montant:payeLigne(nd)}]:l;
}
/** Porte le payé d’une ligne à `cible`. L’ajout va sur l’opération du jour ; un retrait reprend le paiement le plus récent. */
export function payerLigne(l:LigneListe,cible:number,operationId:string,dateISO:string,now:string):LigneListe{
 const but=arrondi(Math.max(0,Math.min(l.montant,cible))),avant=payeLigne(l);let d=arrondi(but-avant);if(!d)return l;
 const versements=l.versements.map(v=>({...v})),historique=[...(l.historique||[]),{dateHeure:now,montant:d}];
 if(d>0){const v=versements.find(v=>v.operationId===operationId);if(v){v.montant=arrondi(v.montant+d);v.dateHeure=now;}else versements.push({operationId,dateISO,dateHeure:now,montant:d});}
 else for(let i=versements.length-1;i>=0&&d<0;i--){const z=Math.min(versements[i].montant,-d);versements[i].montant=arrondi(versements[i].montant-z);d=arrondi(d+z);}
 return{...l,versements:versements.filter(v=>v.montant>0),historique};
}
/** Opération de la liste pour ce jour, ou nouvelle référence. */
export const operationDuJour=(root:AppStore,l:ListeDepense,dateISO:string,nouvelle:string)=>cles(l).find(id=>{if(l.enCours?.includes(id))return false;const o=lireOperation(root,l.contexte,id);return o?.active&&o.dateISO===dateISO;})||nouvelle;

function liaisonsPour(l:ListeDepense,operationId:string):LiaisonPaiement[]{
 const m=new Map<string,LiaisonPaiement>();
 for(const x of l.lignes){const s=x.lien?.source,n=arrondi(x.versements.filter(v=>v.operationId===operationId).reduce((n,v)=>n+v.montant,0));if(!s||!n||memeSource(s,l.source))continue;const k=cleEcheance(s),a=m.get(k);m.set(k,{source:s,montant:arrondi((a?.montant||0)+n),...(l.creee?{apart:true}:{})});}
 return [...m.values()];
}
const memesLiaisons=(a:LiaisonPaiement[]|undefined,b:LiaisonPaiement[])=>{const f=(l:LiaisonPaiement[])=>JSON.stringify(l.map(x=>[cleEcheance(x.source),x.montant,!!x.apart]));return f(a||[])===f(b);};
/** Prévision que la liste règle maintenant : elle suit un report ou une nouvelle date ; retirée du plan, elle n’existe plus. */
export function sourceActuelle(root:AppStore,contexte:string,s?:ReferenceEcheance):ReferenceEcheance|undefined{
 if(!s)return;
 if(contexte!=='personnel'){const l=root.programmes.lignes.find(x=>x.id===s.id&&x.programmeId===contexte&&!x.annulee);return l&&(l.frequence==='Ponctuel'&&l.dateISO?{...s,dateISO:l.dateISO.slice(0,10)}:s);}
 let x=s;
 for(let n=0;n<40;n++){const d=[...root.suiviFinancier.decisions].reverse().find(d=>!d.annulePar&&d.type==='reportee'&&cleEcheance(d.source)===cleEcheance(x));if(!d)break;
  const report=root.charges.find(c=>c.id==='report-'+d.id),dette=root.engagements.find(e=>e.id==='engagement-'+d.id);
  if(report?.dateSpecifique)x={type:'charge',id:report.id,dateISO:report.dateSpecifique.slice(0,10)};else if(dette&&dateEngagement(root,dette))x={type:'engagement',id:dette.id,dateISO:dateEngagement(root,dette)!.slice(0,10)};else break;}
 if(x.type==='besoin'){const b=root.besoins.find(b=>b.id===x.id);return b&&(b.datePrevue?{...x,dateISO:b.datePrevue.slice(0,10)}:x);}
 if(x.type==='engagement'){const e=root.engagements.find(e=>e.id===x.id);return e&&(!e.echelonne&&dateEngagement(root,e)?{...x,dateISO:dateEngagement(root,e)!.slice(0,10)}:x);}
 const c=root.charges.find(c=>c.id===x.id);if(!c)return;if(c.budget||configurationChargePourDate(root,x.id,x.dateISO)?.budget)return x;
 if(c.periode==='Ponctuel'&&!c.echelonne&&c.dateSpecifique)return{...x,dateISO:c.dateSpecifique.slice(0,10)};
 const cfg=configurationChargePourDate(root,x.id,x.dateISO)!;return(cfg.echelonne?cfg.echeances?.some(e=>e.date.slice(0,10)===x.dateISO):chargeEstApplicableLeJour(cfg,dateLocale(x.dateISO)))?x:undefined;
}
const details=(l:LigneListe[],montant:(x:LigneListe)=>number):DetailsOperation['details']=>l.filter(x=>!x.nonDetaille&&montant(x)>0).map(x=>({id:x.id,libelle:x.libelle,montant:montant(x),categorie:x.categorie,...(x.lien?{lien:x.lien.libelle}:{})}));
function ecrireDetails(root:AppStore,l:ListeDepense):AppStore{
 const d={...root.detailsOperations},poser=(operationId:string,ds:DetailsOperation['details'])=>{const k=l.contexte+'|'+operationId;d[k]={categorie:l.categorie,origine:l.origine||'liste',...d[k],contexte:l.contexte,operationId,details:ds};};
 for(const id of cles(l))poser(id,details(l.lignes,x=>arrondi(x.versements.filter(v=>v.operationId===id).reduce((n,v)=>n+v.montant,0))));
 if(l.creee&&l.source)poser(l.source.id,details(l.lignes,x=>x.montant));
 return{...root,detailsOperations:d};
}
/** Part de la liste portée par sa propre prévision. */
const montantPrevision=(l:ListeDepense)=>arrondi(l.lignes.reduce((n,x)=>n+(x.lien?.source&&!memeSource(x.lien.source,l.source)?0:x.montant),0));

const instantane=(l:LigneListe[]):LigneInstantane[]=>l.map(x=>({id:x.id,libelle:x.libelle,montant:x.montant}));
/** Garde la liste de départ et note chaque nouvelle validation ; rien n’est ajouté à une liste enregistrée en une fois. */
function tracer(l:ListeDepense,avant:ListeDepense|undefined,now:string):ListeDepense{
 if(!l.pointage)return l;
 const depart=l.depart||avant?.depart||instantane(avant?.pointage?avant.lignes:l.lignes),connues=new Set(avant?cles(avant).filter(op=>!avant.enCours?.includes(op)):[]);
 const actives=cles(l),enCours=(l.enCours||[]).filter(op=>actives.includes(op)),gardees=(l.executions||[]).filter(e=>actives.includes(e.operationId));
 const nouvelles=actives.filter(op=>!enCours.includes(op)&&!connues.has(op)&&!gardees.some(e=>e.operationId===op)).map(operationId=>({operationId,dateHeure:l.lignes.flatMap(x=>x.versements).find(v=>v.operationId===operationId)?.dateHeure||now,reste:avancementListe(l).reste,lignes:instantane(l.lignes)}));
 return{...l,depart,enCours:enCours.length?enCours:undefined,executions:[...gardees,...nouvelles].sort((a,b)=>a.dateHeure.localeCompare(b.dateHeure))};
}
const absentes=(a:LigneInstantane[],b:LigneInstantane[])=>{const ids=new Set(b.map(x=>x.id));return a.filter(x=>!ids.has(x.id));};
/** Ce qu’une validation a fait : lignes payées, ajouts et retraits depuis la précédente, reste. */
export function detailExecution(l:ListeDepense,operationId:string){
 const versements=l.lignes.flatMap(x=>x.versements.filter(v=>v.operationId===operationId));
 const effectue=l.lignes.flatMap(x=>{const n=arrondi(x.versements.reduce((n,v)=>n+(v.operationId===operationId?v.montant:0),0));return n>0?[{id:x.id,libelle:x.libelle,montant:n}]:[];});
 const corrections=(l.corrections||[]).filter(c=>c.operationId===operationId),commun={effectue,total:totalLignes(effectue),corrections};
 if(l.enCours?.includes(operationId)){const dernier=l.enCours[l.enCours.length-1]===operationId,c=dernier?changementsRecents(l):{ajoutes:[],retires:[]};
  return{...commun,enCours:true,dateHeure:versements.map(v=>v.dateHeure).sort().pop(),reste:avancementListe(l).reste as number|undefined,...c};}
 const liste=l.executions||[],i=liste.findIndex(e=>e.operationId===operationId),trace=i<0?undefined:liste[i],base=i>0?liste[i-1].lignes:l.depart;
 return{...commun,enCours:false,dateHeure:trace?.dateHeure,reste:trace?.reste,ajoutes:trace&&base?absentes(trace.lignes,base):[],retires:trace&&base?absentes(base,trace.lignes):[]};
}
/** Opération « en cours » du jour, ou nouvelle référence : une seule ligne temporaire par jour et par liste. */
export const operationEnCours=(root:AppStore,l:ListeDepense,dateISO:string,nouvelle:string)=>(l.enCours||[]).find(id=>{const o=lireOperation(root,l.contexte,id);return o?.active&&o.dateISO===dateISO;})||nouvelle;
/** Enregistrer : porte le payé demandé pour chaque ligne sur l’opération en cours, sans rien figer. */
export function enregistrerPaiements(l:ListeDepense,cibles:(x:LigneListe)=>number,operationId:string,dateISO:string,now=new Date().toISOString()):ListeDepense{
 const lignes=l.lignes.map(x=>payerLigne(x,cibles(x),operationId,dateISO,now)),utilisee=lignes.some(x=>x.versements.some(v=>v.operationId===operationId));
 const enCours=[...(l.enCours||[]).filter(id=>id!==operationId),...(utilisee?[operationId]:[])];
 return{...l,lignes,enCours:enCours.length?enCours:undefined};
}
/** Décocher avant validation : seul le paiement enregistré de cette ligne est repris. */
export function decocherLigne(l:ListeDepense,id:string,now=new Date().toISOString()):ListeDepense{
 return{...l,lignes:l.lignes.map(x=>{if(x.id!==id)return x;const garde=x.versements.filter(v=>!l.enCours?.includes(v.operationId)),n=arrondi(payeLigne(x)-garde.reduce((n,v)=>n+v.montant,0));return n?{...x,versements:garde,historique:[...(x.historique||[]),{dateHeure:now,montant:-n}]}:x;})};
}
/** Valider : ce qui est enregistré devient définitif. */
export const validerListe=(l:ListeDepense):ListeDepense=>({...l,enCours:undefined});
/** Une ligne dont une part est validée ne se décoche plus : elle se corrige. */
export const ligneValidee=(l:ListeDepense,x:LigneListe)=>x.versements.some(v=>!l.enCours?.includes(v.operationId));
export const montantEnCours=(l:ListeDepense)=>arrondi(l.lignes.reduce((n,x)=>n+x.versements.reduce((n,v)=>n+(l.enCours?.includes(v.operationId)?v.montant:0),0),0));
/** Corriger une ligne validée : la date et l’heure restent, seule la différence change. */
export function corrigerLigneValidee(l:ListeDepense,id:string,c:{libelle:string;quantite:number;prix:number;montant:number;paye:number;info?:string},now=new Date().toISOString()):ListeDepense{
 const x=l.lignes.find(x=>x.id===id);if(!x)throw Error('Ligne introuvable.');
 if(!c.libelle.trim()||!(c.montant>0)||!(c.paye>=0))throw Error('Donnez un nom et un montant positif.');
 const ancien=payeLigne(x),paye=arrondi(Math.min(c.paye,c.montant)),montant=l.clotureeLe&&paye>0?paye:arrondi(c.montant),op=x.versements[x.versements.length-1]?.operationId;
 let d=arrondi(paye-ancien);const versements=x.versements.map(v=>({...v}));
 if(d>0){const v=versements[versements.length-1];if(!v)throw Error('Cette ligne n’a pas encore de paiement.');v.montant=arrondi(v.montant+d);}
 else for(let i=versements.length-1;i>=0&&d<0;i--){const z=Math.min(versements[i].montant,-d);versements[i].montant=arrondi(versements[i].montant-z);d=arrondi(d+z);}
 const retiree=!!l.clotureeLe&&!paye;
 const ligne:LigneListe={...x,libelle:c.libelle.trim(),info:c.info,...(montant!==x.montant||c.quantite!==x.quantite||c.prix!==x.prix?(montant!==c.montant?{quantite:1,prix:montant}:{quantite:c.quantite,prix:c.prix}):{}),montant,versements:versements.filter(v=>v.montant>0),historique:paye===ancien?x.historique:[...(x.historique||[]),{dateHeure:now,montant:arrondi(paye-ancien)}]};
 if(retiree&&l.lignes.length<2)throw Error('Une liste garde au moins une ligne. Annulez plutôt l’exécution.');
 const depuis=l.executions?.find(e=>e.operationId===op)?.dateHeure,ecart=arrondi((retiree?0:montant-paye)-(x.montant-ancien));
 return{...l,lignes:retiree?l.lignes.filter(y=>y!==x):l.lignes.map(y=>y===x?ligne:y),
  ...(retiree?{soldees:[...(l.soldees||[]),{id:x.id,libelle:x.libelle,montant:x.montant}]}:{}),
  ...(depuis&&ecart?{executions:l.executions!.map(e=>e.dateHeure>=depuis?{...e,reste:arrondi(Math.max(0,e.reste+ecart))}:e)}:{}),
  ...(op&&paye!==ancien?{corrections:[...(l.corrections||[]),{dateHeure:now,operationId:op,libelle:ligne.libelle,avant:ancien,apres:paye}]}:{})};
}
/** Ajouts et retraits pas encore payés depuis la dernière validation. */
export function changementsRecents(l:ListeDepense){
 const base=l.executions?.length?l.executions[l.executions.length-1].lignes:l.depart,actuel=instantane(l.lignes);
 return{ajoutes:base?absentes(actuel,base):[],retires:base?absentes(base,actuel):[]};
}
/** Écarts par rapport à la liste de départ. Une ligne ajoutée puis retirée sans validation entre les deux ne compte pas. */
export function bilanListe(l:ListeDepense){
 const depart=l.depart||instantane(l.lignes),actuel=instantane(l.lignes),vues=new Map<string,LigneInstantane>();
 for(const e of l.executions||[])for(const x of e.lignes)vues.set(x.id,x);
 for(const x of actuel)vues.set(x.id,x);
 const soldees=l.soldees||[],reportees=soldees.filter(x=>x.dateISO),laisse=(id:string)=>soldees.find(x=>x.id===id);
 const ajoutes=absentes([...vues.values()],depart);
 const retires=[...absentes(absentes([...depart,...ajoutes],actuel),soldees),...soldees.filter(x=>!x.dateISO)];
 const prix=actuel.flatMap(x=>{const d=depart.find(y=>y.id===x.id),n=d?arrondi(x.montant+(laisse(x.id)?.montant||0)-d.montant):0;return n?[{id:x.id,libelle:x.libelle,montant:n}]:[];});
 const total=totalListe(l),initial=totalLignes(depart),paye=payeListe(l);
 return{depart:initial,prevu:total,paye,reste:arrondi(total-paye),ecart:arrondi(total-initial),ajoutes,retires,prix,reportees,executions:cles(l).length};
}
/** Annuler une validation : seules ses parts payées sont reprises. */
export function annulerExecution(l:ListeDepense,operationId:string,now=new Date().toISOString()):ListeDepense{
 return{...l,lignes:l.lignes.map(x=>{const n=arrondi(x.versements.reduce((n,v)=>n+(v.operationId===operationId?v.montant:0),0));return n?{...x,versements:x.versements.filter(v=>v.operationId!==operationId),historique:[...(x.historique||[]),{dateHeure:now,montant:-n}]}:x;})};
}
/** On clôture une liste qui porte sa propre prévision et dont une partie est payée. */
export const peutCloturer=(l:ListeDepense)=>l.pointage&&!l.clotureeLe&&(!!l.creee||!l.source)&&payeListe(l)>0&&payeListe(l)<totalListe(l);
/** Clôture : les lignes restantes sont retirées, ou reportées dans une nouvelle liste à la date choisie. */
export function cloturerListe(root:AppStore,ouverte:ListeDepense,id:string,reportISO?:string,now=new Date().toISOString()):Partial<AppStore>{
 const l=validerListe(ouverte);
 if(!peutCloturer(l))throw Error('Cette liste ne peut pas être clôturée.');
 if(reportISO&&reportISO<jourISO(new Date(now)))throw Error('Choisissez aujourd’hui ou une date à venir.');
 const restantes=l.lignes.filter(x=>payeLigne(x)<x.montant),reste=(x:LigneListe)=>arrondi(x.montant-payeLigne(x));
 const gardees=l.lignes.flatMap(x=>{const paye=payeLigne(x);return paye>=x.montant?[x]:paye>0?[{...x,quantite:1,prix:paye,montant:paye}]:[];});
 const close:ListeDepense={...l,lignes:gardees,clotureeLe:now,soldees:restantes.map(x=>({id:x.id,libelle:x.libelle,montant:reste(x),...(reportISO?{dateISO:reportISO}:{})}))};
 let vue={...root,...ecrireListe(root,close,id,now)};
 if(reportISO){const suite:ListeDepense={id:l.id+'-report-'+id,contexte:l.contexte,titre:l.titre,dateISO:reportISO,categorie:l.categorie,compteId:l.compteId,origine:l.origine,pointage:true,lignes:restantes.map(x=>{const partiel=payeLigne(x)>0;return{...x,id:x.id+'-r',quantite:partiel?1:x.quantite,prix:partiel?reste(x):x.prix,montant:reste(x),lien:x.lien&&{libelle:x.lien.libelle},versements:[],historique:undefined};})};
  vue={...vue,...ecrireListe(vue,suite,id+'-report',now)};}
 const patch:Partial<AppStore>={};for(const k of Object.keys(vue) as (keyof AppStore)[])if(vue[k]!==root[k]&&typeof vue[k]!=='function')(patch as Record<string,unknown>)[k]=vue[k];
 return patch;
}

/** Écrit la liste et met chaque opération, le solde et le plan en accord avec elle. Tout réussit, ou rien n’est écrit. */
export function ecrireListe(root:AppStore,liste:ListeDepense,id:string,now=new Date().toISOString(),suite=false):Partial<AppStore>{
 if(!liste.lignes.length||liste.lignes.length>200)throw Error('Une liste contient de 1 à 200 lignes.');
 for(const l of liste.lignes)if(!l.libelle.trim()||!Number.isFinite(l.montant)||l.montant<=0||l.montant>1e12)throw Error('Donnez un nom et un montant positif à chaque ligne.');
 const ctx=liste.contexte,mini=ctx!=='personnel',avant=root.listesDepenses?.[cleListe(liste)],today=jourISO(new Date(now)),p=mini?root.programmes.items.find(p=>p.id===ctx):undefined;if(mini&&!p)throw Error('Mini F4 introuvable.');
 const actuelle=sourceActuelle(root,ctx,liste.source);
 let vue=root,l:ListeDepense={...liste,source:actuelle,creee:actuelle?liste.creee:undefined,compteId:!liste.compteId||root.comptabilite?.comptes.some(c=>c.id===liste.compteId&&c.nature==='gestion'&&c.inclus)?liste.compteId:undefined,lignes:liste.lignes.map(x=>x.lien&&!x.lien.source?{...x,lien:{...x.lien,source:sourceLien(root,ctx,x.lien.libelle,liste.dateISO)}}:x)};
 const appliquer=(p:object)=>{vue={...vue,...p};},projet=()=>vue.programmes.items.find(p=>p.id===ctx)!;
 const enveloppe=(s?:ReferenceEcheance)=>!mini&&s?.type==='charge'&&!!configurationChargePourDate(root,s.id,s.dateISO)?.budget;
 const resteDu=(r:AppStore,s:ReferenceEcheance)=>mini?occurrencesProgramme(r.programmes,r.programmes.items.find(p=>p.id===ctx)!).find(x=>x.ligne.id===s.id&&x.dateISO===s.dateISO)?.reste||0:resteSource(r,s,today);
 // Ce qui reste à payer appartient au plan : sans prévision d’origine, la liste crée la sienne.
 let creation:string|undefined;
 if(l.pointage&&!l.source&&avancementListe(l).reste>0){
  const dateISO=l.dateISO<today?today:l.dateISO,propre={...l,creee:true,source:{type:(mini?'charge':rangementPonctuel(l.titre)) as ReferenceEcheance['type'],id:l.id+'-prevue-'+id,dateISO:mini&&dateISO>p!.finISO?p!.finISO:dateISO}};
  // Toutes les lignes sont déjà prévues ailleurs : aucune prévision en double.
  if(montantPrevision(propre)>0){l=propre;creation=propre.source.id;}
 }
 const complet=avancementListe(l).reste<=0,ids=[...new Set([...(avant?cles(avant):[]),...cles(l)])].filter(op=>!l.figees?.includes(op)),titreSuivi=!mini;
 const cibles=ids.map((op,i)=>{
  const o=lireOperation(root,ctx,op),montant=arrondi(l.lignes.reduce((n,x)=>n+x.versements.filter(v=>v.operationId===op).reduce((n,v)=>n+v.montant,0),0)),liaisons=liaisonsPour(l,op),dateISO=l.lignes.flatMap(x=>x.versements).find(v=>v.operationId===op)?.dateISO||today;
  if(!o)return{op,i,o,montant,liaisons,dateISO,change:montant>0,source:enveloppe(l.source)?{...l.source!,dateISO}:l.source};
  const valable=!!o.source&&memeSource(sourceActuelle(root,ctx,o.source),o.source),reprise=!o.source&&!!l.source&&(!!creation||resteDu(root,l.source)>0);
  const change=o.montant!==montant||!memesLiaisons(o.liaisons,liaisons)||reprise||titreSuivi&&o.libelle!==l.titre||l.solder!==undefined&&!complet&&o.soldee;
  return{op,i,o,montant,liaisons,dateISO,change,source:!change||valable?o.source:l.source};
 });
 for(const c of cibles)if(c.o&&!c.o.active&&(c.montant||c.o.montant&&!avant))throw Error('Une opération de cette liste a été annulée. Rouvrez la liste.');
 if(l.creee&&l.source){
  // La prévision née de la liste suit son total ; ce que d’autres prévisions portent déjà n’y revient pas.
  const s=l.source,ailleurs=arrondi(cibles.filter(c=>c.o?.active&&c.source&&!memeSource(c.source,s)).reduce((n,c)=>n+c.montant-c.liaisons.reduce((n,x)=>n+(x.apart?x.montant:0),0),0)),montant=arrondi(montantPrevision(l)-ailleurs);
  if(montant<=0&&!ailleurs)throw Error('Toutes les lignes sont liées à d’autres dépenses déjà prévues. Gardez au moins une ligne propre à cette liste.');
  if(montant>0){
   if(creation){
    if(mini){const configuration={id:creation,libelle:l.titre,montant,periode:'Ponctuel',type:'Variable',dateSpecifique:s.dateISO,dateEffet:s.dateISO,planification:{etat:'a_integrer'}} as never;appliquer(appliquerCommandeProgramme(vue,{id:creation,programmeId:ctx,now,type:'ligne',ligne:{...ligneDepuisF4(p!,rangementPonctuel(l.titre),configuration),planification:{etat:'a_integrer'}}}));}
    else appliquer(appliquerCommandeFinanciere(vue,{id:creation,now,type:'planifier',nature:'sortie',libelle:l.titre,montant,dateISO:s.dateISO,compteId:l.compteId,rangement:s.type==='besoin'?'besoin':'engagement',categorie:l.categorie}));
   }else vue=reviserPrevision(vue,mini,s,montant);
  }else if(creation){l={...l,source:undefined,creee:undefined};}
  else if(!mini&&resteDu(vue,s)>0){
   // Tout est déjà payé ailleurs (avant un report, par exemple) : le reste retiré de la liste quitte aussi le plan, sans compter comme une économie.
   const c=s.type==='charge'?vue.charges.find(c=>c.id===s.id):undefined;
   const du=s.type==='engagement'?vue.engagements.find(x=>x.id===s.id):s.type==='besoin'?vue.besoins.find(x=>x.id===s.id):undefined;
   if(du&&arrondi((du.montantInitial??du.montant)-du.montant)<=0){appliquer({engagements:vue.engagements.filter(x=>x!==du),besoins:vue.besoins.filter(x=>x!==du)});l={...l,source:undefined,creee:undefined};}
   else if(du)vue=reviserPrevision(vue,mini,s,0);
   else if(c&&arrondi((c.avances||[]).reduce((n,a)=>n+a.montant,0))<=0){appliquer({charges:vue.charges.filter(x=>x.id!==c.id),journal:[...vue.journal,{id:id+'-retrait-prevision',dateHeure:now,typeObjet:'charge',libelle:c.libelle,ancienneValeur:c,differenceEstimee:0,commentaire:'Lignes retirées de la liste : la prévision correspondante est retirée.'}]});l={...l,source:undefined,creee:undefined};}
  }
 }
 // Les retraits d’abord : une prévision libérée peut être réglée par l’opération suivante.
 const ordre=[...cibles].sort((a,b)=>(a.montant-(a.o?.montant||0))-(b.montant-(b.o?.montant||0)));
 for(const c of ordre){
  const solder=!!l.solder&&complet&&c===ordre[ordre.length-1];
  if(!c.o){if(!c.montant)continue;
   const du=c.source&&resteDu(vue,c.source)>0?c.source:undefined;
   if(mini){const x=du&&occurrencesProgramme(vue.programmes,projet()).find(x=>x.ligne.id===du.id&&x.dateISO===du.dateISO);appliquer(appliquerCommandeProgramme(vue,{id:c.op,programmeId:ctx,now,type:'operation',operation:{nature:'depense',compte:vue.programmes.lignes.find(x=>x.id===(du||l.source)?.id)?.payeur||'programme',libelle:l.titre,montant:c.montant,dateISO:c.dateISO,ligneId:x?.ligne.id,occurrenceISO:x?.dateISO,soldeOccurrence:solder&&!!x,imprevuOrigine:!x,liaisons:c.liaisons}}));}
   else appliquer(appliquerCommandeFinanciere(vue,{id:c.op,now,type:'payer',libelle:l.titre,montant:c.montant,dateISO:c.dateISO,source:du,liaisons:c.liaisons,soldeOccurrence:solder&&!!du,compteId:l.compteId}));
   continue;}
  if(!c.o.active||!c.change&&!(solder&&!c.o.soldee&&c.source))continue;
  const changement={id:id+'-'+c.i,now,montant:c.montant,liaisons:c.liaisons,libelle:l.titre,...(l.solder===undefined?{}:{soldeOccurrence:solder})};
  appliquer(mini?ajusterOperationMini(vue,{...changement,programmeId:ctx,operationId:c.op,ligneId:c.source?.id,occurrenceISO:c.source?.dateISO}):ajusterPaiement(vue,{...changement,paiementId:c.op,source:c.source}));
 }
 // Une prévision relevée après coup reprend la part des paiements qui la dépassaient.
 if(!mini&&l.creee&&l.source){const s=l.source;cibles.forEach(({op,source},i)=>{
  const v=vue.validations.find(v=>v.id===op&&!v.annulePar&&!v.annulationDe),o=lireOperation(vue,ctx,op);if(!v||!o||!memeSource(source,s)||resteDu(vue,s)<=0)return;
  const propre=o.montant-(o.liaisons||[]).reduce((n,x)=>n+(x.apart?x.montant:0),0),affecte=(v.affectations||[]).reduce((n,a)=>n+(!a.lien&&memeSource(a.source,s)?a.montant:0),0);
  if(arrondi(propre-affecte)>0)appliquer(ajusterPaiement(vue,{id:id+'-r'+i,now,paiementId:op,montant:o.montant,source:s,liaisons:o.liaisons,libelle:o.libelle}));
 });}
 l=tracer(l,avant,now);
 vue=ecrireDetails({...vue,listesDepenses:{...vue.listesDepenses,[cleListe(l)]:l}},l);
 const patch:Partial<AppStore>={};for(const k of ['soldeActuel','charges','entrees','engagements','besoins','validations','reglements','imprevus','journal','suiviFinancier','programmes','detailsOperations','comptabilite','listesDepenses'] as const)if(vue[k]!==root[k])(patch as Record<string,unknown>)[k]=vue[k];
 if(!patch.journal&&!suite)patch.journal=[...root.journal,{id,dateHeure:now,typeObjet:'validation',libelle:'Liste · '+l.titre,nouvelleValeur:{contexte:ctx,listeId:l.id,lignes:l.lignes.length,total:totalListe(l)},differenceEstimee:0,commentaire:'Lignes de la liste mises à jour.'}];
 return patch;
}
/** Nouveau montant prévu, y compris pour les paiements partiels qui gardaient l’ancien comme référence. */
function reviserPrevision(root:AppStore,mini:boolean,s:ReferenceEcheance,montant:number):AppStore{
 type Q=AppStore['validations'][number]['qualificationInitiale'];
 const vise=(a:{source:ReferenceEcheance;plafond:number})=>memeSource(a.source,s)&&a.plafond!==montant,q=(x:Q):Q=>x?.affectations.some(vise)?{...x,affectations:x.affectations.map(a=>vise(a)?{...a,plafond:montant}:a)}:x;
 const suivre=<T extends {qualificationInitiale?:Q;qualificationCourante?:Q}>(l:T[]):T[]=>l.some(v=>v.qualificationInitiale?.affectations.some(vise)||v.qualificationCourante?.affectations.some(vise))?l.map(v=>({...v,...(v.qualificationInitiale?{qualificationInitiale:q(v.qualificationInitiale)}:{}),...(v.qualificationCourante?{qualificationCourante:q(v.qualificationCourante)}:{})})):l;
 const r={...root,validations:suivre(root.validations)};
 // Une prévision gardée comme engagement : son reste suit le nouveau total, ce qui est déjà payé ne change pas.
 if(!mini&&s.type==='engagement')return{...r,engagements:r.engagements.map(e=>{if(e.id!==s.id)return e;const paye=arrondi((e.montantInitial??e.montant)-e.montant),reste=arrondi(Math.max(0,montant-paye));return{...e,montantInitial:montant,montant:reste,...(reste&&(e as {realise?:boolean}).realise?{realise:false}:{})};})};
 if(!mini&&s.type==='besoin')return{...r,besoins:r.besoins.map(b=>{if(b.id!==s.id)return b;const paye=arrondi((b.montantInitial??b.montant)-b.montant),reste=arrondi(Math.max(0,montant-paye));return{...b,montantInitial:montant,montant:reste,...(reste&&(b as {realise?:boolean}).realise?{realise:false}:{})};})};
 if(mini){const lignes=r.programmes.lignes,operations=suivre(r.programmes.operations);return lignes.find(x=>x.id===s.id)?.montant===montant&&operations===r.programmes.operations?r:{...r,programmes:{...r.programmes,operations,lignes:lignes.map(x=>x.id===s.id?{...x,montant,configuration:x.configuration?{...x.configuration,montant}:x.configuration}:x)}};}
 return r.charges.find(c=>c.id===s.id)?.montant===montant?r:{...r,charges:r.charges.map(c=>c.id===s.id?{...c,montant}:c)};
}
/** Une opération que Saisir vient d’enregistrer reçoit le détail de ses lignes. */
export function attacherListe(root:AppStore,contexte:string,operationId:string,b:BrouillonListe,options:{categorie?:string;compteId?:string;now?:string}={}):Partial<AppStore>{
 const now=options.now||new Date().toISOString(),base=(lignes:LigneListe[]):Omit<ListeDepense,'dateISO'|'pointage'>=>({id:'liste-'+operationId,contexte,titre:b.titre.trim(),categorie:options.categorie,compteId:options.compteId,origine:b.origine||'liste',lignes}),lignes:LigneListe[]=b.lignes.map(({horsPlan:_,...x})=>({...x,versements:[]}));
 const o=lireOperation(root,contexte,operationId);
 if(o?.active){const l=completerNonDetaille(lignes,o.montant).map(x=>payerLigne(x,x.montant,operationId,o.dateISO,now));if(totalLignes(l)!==o.montant)throw Error('Le total de la liste ne correspond plus au montant enregistré.');return ecrireListe(root,{...base(l),titre:o.libelle,dateISO:o.dateISO,pointage:false,source:o.source,...(o.soldee?{solder:true}:{})},'liste-'+operationId+'-lignes',now);}
 const sorte:ReferenceEcheance['type']=contexte==='personnel'&&root.besoins.some(b=>b.id===operationId)?'besoin':contexte==='personnel'&&root.engagements.some(e=>e.id===operationId)?'engagement':'charge';
 const prevue:any=contexte==='personnel'?[...root.charges,...root.engagements,...root.besoins].find(c=>c.id===operationId):root.programmes.lignes.find(x=>x.id===operationId&&x.programmeId===contexte);if(!prevue)throw Error('Opération introuvable pour cette liste.');
 const dateISO=(prevue.dateSpecifique||prevue.datePrevue||prevue.datePrevueRemb||prevue.dateISO)?.slice(0,10)||jourISO();
 return ecrireListe(root,{...base(completerNonDetaille(lignes,prevue.montant)),titre:prevue.libelle,dateISO,pointage:true,creee:true,source:{type:sorte,id:operationId,dateISO}},'liste-'+operationId+'-lignes',now);
}
/** Suit ce qui change hors de la liste : correction, annulation ou paiement ordinaire de la même dépense. */
export function suivreListes(avant:AppStore,root:AppStore):Partial<AppStore>{
 if(!root.listesDepenses||!Object.keys(root.listesDepenses).length)return {};
 let vue=root;const now=new Date().toISOString();
 for(const [cle,l] of Object.entries(root.listesDepenses)){
  const ctx=l.contexte,mini=ctx!=='personnel',ops=mini?root.programmes.operations:root.validations,anciennes=mini?avant.programmes.operations:avant.validations;if(ops===anciennes)continue;
  let x=l;const verse=(id:string)=>arrondi(x.lignes.reduce((n,y)=>n+y.versements.filter(v=>v.operationId===id).reduce((n,v)=>n+v.montant,0),0));
  const poser=(id:string,dateISO:string,montant:number)=>{
   let d=arrondi(montant-verse(id));
   if(d<0)x={...x,lignes:[...x.lignes].reverse().map(y=>{const v=y.versements.find(v=>v.operationId===id),z=v?Math.min(v.montant,-d):0;if(!z)return y;d=arrondi(d+z);return{...y,versements:y.versements.map(w=>w===v?{...w,montant:arrondi(w.montant-z)}:w).filter(w=>w.montant>0),historique:[...(y.historique||[]),{dateHeure:now,montant:-z}]};}).reverse()};
   else if(d>0){
    // Un paiement ordinaire règle d’abord les lignes propres à cette dépense ; les lignes liées ont leur propre prévision.
    const propres=x.lignes.filter(y=>!y.lien?.source),liees=x.lignes.filter(y=>y.lien?.source);
    for(const {ligne,part} of repartirMontant([...propres,...liees],d))x={...x,lignes:x.lignes.map(y=>y===ligne?payerLigne(y,payeLigne(y)+part,id,dateISO,now):y)};
    const manque=arrondi(montant-verse(id));if(manque>0){x={...x,lignes:completerNonDetaille(x.lignes,arrondi(totalListe(x)+manque))};x={...x,lignes:x.lignes.map(y=>y.nonDetaille?payerLigne(y,payeLigne(y)+manque,id,dateISO,now):y)};}
   }
  };
  for(const id of cles(l)){const o=lireOperation(root,ctx,id);if(!o)continue;
   if(o.active){if(o.montant!==verse(id))poser(id,o.dateISO,o.montant);continue;}
   const suite=(ops as {id:string;correctionDe?:string}[]).find(v=>v.correctionDe===id),n=suite&&lireOperation(root,ctx,suite.id);
   if(n?.active){x={...x,...(x.figees?{figees:x.figees.map(e=>e===id?n.id:e)}:{}),...(x.source?.id==='du-'+id?{source:{...x.source,id:'du-'+n.id,dateISO:root.engagements.find(e=>e.id==='du-'+n.id)?.datePrevueRemb?.slice(0,10)||n.dateISO}}:{}),...(x.enCours?{enCours:x.enCours.map(e=>e===id?n.id:e)}:{}),...(x.corrections?{corrections:x.corrections.map(e=>e.operationId===id?{...e,operationId:n.id}:e)}:{}),lignes:x.lignes.map(y=>({...y,versements:y.versements.map(v=>v.operationId===id?{...v,operationId:n.id,dateISO:n.dateISO}:v)})),...(x.executions?{executions:x.executions.map(e=>e.operationId===id?{...e,operationId:n.id}:e)}:{})};poser(n.id,n.dateISO,n.montant);}else poser(id,o.dateISO,0);
  }
  // La liste en cours de contrôle suit la correction de son achat.
  if(x.controle){const id=x.controle.operationId,n=(ops as {id:string;correctionDe?:string}[]).find(v=>v.correctionDe===id),o=n&&lireOperation(root,ctx,n.id);if(o?.active)x={...x,controle:{...x.controle,operationId:o.id,montant:o.montant},...(x.source?.id==='du-'+id?{source:{...x.source,id:'du-'+o.id,dateISO:root.engagements.find(e=>e.id==='du-'+o.id)?.datePrevueRemb?.slice(0,10)||o.dateISO}}:{})};}
  const s=x.pointage||x.creee?sourceActuelle(root,ctx,x.source):undefined;
  if(s&&(mini||resteSource(root,s)!==Infinity)){const connues=new Set([...cles(x),...cles(l)]),deja=new Set((anciennes as {id:string}[]).map(o=>o.id));
   for(const o of ops as {id:string;correctionDe?:string}[]){if(deja.has(o.id)||connues.has(o.id)||o.correctionDe&&connues.has(o.correctionDe))continue;const y=lireOperation(root,ctx,o.id);if(y?.active&&y.montant>0&&!y.avance&&memeSource(y.source,s))poser(y.id,y.dateISO,y.montant);}}
  // Achat annulé et plus de reste prévu : la liste de contrôle n’a plus d’objet.
  if((x.controle||x.figees)&&!payeListe(x)&&!root.engagements.some(e=>e.id===x.source?.id)){const {[cle]:_retiree,...listes}=vue.listesDepenses!;vue={...vue,listesDepenses:listes};continue;}
  if(x===l)continue;
  // Plus aucun paiement ni prévision : cette liste ne décrit plus rien.
  if(!payeListe(x)&&!s){const {[cle]:_retiree,...listes}=vue.listesDepenses!;vue={...vue,listesDepenses:listes};continue;}
  const suivie=x;
  if(suivie.pointage||cles(suivie).some(id=>!memesLiaisons(lireOperation(vue,ctx,id)?.liaisons,liaisonsPour(suivie,id))))try{vue={...vue,...ecrireListe(vue,suivie,'liste-suite-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),now,true)};continue;}catch{/* Le détail suit au moins le montant ; le plan sera repris au prochain pointage. */}
  vue=ecrireDetails({...vue,listesDepenses:{...vue.listesDepenses,[cle]:suivie}},suivie);
 }
 const patch:Partial<AppStore>={};if(vue!==root)for(const k of Object.keys(vue) as (keyof AppStore)[])if(vue[k]!==root[k]&&typeof vue[k]!=='function')(patch as Record<string,unknown>)[k]=vue[k];
 return patch;
}
/** Revient à un état précédent de la liste : une opération annulée entre-temps est remplacée par une nouvelle. */
export function reprendreListe(root:AppStore,l:ListeDepense,id:string):ListeDepense{
 const suite=(op:string)=>{const o=lireOperation(root,l.contexte,op);return o&&!o.active?op.replace(/~.*$/,'')+'~'+id:op;};
 const actuelle=root.listesDepenses?.[cleListe(l)];
 // La prévision née de la liste reste la sienne : son reste continue de se pointer.
 return{...l,...(actuelle?.creee&&actuelle.source?{creee:true,source:actuelle.source,pointage:true}:{}),lignes:l.lignes.map(x=>({...x,versements:x.versements.map(v=>({...v,operationId:suite(v.operationId)}))})),...(l.enCours?{enCours:l.enCours.map(suite)}:{}),...(l.corrections?{corrections:l.corrections.map(c=>({...c,operationId:suite(c.operationId)}))}:{}),...(l.executions?{executions:l.executions.map(e=>({...e,operationId:suite(e.operationId)}))}:{})};
}
/** Une liste enregistrée en une fois est corrigée : payée, ses lignes le restent sur la même opération ; à prévoir, elle reste à payer. */
export function corrigerListe(l:ListeDepense,lignes:LigneBrouillon[],montant:number,now=new Date().toISOString()):ListeDepense{
 const v=l.lignes.flatMap(x=>x.versements)[0];
 return{...l,lignes:completerNonDetaille(lignes.filter(x=>x.id!=='non-detaille').map(({horsPlan:_,...x})=>({...x,versements:[]})),montant).map(x=>({...x,nonDetaille:x.nonDetaille,versements:v?[{...v,dateHeure:now,montant:x.montant}]:[]}))};
}
export interface LigneAVerifier {ligne:LigneBrouillon;etat:'prevue'|'imprevue'|'partielle'|'depassement';prevu:number;poste?:ReturnType<typeof operationsRapides>[number]}
/** Sans titre, chaque ligne est comparée à ce qu’il reste sur sa dépense prévue ce jour-là. */
export function verifierIndependantes(root:AppStore,contexte:string,dateISO:string,lignes:LigneBrouillon[]):LigneAVerifier[]{
 const postes=operationsRapides(root,contexte,dateISO,'sortie'),restes=new Map<string,number>();
 return lignes.map(ligne=>{const k=normaliserSaisie(ligne.lien?.libelle||ligne.libelle),poste=ligne.horsPlan?undefined:postes.find(p=>normaliserSaisie(p.libelle)===k);if(!poste)return{ligne,etat:'imprevue' as const,prevu:0};
  if(poste.id.startsWith('budget|'))return{ligne,etat:'prevue' as const,prevu:poste.montant,poste};
  const prevu=restes.get(poste.id)??poste.montant;restes.set(poste.id,arrondi(Math.max(0,prevu-ligne.montant)));
  return prevu<=0?{ligne,etat:'imprevue' as const,prevu:0}:{ligne,poste,prevu,etat:ligne.montant===prevu?'prevue' as const:ligne.montant<prevu?'partielle' as const:'depassement' as const};});
}
