import type {AppStore} from '../store/useAppStore';
import {ajusterPaiement,appliquerCommandeFinanciere} from './operations';
import {extraireMotif,pretDe,pretsEnCours} from './motifPret';
import {arrondi,jourISO} from '../programmes/finance';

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
export function lireRemise(phrase:string){
 // « pour » donne le motif, placé avant ou après le nom : il est mis de côté puis rendu.
 const {texte:t,motif}=extraireMotif(phrase);
 const q=t.match(/^\s*(?:(.*?\p{L}.*?)\s+)?(\d{1,3}(?: \d{3})+|\d+)(\s+sur\s+)(\d{1,3}(?: \d{3})+|\d+)(?:\s+(?:(?:de|à|chez|par)\s+)?(\p{L}[\p{L}'’-]+))?\s*$/u);if(!q)return;
 const remis=montantDe(q[2]),cout=montantDe(q[4]),nom=q[5]?majuscule(q[5]):undefined;
 if(!(remis>0&&cout>0)||remis===cout||nom&&/^(demain|hier|aujourd['’]?hui)$/i.test(nom))return;
 const objet=q[1]||motif||'Course';
 return {texte:objet+' '+Math.min(remis,cout),nom,remis,cout,rendre:Math.max(0,arrondi(remis-cout)),du:Math.max(0,arrondi(cout-remis)),...(motif?{motif}:{})};
}
/** « Course 1800 Arnaud rend 200 », « Arnaud rend 200 » ou « Course 1800 Arnaud ». */
export function lireRetour(root:AppStore,t:string){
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
