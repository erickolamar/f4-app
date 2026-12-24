/** Plusieurs besoins réunis en une seule liste à faire valider. Chaque paiement reste celui de son propre besoin. */
import type {AppStore,Besoin} from '../store/useAppStore';
import {ecrireListe,payeListe,trouverListe,type LigneListe,type ListeDepense} from './listes';
import {jourISO} from '../programmes/finance';
import type {LigneValidation,SuiviValidation} from './validationListe';

export const prefixeGroupe='groupe|';
export const groupes=(root:AppStore):[string,SuiviValidation][]=>Object.entries(root.validationsListes||{}).filter(([k])=>k.startsWith(prefixeGroupe));
const besoinDe=(id:string)=>id.split('~')[0];
/** Besoin parti dans une liste dont la réponse n’est pas encore exécutée. */
export const attendGroupe=(root:AppStore,besoinId?:string)=>!!besoinId&&groupes(root).some(([,v])=>v.etat!=='execution'&&v.envoyees.some(l=>besoinDe(l.id)===besoinId));
export const listeDuBesoin=(root:AppStore,besoinId:string):ListeDepense|undefined=>trouverListe(root,'personnel',{posteId:besoinId});

/** Pourquoi un besoin ne peut pas être coché ; rien s’il peut l’être. */
export function empechement(root:AppStore,b:Besoin,sansGroupe=false):string|undefined{
 if(b.realise)return 'Payé';
 if(b.montant<=0)return b.montantInitial?'Payé':'Montant à compléter';
 if((b.montantInitial??b.montant)>b.montant)return 'Payé en partie';
 const l=listeDuBesoin(root,b.id);
 if(l&&(l.pointage||payeListe(l)>0))return 'Déjà en pointage';
 if(l&&root.validationsListes?.['personnel|'+l.id]||!sansGroupe&&attendGroupe(root,b.id))return 'En attente de validation';
 if(root.programmes.items.some(p=>p.source?.type==='besoin'&&p.source.id===b.id))return 'Lié à un programme';
}
const lignesDe=(root:AppStore,b:Besoin):LigneListe[]=>listeDuBesoin(root,b.id)?.lignes.filter(x=>x.montant>0)||[{id:'tout',libelle:b.libelle,quantite:1,prix:b.montant,montant:b.montant,categorie:b.categorie,versements:[]}];
const simple=(b:Besoin,l:LigneListe[])=>l.length===1&&l[0].libelle===b.libelle;
const envoi=(b:Besoin,l:LigneListe[]):LigneValidation[]=>l.map(x=>({id:b.id+'~'+x.id,label:x.libelle.slice(0,80),q:x.quantite,pu:x.prix,n:Math.round(x.montant),...(simple(b,l)?{}:{g:b.libelle.slice(0,80)})}));
/** Les besoins d’une seule ligne d’abord, pour ne pas les confondre avec un groupe détaillé. */
export function lignesAEnvoyer(root:AppStore,ids:string[]):LigneValidation[]{
 const choisis=root.besoins.filter(b=>ids.includes(b.id)&&!empechement(root,b)).map(b=>({b,l:lignesDe(root,b)}));
 return choisis.sort((x,y)=>Number(simple(y.b,y.l))-Number(simple(x.b,x.l))).flatMap(({b,l})=>envoi(b,l));
}
/** Exécuter : chaque besoin validé passe en pointage. Un besoin changé depuis l’envoi est laissé tel quel et signalé. */
export function executerGroupe(root:AppStore,cle:string,now=new Date().toISOString()):Partial<AppStore>{
 const suivi=root.validationsListes?.[cle];if(!suivi?.reponse||suivi.etat!=='recue')throw Error('Cette liste n’attend pas d’exécution.');
 const reponse=suivi.reponse,today=jourISO(new Date(now)),cibles:NonNullable<SuiviValidation['cibles']>={},ignores:string[]=[];
 let vue=root,n=0;
 const ecrire=(b:Besoin,lignes:LigneListe[])=>{
  const ancienne=listeDuBesoin(vue,b.id),dateISO=b.datePrevue?.slice(0,10)||today;
  const liste:ListeDepense=ancienne?{...ancienne,lignes,pointage:true}:{id:'liste-'+b.id,contexte:'personnel',titre:b.libelle,dateISO,categorie:b.categorie,lignes,pointage:true,creee:true,source:{type:'besoin',id:b.id,dateISO},origine:'liste'};
  vue={...vue,...ecrireListe(vue,liste,'validation-'+suivi.token.slice(0,12)+'-'+n++,now)};
 };
 for(const id of [...new Set(suivi.envoyees.map(l=>besoinDe(l.id)))]){
  const envoyees=suivi.envoyees.filter(l=>besoinDe(l.id)===id),ok=reponse.filter(r=>r.ok&&envoyees.some(l=>l.id===r.id));if(!ok.length)continue;
  const b=vue.besoins.find(x=>x.id===id),lignes=b&&lignesDe(vue,b);
  if(!b||empechement(vue,b,true)||JSON.stringify(envoi(b,lignes!))!==JSON.stringify(envoyees.map(({id:i,label,q,pu,n:m,g})=>({id:i,label,q,pu,n:m,...(g?{g}:{})})))){ignores.push(envoyees[0].g||envoyees[0].label);continue;}
  ecrire(b,lignes!.map(x=>{const r=ok.find(r=>r.id===id+'~'+x.id);if(!r)return x;cibles[r.id]={besoin:id,ligne:x.id};return{...x,libelle:r.label,quantite:r.q,prix:r.pu,montant:r.n};}));
 }
 // Une ligne ajoutée par la personne devient un nouveau besoin, sans date.
 for(const r of reponse.filter(r=>r.ok&&!suivi.envoyees.some(l=>l.id===r.id))){
  const b:Besoin={id:'bv-'+suivi.token.slice(0,8)+'-'+r.id,libelle:r.label,montant:r.n};
  vue={...vue,besoins:[...vue.besoins,b]};cibles[r.id]={besoin:b.id,ligne:r.id};
  ecrire(b,[{id:r.id,libelle:r.label,quantite:r.q,prix:r.pu,montant:r.n,versements:[]}]);
 }
 if(!Object.keys(cibles).length)throw Error('Ces besoins ont changé depuis l’envoi. Refaites une demande de validation.');
 const patch:Partial<AppStore>={};for(const k of Object.keys(vue) as (keyof AppStore)[])if(vue[k]!==root[k])(patch as Record<string,unknown>)[k]=vue[k];
 return{...patch,validationsListes:{...root.validationsListes,[cle]:{...suivi,etat:'execution',cibles,ignores}}};
}
