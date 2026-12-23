import type {AppStore} from '../store/useAppStore';
import type {DetailsOperation} from './saisieTypes';
import type {LiaisonPaiement,ReferenceEcheance} from './resultatsTypes';
import {ajusterPaiement,appliquerCommandeFinanciere} from './operations';
import {ajusterOperationMini,appliquerCommandeProgramme} from '../programmes/commands';
import {cleEcheance} from './echeances';
import {operationsRapides} from './operationsRapides';
import {ligneDepuisF4} from '../programmes/vueF4';
import {arrondi,jourISO,occurrencesProgramme} from '../programmes/finance';
import {normaliserSaisie} from './saisieAvancee';

/** Liste de dépenses : une seule opération par jour, dont le montant est toujours la somme de ce qui est payé sur ses lignes. */
export interface VersementLigne {operationId:string;dateISO:string;dateHeure:string;montant:number}
export interface LienLigne {libelle:string;source?:ReferenceEcheance}
export interface LigneListe {id:string;libelle:string;quantite:number;prix:number;montant:number;categorie?:string;info?:string;lien?:LienLigne;versements:VersementLigne[];historique?:{dateHeure:string;montant:number}[];nonDetaille?:boolean}
export interface ListeDepense {id:string;contexte:string;titre:string;dateISO:string;categorie?:string;lignes:LigneListe[];pointage:boolean;source?:ReferenceEcheance;
 /** Prévision née de cette liste : les lignes liées y sont comptées à part, dans leur propre prévision. */
 creee?:boolean;
 /** Reste non dû, confirmé à l’enregistrement : il s’applique quand tout est payé. */
 solder?:boolean;compteId?:string;origine?:DetailsOperation['origine']}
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

interface OperationListe {id:string;montant:number;dateISO:string;active:boolean;source?:ReferenceEcheance;libelle:string;liaisons?:LiaisonPaiement[];correctionDe?:string;soldee:boolean}
function lireOperation(root:AppStore,contexte:string,id:string):OperationListe|undefined{
 if(contexte==='personnel'){const v=root.validations.find(v=>v.id===id&&!v.programmeId);return v&&{id,montant:v.montantReel,dateISO:v.date,active:!v.annulePar&&!v.annulationDe,libelle:v.libelle,liaisons:v.liaisons,correctionDe:v.correctionDe,source:v.typeSource&&v.occurrenceISO?{type:v.typeSource,id:v.typeSource==='charge'?v.chargeId:v.chargeId.slice(v.typeSource.length+1),dateISO:v.occurrenceISO}:undefined,soldee:root.suiviFinancier.decisions.some(d=>d.id===id&&!d.annulePar&&d.type==='soldee')};}
 const o=root.programmes.operations.find(o=>o.id===id&&o.programmeId===contexte);return o&&{id,montant:o.montant,dateISO:o.dateISO,active:!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===id),libelle:o.libelle,liaisons:o.liaisons,correctionDe:o.correctionDe,soldee:!!o.soldeOccurrence,source:o.ligneId?{type:'charge',id:o.ligneId,dateISO:o.occurrenceISO||o.dateISO}:undefined};
}
const memeSource=(a?:ReferenceEcheance,b?:ReferenceEcheance)=>a?.id===b?.id&&a?.dateISO===b?.dateISO;
const cleListe=(l:Pick<ListeDepense,'contexte'|'id'>)=>l.contexte+'|'+l.id;
/** Liste d’une opération effectuée ou d’une prévision. */
export function trouverListe(root:AppStore,contexte:string,cible:{operationId?:string;source?:ReferenceEcheance;posteId?:string}):ListeDepense|undefined{
 const l=Object.values(root.listesDepenses||{}).filter(l=>l.contexte===contexte);
 return (cible.operationId?l.find(l=>l.lignes.some(x=>x.versements.some(v=>v.operationId===cible.operationId))):undefined)||(cible.source?l.find(l=>l.source&&memeSource(l.source,cible.source)&&(l.creee||l.pointage)):undefined)||(cible.posteId?l.find(l=>l.creee&&l.source?.id===cible.posteId):undefined);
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
export const operationDuJour=(root:AppStore,l:ListeDepense,dateISO:string,nouvelle:string)=>cles(l).find(id=>{const o=lireOperation(root,l.contexte,id);return o?.active&&o.dateISO===dateISO;})||nouvelle;

function liaisonsPour(l:ListeDepense,operationId:string):LiaisonPaiement[]{
 const m=new Map<string,LiaisonPaiement>();
 for(const x of l.lignes){const s=x.lien?.source,n=arrondi(x.versements.filter(v=>v.operationId===operationId).reduce((n,v)=>n+v.montant,0));if(!s||!n||memeSource(s,l.source))continue;const k=cleEcheance(s),a=m.get(k);m.set(k,{source:s,montant:arrondi((a?.montant||0)+n),...(l.creee?{apart:true}:{})});}
 return [...m.values()];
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

/** Écrit la liste et met chaque opération, le solde et le plan en accord avec elle. Tout réussit, ou rien n’est écrit. */
export function ecrireListe(root:AppStore,liste:ListeDepense,id:string,now=new Date().toISOString()):Partial<AppStore>{
 if(!liste.lignes.length||liste.lignes.length>200)throw Error('Une liste contient de 1 à 200 lignes.');
 for(const l of liste.lignes)if(!l.libelle.trim()||!Number.isFinite(l.montant)||l.montant<=0||l.montant>1e12)throw Error('Donnez un nom et un montant positif à chaque ligne.');
 const ctx=liste.contexte,mini=ctx!=='personnel',avant=root.listesDepenses?.[cleListe(liste)],today=jourISO(new Date(now));
 let vue=root,l:ListeDepense={...liste,lignes:liste.lignes.map(x=>x.lien&&!x.lien.source?{...x,lien:{...x.lien,source:sourceLien(root,ctx,x.lien.libelle,liste.dateISO)}}:x)};
 const appliquer=(p:object)=>{vue={...vue,...p};},p=mini?root.programmes.items.find(p=>p.id===ctx):undefined;if(mini&&!p)throw Error('Mini F4 introuvable.');
 // Ce qui reste à payer appartient au plan : sans prévision d’origine, la liste crée la sienne.
 if(l.pointage&&!l.source&&avancementListe(l).reste>0){
  const prevision=l.id+'-prevue-'+id,dateISO=l.dateISO<today?today:l.dateISO,jour=mini&&dateISO>p!.finISO?p!.finISO:dateISO;l={...l,creee:true,source:{type:'charge',id:prevision,dateISO:jour}};
  const montant=montantPrevision(l);
  // Toutes les lignes restantes sont déjà prévues ailleurs : aucune prévision en double.
  if(montant<=0)l={...l,creee:undefined,source:undefined};
  else if(mini){const configuration={id:prevision,libelle:l.titre,montant,periode:'Ponctuel',type:'Variable',dateSpecifique:jour,dateEffet:jour,planification:{etat:'a_integrer'}} as never;appliquer(appliquerCommandeProgramme(vue,{id:prevision,programmeId:ctx,now,type:'ligne',ligne:{...ligneDepuisF4(p!,'charge',configuration),planification:{etat:'a_integrer'}}}));}
  else appliquer(appliquerCommandeFinanciere(vue,{id:prevision,now,type:'planifier',nature:'sortie',libelle:l.titre,montant,dateISO:jour,compteId:l.compteId}));
 }else if(l.creee&&l.source&&!cles(l).length&&!(avant&&cles(avant).length)){
  // Rien n’est encore payé : la prévision suit le total de la liste.
  const s=l.source,montant=montantPrevision(l);if(montant<=0)throw Error('Toutes les lignes sont liées à d’autres dépenses déjà prévues. Gardez au moins une ligne propre à cette liste.');
  if(mini){if(vue.programmes.lignes.find(x=>x.id===s.id)?.montant!==montant)vue={...vue,programmes:{...vue.programmes,lignes:vue.programmes.lignes.map(x=>x.id===s.id?{...x,montant,configuration:x.configuration?{...x.configuration,montant}:x.configuration}:x)}};}
  else if(vue.charges.find(c=>c.id===s.id)?.montant!==montant)vue={...vue,charges:vue.charges.map(c=>c.id===s.id?{...c,montant}:c)};
 }
 const complet=avancementListe(l).reste<=0,ids=[...new Set([...(avant?cles(avant):[]),...cles(l)])];
 // Les retraits d’abord : une prévision libérée peut être réglée par l’opération suivante.
 const cibles=ids.map((op,i)=>({op,i,montant:arrondi(l.lignes.reduce((n,x)=>n+x.versements.filter(v=>v.operationId===op).reduce((n,v)=>n+v.montant,0),0)),liaisons:liaisonsPour(l,op),dateISO:l.lignes.flatMap(x=>x.versements).find(v=>v.operationId===op)?.dateISO||today}));
 const ecart=(c:typeof cibles[number])=>c.montant-(lireOperation(vue,ctx,c.op)?.montant||0);cibles.sort((a,b)=>ecart(a)-ecart(b));
 for(const c of cibles){
  const o=lireOperation(vue,ctx,c.op),solder=!!l.solder&&complet&&c===cibles[cibles.length-1],commande=id+'-'+c.i,source=l.source&&memeSource(l.source,o?.source)?o!.source:l.source;
  if(!o){if(!c.montant)continue;
   if(mini){const x=source&&occurrencesProgramme(vue.programmes,vue.programmes.items.find(p=>p.id===ctx)!).find(x=>x.ligne.id===source.id&&x.dateISO===source.dateISO&&x.reste>0);appliquer(appliquerCommandeProgramme(vue,{id:c.op,programmeId:ctx,now,type:'operation',operation:{nature:'depense',compte:vue.programmes.lignes.find(x=>x.id===source?.id)?.payeur||'programme',libelle:l.titre,montant:c.montant,dateISO:c.dateISO,ligneId:x?.ligne.id,occurrenceISO:x?.dateISO,soldeOccurrence:solder,imprevuOrigine:!x,liaisons:c.liaisons}}));}
   else appliquer(appliquerCommandeFinanciere(vue,{id:c.op,now,type:'payer',libelle:l.titre,montant:c.montant,dateISO:c.dateISO,source,liaisons:c.liaisons,soldeOccurrence:solder&&!!source,compteId:l.compteId}));
   continue;}
  if(!o.active)throw Error('Une opération de cette liste a été annulée. Rouvrez la liste.');
  if(o.montant===c.montant&&memeSource(o.source,source)&&o.soldee===(l.solder===undefined?o.soldee:solder)&&JSON.stringify(o.liaisons||[])===JSON.stringify(c.liaisons)&&(o.libelle===l.titre||mini))continue;
  const suite={id:commande,now,montant:c.montant,liaisons:c.liaisons,libelle:l.titre,...(l.solder===undefined?{}:{soldeOccurrence:solder})};
  appliquer(mini?ajusterOperationMini(vue,{...suite,programmeId:ctx,operationId:c.op,ligneId:source?.id,occurrenceISO:source?.dateISO}):ajusterPaiement(vue,{...suite,paiementId:c.op,source}));
 }
 vue=ecrireDetails({...vue,listesDepenses:{...vue.listesDepenses,[cleListe(l)]:l}},l);
 const patch:Partial<AppStore>={};for(const k of ['soldeActuel','charges','entrees','engagements','besoins','validations','reglements','imprevus','journal','suiviFinancier','programmes','detailsOperations','comptabilite','listesDepenses'] as const)if(vue[k]!==root[k])(patch as Record<string,unknown>)[k]=vue[k];
 if(!patch.journal)patch.journal=[...root.journal,{id,dateHeure:now,typeObjet:'validation',libelle:'Liste · '+l.titre,nouvelleValeur:{contexte:ctx,listeId:l.id,lignes:l.lignes.length,total:totalListe(l)},differenceEstimee:0,commentaire:'Lignes de la liste mises à jour.'}];
 return patch;
}
/** Une opération que Saisir vient d’enregistrer reçoit le détail de ses lignes. */
export function attacherListe(root:AppStore,contexte:string,operationId:string,b:BrouillonListe,options:{categorie?:string;compteId?:string;now?:string}={}):Partial<AppStore>{
 const now=options.now||new Date().toISOString(),base=(lignes:LigneListe[]):Omit<ListeDepense,'dateISO'|'pointage'>=>({id:'liste-'+operationId,contexte,titre:b.titre.trim(),categorie:options.categorie,compteId:options.compteId,origine:b.origine||'liste',lignes}),lignes:LigneListe[]=b.lignes.map(({horsPlan:_,...x})=>({...x,versements:[]}));
 const o=lireOperation(root,contexte,operationId);
 if(o?.active){const l=completerNonDetaille(lignes,o.montant).map(x=>payerLigne(x,x.montant,operationId,o.dateISO,now));if(totalLignes(l)!==o.montant)throw Error('Le total de la liste ne correspond plus au montant enregistré.');return ecrireListe(root,{...base(l),titre:o.libelle,dateISO:o.dateISO,pointage:false,source:o.source,...(o.soldee?{solder:true}:{})},'liste-'+operationId+'-lignes',now);}
 const prevue=contexte==='personnel'?root.charges.find(c=>c.id===operationId):root.programmes.lignes.find(x=>x.id===operationId&&x.programmeId===contexte);if(!prevue)throw Error('Opération introuvable pour cette liste.');
 const dateISO=('dateSpecifique' in prevue?prevue.dateSpecifique:(prevue as {dateISO?:string}).dateISO)?.slice(0,10)||jourISO();
 return ecrireListe(root,{...base(completerNonDetaille(lignes,prevue.montant)),titre:prevue.libelle,dateISO,pointage:true,creee:true,source:{type:'charge',id:operationId,dateISO}},'liste-'+operationId+'-lignes',now);
}
/** Suit ce qui change hors de la liste : correction, annulation ou paiement ordinaire de la même dépense. */
export function suivreListes(avant:AppStore,root:AppStore):Partial<AppStore>{
 let listes=root.listesDepenses,vue=root;if(!listes||!Object.keys(listes).length)return {};
 const mini=root.programmes.operations!==avant.programmes.operations;
 for(const [cle,l] of Object.entries(listes)){
  const ctx=l.contexte,now=new Date().toISOString();let x=l;
  const ops=ctx==='personnel'?root.validations.filter(v=>!v.programmeId):root.programmes.operations;
  const poser=(id:string,dateISO:string,montant:number)=>{
   const actuel=()=>arrondi(x.lignes.reduce((n,y)=>n+y.versements.filter(v=>v.operationId===id).reduce((n,v)=>n+v.montant,0),0));let d=arrondi(montant-actuel());
   if(d<0)x={...x,lignes:[...x.lignes].reverse().map(y=>{const v=y.versements.find(v=>v.operationId===id),z=v?Math.min(v.montant,-d):0;if(!z)return y;d=arrondi(d+z);return{...y,versements:y.versements.map(w=>w===v?{...w,montant:arrondi(w.montant-z)}:w).filter(w=>w.montant>0),historique:[...(y.historique||[]),{dateHeure:now,montant:-z}]};}).reverse()};
   else if(d>0){for(const {ligne,part} of repartirMontant(x.lignes,d)){x={...x,lignes:x.lignes.map(y=>y===ligne?payerLigne(y,payeLigne(y)+part,id,dateISO,now):y)};}
    const manque=arrondi(montant-actuel());if(manque>0){const total=arrondi(totalListe(x)+manque);x={...x,lignes:completerNonDetaille(x.lignes,total)};x={...x,lignes:x.lignes.map(y=>y.nonDetaille?payerLigne(y,payeLigne(y)+manque,id,dateISO,now):y)};}}
  };
  for(const id of cles(l)){const o=lireOperation(root,ctx,id);if(!o)continue;
   if(o.active){if(o.montant!==arrondi(x.lignes.reduce((n,y)=>n+y.versements.filter(v=>v.operationId===id).reduce((n,v)=>n+v.montant,0),0)))poser(id,o.dateISO,o.montant);continue;}
   const suite=ops.find(v=>v.correctionDe===id),n=suite&&lireOperation(root,ctx,suite.id);
   if(n?.active){x={...x,lignes:x.lignes.map(y=>({...y,versements:y.versements.map(v=>v.operationId===id?{...v,operationId:n.id,dateISO:n.dateISO}:v)}))};poser(n.id,n.dateISO,n.montant);}
   else{poser(id,o.dateISO,0);
    // L’opération annulée était la seule trace de cette dépense : sa liste redevient un simple détail effacé.
    if(!x.pointage&&!payeListe(x))x={...x,lignes:[]};}
  }
  if(x.pointage&&x.source&&(ctx==='personnel'?root.validations!==avant.validations:mini)){const connus=new Set([...cles(x),...cles(l)]),anciens=new Set((ctx==='personnel'?avant.validations:avant.programmes.operations).map(o=>o.id));for(const o of ops){if(anciens.has(o.id)||connus.has(o.id)||o.correctionDe&&connus.has(o.correctionDe))continue;const y=lireOperation(root,ctx,o.id);if(y?.active&&y.montant>0&&memeSource(y.source,x.source))poser(y.id,y.dateISO,y.montant);}}
  if(x===l)continue;
  if(!x.lignes.length){listes={...listes};delete listes[cle];vue={...vue,listesDepenses:listes};}
  else{listes={...listes,[cle]:x};vue=ecrireDetails({...vue,listesDepenses:listes},x);}
 }
 return vue===root?{}:{listesDepenses:vue.listesDepenses,detailsOperations:vue.detailsOperations};
}
