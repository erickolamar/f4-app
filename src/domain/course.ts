import type {AppStore} from '../store/useAppStore';
import {ajusterPaiement,appliquerCommandeFinanciere} from './operations';
import {extraireMotif,pretDe,pretsEnCours} from './motifPret';
import {analyserOperation} from './saisieRapide';
import {arrondi,dateLocale,jourISO} from '../programmes/finance';

const net=(t:string)=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const montantDe=(t:string)=>Number(t.replace(/\s/g,''));
const majuscule=(t:string)=>t[0].toUpperCase()+t.slice(1);
/** La remise et la course qu’elle paie portent la même référence : « ~1 » désigne la monnaie attendue. */
export const SUITE_MONNAIE='~1';
export const estMonnaie=(operationId:string)=>/~1(-|$)/.test(operationId);

export function courseOuverte(root:AppStore,nom:string){
 const p=pretsEnCours(root).find(p=>net(p.nom)===net(nom)&&estMonnaie(p.entree.pret!.operationId));if(!p)return;
 const monnaie=root.validations.find(v=>v.id===p.entree.pret!.operationId&&!v.annulePar);
 const depense=root.validations.find(v=>v.id===p.entree.pret!.operationId.replace(SUITE_MONNAIE,'')&&!v.annulePar);
 if(!monnaie||!depense)return;
 return {pret:p,monnaie,depense,nom:p.nom,objet:depense.libelle,cout:depense.montantReel,du:p.reste,recu:p.recu,remis:arrondi(depense.montantReel+p.entree.montant),dateISO:depense.date};
}
export type Course=NonNullable<ReturnType<typeof courseOuverte>>;

/** « Course 2000 sur 1500 Arnaud » : la somme remise, puis le coût. Le sens du reste suit les montants :
 * remis plus que le coût, la personne doit rendre ; remis moins, on lui doit la différence.
 * « / » n’a pas ce sens : il divise, et « 300/jr » veut dire « par jour ». */
export type Remise=NonNullable<ReturnType<typeof lireRemiseSansDate>>&{echeance?:string};
export function lireRemise(phrase:string,reference=jourISO()):Remise|undefined{
 const {reste,dateISO,echeance}=lireDates(phrase,reference),q=lireRemiseSansDate(reste);
 // Une date seule date l’achat, jamais à venir ; « reste lundi » dit quand le solde sera payé ou rendu.
 if(!q||dateISO&&dateISO>reference)return;
 return {...q,...(echeance?{echeance}:{}),...(dateISO&&dateISO<reference?{texte:q.texte+' '+dateISO.split('-').reverse().join('/')}:{})};
}
/** L’achat en partie porte une date à venir sans « reste » : le mot écrit, pour proposer la bonne phrase. */
export function achatAVenir(phrase:string,reference=jourISO()):string|undefined{const {reste,dateISO,mot}=lireDates(phrase,reference);return dateISO&&dateISO>reference&&lireRemiseSansDate(reste)?mot:undefined;}
function lireDates(phrase:string,reference:string){
 const m=phrase.match(/(?<!\p{L})(?:le\s+)?reste\s+(?:[àa]\s+(?:payer|rendre|recevoir)\s+)?/iu);
 if(m){const avant=phrase.slice(0,m.index),apres=phrase.slice(m.index!+m[0].length),d=detacherDate(apres,reference,true);
  if(d.dateISO){const x=detacherDate((avant+' '+d.reste).replace(/\s+/g,' ').trim(),reference);return {...x,echeance:d.dateISO};}}
 return {...detacherDate(phrase,reference),echeance:undefined as string|undefined};
}
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
/** La date, où qu’elle soit écrite (ou en tête, après « reste ») : hier, « lundi dernier », 28/12/2026, le 28 décembre. */
function detacherDate(phrase:string,reference:string,enTete=false):{reste:string;dateISO?:string;mot?:string}{
 const re=/(?<![\p{L}\d])(?:avant[- ]?hier|apr[eè]s[- ]demain|demain|hier|aujourd['’]hui|(?:le\s+)?\d{1,2}\/\d{1,2}(?:\/\d{4})?|(?:le\s+)?\d{1,2}\s+(?:janvier|f[eé]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[eé]cembre)(?:\s+\d{4})?|(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?:\s+(?:dernier|pass[eé]|prochain))?)(?![\p{L}\d])/giu;
 const trouves=[...phrase.matchAll(re)];if(enTete?trouves[0]?.index!==0:trouves.length!==1)return{reste:phrase};
 const m=trouves[0],mot=m[0].toLowerCase(),reste=(phrase.slice(0,m.index)+' '+phrase.slice(m.index!+m[0].length)).replace(/\s+/g,' ').trim();
 const decaler=(n:number)=>{const d=dateLocale(reference);d.setDate(d.getDate()+n);return jourISO(d);};
 if(/^avant/.test(mot))return{reste,mot,dateISO:decaler(-2)};
 const passe=mot.match(/^(\p{L}+)\s+(?:dernier|pass[eé])$/u);if(passe)return{reste,mot,dateISO:decaler(-((dateLocale(reference).getDay()-JOURS.indexOf(passe[1])+7)%7||7))};
 const lu=analyserOperation(mot.replace(/^le\s+/,'')+' x 1',reference);return lu.dateISO&&!lu.erreur?{reste,mot,dateISO:lu.dateISO}:{reste:phrase};
}
function lireRemiseSansDate(phrase:string){
 // « pour » donne le motif, placé avant ou après le nom : il est mis de côté puis rendu.
 const {texte:t,motif}=extraireMotif(phrase);
 const q=t.match(/^\s*(?:(.*?\p{L}.*?)\s+)?(\d{1,3}(?: \d{3})+|\d+)(\s+sur\s+)(\d{1,3}(?: \d{3})+|\d+)(?:\s+(?:(?:de|à|chez|par)\s+)?(\p{L}[\p{L}'’-]+))?\s*$/u);if(!q)return lireRemiseLibre(t,motif);
 const remis=montantDe(q[2]),cout=montantDe(q[4]),nom=q[5]?majuscule(q[5]):undefined;
 if(!(remis>0&&cout>0)||remis===cout||nom&&/^(demain|hier|aujourd['’]?hui)$/i.test(nom))return;
 const objet=q[1]||motif||'Course';
 return {texte:objet+' '+Math.min(remis,cout),nom,remis,cout,rendre:Math.max(0,arrondi(remis-cout)),du:Math.max(0,arrondi(cout-remis)),...(motif?{motif}:{})};
}
/** Ordre libre : « 2000 achat mandarine chez Arnaud sur 3000 ». Un seul « sur total » et une seule somme remise ;
 * au moindre doute (date, durée, troisième nombre), la phrase n’est pas lue ainsi. La personne est annoncée par « chez »,
 * par « à » ou « de » (après le total, ou avec une majuscule : « sac de riz » n’est pas une personne), ou collée après le total. */
function lireRemiseLibre(t:string,motif?:string){
 if(/(?<!\p{L})(demain|hier|aujourd|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?!\p{L})/iu.test(t))return;
 const somme='(\\d{1,3}(?: \\d{3})+|\\d+)(?![\\p{L}\\d.,/%])';
 const total=t.match(new RegExp('(?<![\\p{L}\\d])sur\\s+'+somme,'iu'));if(!total||total.index===undefined)return;
 let avant=t.slice(0,total.index),apres=t.slice(total.index+total[0].length);
 if(/^\s*(mois|jours?|semaines?|ans?|fois|personnes?)(?!\p{L})/iu.test(apres))return;
 const nombres=[...(avant+' | '+apres).matchAll(new RegExp('(?<![\\p{L}\\d.,/])'+somme,'gu'))];if(nombres.length!==1)return;
 const remis=montantDe(nombres[0][1]),cout=montantDe(total[1]);if(!(remis>0&&cout>0)||remis===cout)return;
 // « 2 sacs » est une quantité, pas 2 F payés.
 if(remis<100&&new RegExp('(?<![\\p{L}\\d])'+nombres[0][1]+'\\s+\\p{L}+[sx](?!\\p{L})','u').test(t))return;
 const sans=(x:string)=>x.replace(new RegExp('(?<![\\p{L}\\d.,/])'+nombres[0][1]+'(?![\\p{L}\\d])','u'),' ');avant=sans(avant);apres=sans(apres);
 let nom:string|undefined;const mot="(\\p{L}[\\p{L}'’-]+)";
 const prendre=(x:string,motif_:string,garde:(n:string)=>boolean=()=>true)=>{if(nom)return x;const m=x.match(new RegExp(motif_,'u'));if(!m||/^(moi|toi|nous|vous)$/i.test(m[1])||!garde(m[1]))return x;nom=majuscule(m[1].trim());return x.slice(0,m.index)+' '+x.slice(m.index!+m[0].length);};
 const majusculeEcrite=(n:string)=>/^\p{Lu}/u.test(n),chez='(?<!\\p{L})[Cc]hez\\s+'+mot,lie='(?<!\\p{L})(?:à|de|par)\\s+'+mot,compose="(\\p{L}[\\p{L}'’-]+(?:\\s+(?!(?:pour|sur)(?!\\p{L}))\\p{L}[\\p{L}'’-]+){0,2})\\s*$";
 // En fin de phrase, tout ce qui suit « chez » est le nom : « chez maman Rose ».
 apres=prendre(apres,'(?<!\\p{L})[Cc]hez\\s+'+compose);
 avant=prendre(avant,chez);apres=prendre(apres,chez);
 apres=prendre(apres,'^\\s*(?:à|a|de|par)\\s+'+mot);apres=prendre(apres,'^\\s*'+mot+'\\s*$');
 avant=prendre(avant,lie,majusculeEcrite);apres=prendre(apres,lie,majusculeEcrite);
 let objet=(avant+' '+apres).replace(/\s+/g,' ').trim();
 const pour=objet.match(/^pour\s+(.+)$/i);if(pour&&!motif){motif=pour[1];objet=motif;}
 objet=objet||motif||'Course';
 return {texte:objet+' '+Math.min(remis,cout),nom,remis,cout,rendre:Math.max(0,arrondi(remis-cout)),du:Math.max(0,arrondi(cout-remis)),...(motif?{motif}:{})};
}
/** « Course 1800 Arnaud rend 200 », « Arnaud rend 200 » ou « Course 1800 Arnaud ». */
export function lireRetour(root:AppStore,t:string){
 // Un nom composé (« maman Rose rend 200 ») se reconnaît quand F4 le connaît déjà.
 const connu=t.match(/^\s*(\p{L}[\p{L}'’ -]*?\s[\p{L}'’-]+)\s+(?:rend|remet)\s+(\d[\d ]*)\s*$/u);
 if(connu){const rendu=montantDe(connu[2]),c=courseOuverte(root,connu[1]),pret=c?undefined:pretDe(root,connu[1]);if(rendu>0&&c)return {type:'course' as const,c,cout:undefined,rendu};if(rendu>0&&pret)return {type:'pret' as const,nom:pret.nom,rendu};}
 let q=t.match(/^\s*(?:(\p{L}[\p{L} ]*?)\s+(\d[\d ]*)\s+)?(\p{L}[\p{L}'’-]+)\s+(?:rend|remet)\s+(\d[\d ]*)\s*$/u);
 if(q){const c=courseOuverte(root,q[3]),rendu=montantDe(q[4]);
  if(c&&rendu>0)return {type:'course' as const,c,cout:q[2]?montantDe(q[2]):undefined,rendu};
  const pret=q[2]?undefined:pretDe(root,q[3]);return pret&&rendu>0?{type:'pret' as const,nom:pret.nom,rendu}:undefined;}
 q=t.match(/^\s*(\p{L}[\p{L} ]*?)\s+(\d[\d ]*)\s+(\p{L}[\p{L}'’-]+)\s*$/u);
 if(q){const c=courseOuverte(root,q[3]),cout=montantDe(q[2]);return c&&net(c.objet)===net(q[1])&&cout!==c.cout?{type:'course' as const,c,cout,rendu:undefined}:undefined;}
}

/** Une seule correction, pour Saisir comme pour « On me doit » : le coût réel, puis ce qui est rendu. */
export function reglerCourse(root:AppStore,c:{id:string;now?:string;nom:string;cout:number;rendu:number}):Partial<AppStore>{
 if(root.suiviFinancier.commandes.includes(c.id))return {};
 const course=courseOuverte(root,c.nom);if(!course)throw Error('Cette course est déjà soldée.');
 const cout=arrondi(c.cout);if(!(cout>0))throw Error('Indiquez le coût réel.');
 const monnaie=Math.max(0,arrondi(course.remis-cout)),paye=Math.min(cout,course.remis),du=Math.max(0,arrondi(cout-course.remis));
 if(c.rendu>monnaie-course.recu+.005)throw Error(course.nom+' ne doit rendre que '+new Intl.NumberFormat('fr-FR').format(Math.max(0,monnaie-course.recu))+' FCFA.');
 let vue=root;const appliquer=(p:Partial<AppStore>)=>{vue={...vue,...p};};
 if(cout!==course.cout){
  if(course.recu>0)throw Error('Une partie a déjà été rendue : annulez ce remboursement avant de changer le coût.');
  const depense=()=>appliquer(ajusterPaiement(vue,{id:c.id+'-depense',now:c.now,paiementId:course.depense.id,montant:paye}));
  const reste=()=>appliquer(ajusterPaiement(vue,{id:c.id+'-monnaie',now:c.now,paiementId:course.monnaie.id,montant:monnaie}));
  // La part qui diminue passe d’abord : le compte n’a jamais à avancer la différence.
  if(cout>course.cout){reste();depense();}else{depense();reste();}
  if(du)appliquer({engagements:[...vue.engagements,{id:'du-'+c.id,libelle:'Dû à '+course.nom+' · '+course.objet,montant:du}]});
 }
 if(c.rendu>0){
  const pret=pretsEnCours(vue).find(p=>p.entree.pret!.nom===course.nom&&estMonnaie(p.entree.pret!.operationId));
  if(!pret)throw Error('Aucun reste à recevoir.');
  appliquer(appliquerCommandeFinanciere(vue,{id:c.id+'-retour',now:c.now,type:'encaisser',libelle:'Remboursement de '+course.nom,montant:c.rendu,dateISO:jourISO(),entreeId:pret.entree.id,occurrenceISO:pret.dateISO||jourISO(),soldeOccurrence:false}));
 }
 return {...vue,suiviFinancier:{...vue.suiviFinancier,commandes:[...vue.suiviFinancier.commandes,c.id]}};
}

/** « Je ne le reverrai pas » : l’argent est déjà sorti, il devient une dépense. Aucun solde ne bouge. */
export function abandonnerPret(root:AppStore,c:{id:string;now?:string;entreeId:string}):Partial<AppStore>{
 if(root.suiviFinancier.commandes.includes(c.id))return {};
 const p=pretsEnCours(root).find(p=>p.entree.id===c.entreeId);if(!p)throw Error('Ce prêt est déjà soldé.');
 const op=p.entree.pret!.operationId,now=c.now||new Date().toISOString();
 return {
  entrees:p.recu>0?root.entrees.map(e=>e.id===c.entreeId?{...e,montant:p.recu}:e):root.entrees.filter(e=>e.id!==c.entreeId),
  validations:p.recu>0?root.validations:root.validations.map(v=>v.id===op?{...v,pret:undefined,imprévu:true}:v),
  suiviFinancier:{...root.suiviFinancier,commandes:[...root.suiviFinancier.commandes,c.id]},
  journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'validation',libelle:'Argent non récupéré · '+p.nom,ancienneValeur:p.entree,nouvelleValeur:{type:'abandonner_pret',montant:p.reste},differenceEstimee:0,commentaire:'L’argent était déjà sorti : aucun solde ne change.'}],
 };
}
