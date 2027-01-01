import type {AppStore} from '../store/useAppStore';
import type {NatureSaisie} from './saisieRapide';
import type {OperationRapide} from './operationsRapides';
import type {ReferenceEcheance} from './resultatsTypes';
import type {ActiviteF4} from './historiqueOperations';
import type {EpingleLibre,PreferencesSaisie} from './saisieTypes';
import {operationsEffectuees} from './fenetreSuivi';
import {arbreEcarts,calculerEcartsPeriode} from './ecarts';
import {vueAjustement} from './ajustements';
import {cleEcheance,configurationChargePourDate,enumererEcheances} from './echeances';
import {periodesBudgets} from './budgetsFinanciers';
import {configurationEntreePourDate} from './versionsFinancieres';
import {arrondi,dateLocale,jourISO,occurrencesProgramme} from '../programmes/finance';
import {normaliserSaisie} from './saisieAvancee';

/** Lectures de la fenêtre Saisir. Rien n’est écrit, aucun montant n’est supposé. */
export interface SaisieRecente {/** Reste à payer : jour prévu du paiement, distinct du jour de l’achat. */prevueLe?:string;heure?:string;id:string;dateISO:string;enregistreLe:string;libelle:string;montant:number;sens:'entree'|'sortie';prevision:boolean;neutre?:boolean;categorie?:string;soldeApres?:number;operationId?:string;activite?:ActiviteF4}
/** Les prévisions préparées depuis Saisir portent leur instant de création dans leur identifiant. */
const instantSaisie=(id:string)=>{const m=/^saisie-([0-9a-z]+)-/.exec(id),t=m?parseInt(m[1],36):NaN;return Number.isFinite(t)&&t>0&&t<8.64e15?new Date(t).toISOString():undefined;};
export function saisiesRecentes(root:AppStore,contexte:string,reference=jourISO()):SaisieRecente[]{
 // Sans catégorie saisie, celle du poste réglé s’applique ; rien n’est déduit du libellé.
 const categoriePoste=(a:ActiviteF4)=>{const v=root.validations.find(v=>v.id===a.operationId),s=(v?.qualificationCourante||v?.qualificationInitiale)?.affectations[0]?.source,e=root.suiviFinancier.encaissements.find(e=>e.id===a.operationId)?.entreeId,o=root.programmes.operations.find(o=>o.id===a.operationId),id=s?.id||v?.chargeId||e||o?.ligneId;return id?root.detailsOperations?.[contexte+'|'+id]?.categorie||[...root.charges,...root.entrees].find(c=>c.id===id)?.categorie||root.programmes.lignes.find(l=>l.id===id)?.categorie:undefined;};
 // Un transfert entre comptes fait aussi sa ligne ; il ne compte ni en dépense ni en revenu.
 const faites=operationsEffectuees(root,contexte,reference).map(a=>a.type==='transfert'&&a.journalId?{...a,operationId:a.journalId}:a).filter(a=>a.operationId&&(a.sens==='entree'||a.sens==='sortie')&&!/^Annulation · /.test(a.libelle)).map((a,i)=>({id:a.id,dateISO:a.dateISO,enregistreLe:a.enregistreLe||a.dateISO+'T00:00:00.000Z',libelle:a.libelle,montant:a.montant,sens:a.sens,prevision:false,neutre:a.type==='transfert',categorie:a.categorie||categoriePoste(a),soldeApres:a.soldeApres,operationId:a.operationId,activite:a,ordre:i}));
 const annulees=new Set([...root.validations.filter(v=>v.annulePar||v.annulationDe).map(v=>v.id),...root.suiviFinancier.encaissements.filter(e=>e.annulePar||e.annulationDe).map(e=>e.id),...root.programmes.operations.filter(o=>o.annulationDe).flatMap(o=>[o.id,o.annulationDe!])]);
 const vue=vueAjustement(root,contexte);
 const prevues=[...vue.charges.map(c=>({c,sens:'sortie' as const,date:c.dateSpecifique||c.dateDebut||c.dateEffet})),...vue.entrees.map(c=>({c,sens:'entree' as const,date:c.dateSpecifique||c.dateDebut}))].flatMap(({c,sens,date},i)=>{const instant=instantSaisie(c.id);return instant&&date?[{id:'prevision|'+c.id,dateISO:date.slice(0,10),enregistreLe:instant,libelle:c.libelle,montant:c.montant,sens,prevision:true,categorie:root.detailsOperations?.[contexte+'|'+c.id]?.categorie||c.categorie,ordre:i}]:[];});
 // Le reste dû d’un paiement est sa propre ligne, à côté de ce qui a été payé.
 const restes=contexte!=='personnel'?[]:faites.flatMap((a,i)=>{const e=!annulees.has(a.operationId!)&&root.engagements.find(e=>e.id==='du-'+a.operationId);return e?[{id:'prevision|'+e.id,dateISO:a.dateISO,prevueLe:e.datePrevueRemb,enregistreLe:a.enregistreLe,libelle:e.libelle,montant:e.montant,sens:'sortie' as const,prevision:true,categorie:a.categorie,ordre:i-.5}]:[];});
 // Coffre et cotisation : l’argent change de place, chaque geste a sa ligne.
 const places=contexte!=='personnel'?[]:root.journal.flatMap((j,i)=>{const c=j.nouvelleValeur,coffre=c?.type==='coffre_alimenter',tontine=j.typeObjet==='investissement'&&/^(Versement|Tontine vers le courant) · /.test(j.libelle),montant=Math.abs(coffre?c.montant:tontine?j.differenceEstimee||0:0);
  return montant>0?[{id:'place|'+j.id,dateISO:jourISO(new Date(j.dateHeure)),enregistreLe:j.dateHeure,libelle:j.libelle,montant,sens:'sortie' as const,prevision:false,neutre:true,operationId:j.id,ordre:-i}]:[];});
 const vus=new Set<string>();
 return [...faites.filter(a=>!annulees.has(a.operationId!)),...places,...prevues,...restes].filter(a=>{const cle=(a as SaisieRecente).operationId||a.id;if(vus.has(cle))return false;vus.add(cle);return true;}).sort((a,b)=>b.enregistreLe.localeCompare(a.enregistreLe)||b.dateISO.localeCompare(a.dateISO)||a.ordre-b.ordre).map(({ordre:_,...a})=>{const h=root.detailsOperations?.[contexte+'|'+((a as SaisieRecente).operationId||a.id.replace(/^prevision\|/,''))]?.heure;return h?{...a,heure:h}:a;});
}
export type PeriodeRecentes='jour'|'semaine'|'tout';
export type TypeRecentes=''|'sortie'|'entree'|'prevue';
export interface FiltreRecentes {periode:PeriodeRecentes;type:TypeRecentes}
export const filtreRecentesDefaut:FiltreRecentes={periode:'jour',type:''};
export const lireFiltreRecentes=(v:unknown):FiltreRecentes=>{const f=(v||{}) as Partial<FiltreRecentes>;return{periode:['jour','semaine','tout'].includes(f.periode as string)?f.periode!:'jour',type:['','sortie','entree','prevue'].includes(f.type as string)?f.type!:''};};
const recul=(iso:string,n:number)=>{const d=dateLocale(iso);d.setDate(d.getDate()-n);return jourISO(d);};
/** Une prévision compte au jour où elle a été saisie ; une opération, au jour où elle a eu lieu. */
export const jourSaisie=(a:SaisieRecente)=>a.prevision?jourISO(new Date(a.enregistreLe)):a.dateISO;
export function filtrerRecentes(l:SaisieRecente[],f:FiltreRecentes,reference=jourISO()):SaisieRecente[]{
 const debut=f.periode==='tout'?'':f.periode==='semaine'?recul(reference,6):reference;
 return l.filter(a=>jourSaisie(a)>=debut&&(!f.type||(f.type==='prevue'?a.prevision:!a.prevision&&!a.neutre&&a.sens===f.type)));
}
export interface StatistiquesRecentes {lignes:number;depense:number;recu:number;eco:number|null;categorie?:{nom:string;part:number}}
export function statistiquesRecentes(root:AppStore,contexte:string,l:SaisieRecente[]):StatistiquesRecentes{
 const faites=l.filter(a=>!a.prevision&&!a.neutre),sorties=faites.filter(a=>a.sens==='sortie'),somme=(x:SaisieRecente[])=>arrondi(x.reduce((n,a)=>n+a.montant,0)),depense=somme(sorties);
 const cats=new Map<string,number>();for(const a of sorties)cats.set(a.categorie||'Non classé',(cats.get(a.categorie||'Non classé')||0)+a.montant);
 const tete=[...cats].sort((a,b)=>b[1]-a[1])[0];
 return{lignes:l.length,depense,recu:somme(faites.filter(a=>a.sens==='entree')),eco:ecoRecentes(root,contexte,sorties),categorie:tete&&depense>0?{nom:tete[0],part:Math.round(tete[1]/depense*100)}:undefined};
}
/** Éco : économies confirmées moins dépassements, rapportées au prévu des mêmes échéances.
 * Reprend les écarts de F4 : un paiement partiel n’est pas une économie, un achat hors plan n’entre pas dans le calcul. */
export function ecoRecentes(root:AppStore,contexte:string,sorties:SaisieRecente[]):number|null{
 if(!sorties.length)return null;
 const dates=sorties.map(a=>a.dateISO).sort(),ids=new Set(sorties.map(a=>a.operationId));
 const e=calculerEcartsPeriode(vueAjustement(root,contexte),dates[0],dates[dates.length-1]);
 const observations=e.observations.filter(o=>o.statut!=='hors_plan'&&o.statut!=='a_qualifier'&&(ids.has(o.validationId)||ids.has(root.validations.find(v=>v.id===o.validationId)?.operationProgrammeId)));
 const cles=new Set(observations.flatMap(o=>o.reference?.affectations.map(a=>cleEcheance(a.source))||[]));
 const prevu=arbreEcarts({...e,observations},'prevu').montant,economies=e.economies.filter(x=>cles.has(cleEcheance(x.source))).reduce((n,x)=>n+x.montant,0);
 return prevu>0?Math.round((economies-observations.reduce((n,o)=>n+o.depassement,0))/prevu*100):null;
}
export interface DetailOccurrence {prevu:number;paye:number;reste:number;budget:boolean;versements:{id:string;montant:number;instant?:string;dateISO:string}[]}
/** Ce qui est prévu, déjà payé et encore dû pour une seule occurrence. */
export function detailOccurrence(root:AppStore,contexte:string,r:OperationRapide,avecVersements=true):DetailOccurrence{
 const instant=(id:string)=>avecVersements?root.journal.find(j=>j.id===id)?.dateHeure||root.mouvementsSolde?.find(m=>m.source?.id===id||m.references.includes(id))?.dateHeure:undefined;
 const lignes=<T extends {id:string}>(l:T[],m:(v:T)=>number,d:(v:T)=>string)=>avecVersements?l.map(v=>({id:v.id,montant:m(v),dateISO:d(v),instant:instant(v.id)})):[];
 if(contexte!=='personnel'){
  const p=root.programmes.items.find(p=>p.id===contexte),o=p?occurrencesProgramme(root.programmes,p,r.dateISO,r.dateISO).find(o=>o.ligne.id===r.posteId&&o.dateISO===r.dateISO):undefined;
  const annulees=new Set(root.programmes.operations.flatMap(o=>o.annulationDe?[o.id,o.annulationDe]:[]));
  return{prevu:o?.prevu??r.montant,paye:o?.paye??0,reste:o?.reste??r.montant,budget:false,versements:lignes(root.programmes.operations.filter(x=>x.programmeId===contexte&&x.ligneId===r.posteId&&x.occurrenceISO===r.dateISO&&!annulees.has(x.id)),x=>x.montant,x=>x.dateISO)};
 }
 if(r.entreeId){
  const e=root.entrees.find(e=>e.id===r.entreeId),recus=(e?.receptions||[]).filter(x=>x.occurrenceISO===r.dateISO),paye=arrondi(recus.reduce((n,x)=>n+x.montant,0));
  return{prevu:e?configurationEntreePourDate(root,e,r.dateISO).montant:r.montant,paye,reste:r.montant,budget:false,versements:lignes(root.suiviFinancier.encaissements.filter(x=>x.entreeId===r.entreeId&&x.occurrenceISO===r.dateISO&&!x.annulePar&&!x.annulationDe),x=>x.montant,x=>x.dateISO)};
 }
 const s=r.source!,cle=cleEcheance(s);
 if(r.id.startsWith('budget|')){const b=periodesBudgets(root,r.dateISO,r.dateISO,jourISO()).find(b=>b.configuration.id===r.posteId);return{prevu:b?.etat.plafond??r.montant,paye:b?.etat.depense??0,reste:b?.etat.reste??r.montant,budget:true,versements:[]};}
 const e=enumererEcheances(root,r.dateISO,r.dateISO).find(e=>cleEcheance(e.source)===cle);
 const part=(v:AppStore['validations'][number])=>v.affectations?v.affectations.filter(a=>cleEcheance(a.source)===cle).reduce((n,a)=>n+a.montant,0):(v.typeSource||'charge')===s.type&&(v.chargeId===s.id||v.chargeId===s.type+':'+s.id)&&(v.occurrenceISO||v.date)===s.dateISO?v.montantReel:0;
 return{prevu:e?.prevu??r.montant,paye:e?.paye??0,reste:e?.reste??r.montant,budget:false,versements:lignes(root.validations.filter(v=>!v.annulePar&&!v.annulationDe&&part(v)>0),part,v=>v.date)};
}
export interface PosteEpinglable {cle:string;libelle:string;montant:number;nature:NatureSaisie;categorie?:string;posteId?:string;cible?:{type:ReferenceEcheance['type']|'entree';id:string}}
/** Postes du plan pour ce compte et ce type ; le montant est celui en vigueur à la date affichée. */
export function postesEpinglables(root:AppStore,contexte:string,nature:NatureSaisie,dateISO:string):PosteEpinglable[]{
 const poste=(type:ReferenceEcheance['type']|'entree',c:{id:string;libelle:string;montant:number;categorie?:string}):PosteEpinglable=>({cle:contexte+'|'+c.id,libelle:c.libelle,montant:c.montant,nature,categorie:root.detailsOperations?.[contexte+'|'+c.id]?.categorie||c.categorie,posteId:c.id,cible:{type,id:c.id}});
 const vue=vueAjustement(root,contexte);
 if(nature==='entree')return vue.entrees.filter(e=>!e.dejaRecue).map(e=>poste('entree',{...e,montant:configurationEntreePourDate(vue,e,dateISO).montant}));
 return [...vue.charges.map(c=>{const cfg=configurationChargePourDate(vue,c.id,dateISO)||c;return poste('charge',{...c,montant:cfg.budget?.suivi==='solde'?0:cfg.montant,categorie:cfg.categorie||c.categorie});}),...vue.besoins.filter(b=>!b.realise).map(b=>poste('besoin',b)),...vue.engagements.filter(e=>e.montant>0).map(e=>poste('engagement',e))];
}
const cleLibre=(e:EpingleLibre)=>e.contexte+'|libre|'+e.nature+'|'+normaliserSaisie(e.libelle);
/** Les épingles du plan disparaissent avec leur poste ; les épingles écrites à la main restent. Dernière épinglée d’abord. */
export function epinglesActives(postes:PosteEpinglable[],pref:Pick<PreferencesSaisie,'epingles'|'epinglesLibres'>,contexte:string,nature:NatureSaisie):PosteEpinglable[]{
 return pref.epingles.filter(cle=>cle.startsWith(contexte+'|')).flatMap(cle=>{const poste=postes.find(p=>p.cle===cle);if(poste)return[poste];const e=(pref.epinglesLibres||[]).find(e=>cleLibre(e)===cle&&e.contexte===contexte&&e.nature===nature);return e?[{cle,libelle:e.libelle,montant:e.montant,nature:e.nature,categorie:e.categorie}]:[];}).reverse();
}
export type ResultatEpingle=PosteEpinglable&{nouveau?:boolean};
/** Résultats au fil de l’écriture ; sans poste connu, la phrase elle-même peut être épinglée. */
export function chercherEpingles(phrase:string,lecture:{libelle:string;montant?:number;categorie?:string},postes:PosteEpinglable[],recentes:SaisieRecente[],actives:PosteEpinglable[],contexte:string,nature:NatureSaisie):{resultats:ResultatEpingle[];deja?:string;libre?:ResultatEpingle}{
 const prises=new Set(actives.map(a=>a.cle)),noms=new Set([...postes,...actives].map(p=>normaliserSaisie(p.libelle))),connus:ResultatEpingle[]=postes.filter(p=>!prises.has(p.cle));
 for(const r of recentes){const n=normaliserSaisie(r.libelle);if(r.prevision||r.sens!==nature||noms.has(n))continue;noms.add(n);connus.push({cle:cleLibre({contexte,nature,libelle:r.libelle,montant:r.montant}),libelle:r.libelle,montant:r.montant,nature,categorie:r.categorie,nouveau:true});}
 if(!phrase.trim())return{resultats:connus};
 const libelle=(lecture.montant?lecture.libelle:phrase).trim(),q=normaliserSaisie(libelle);if(!q)return{resultats:[]};
 const correspond=(nom:string)=>{const n=normaliserSaisie(nom);return n.startsWith(q)||n.split(' ').some(m=>m.startsWith(q));};
 const propre=libelle.charAt(0).toUpperCase()+libelle.slice(1),libre:ResultatEpingle={cle:cleLibre({contexte,nature,libelle:propre,montant:0}),libelle:propre,montant:lecture.montant||0,nature,categorie:lecture.categorie,nouveau:true},pris=[...connus,...actives].some(p=>normaliserSaisie(p.libelle)===q);
 const resultats=connus.filter(p=>correspond(p.libelle));if(resultats.length)return{resultats,...(pris?{}:{libre})};
 const deja=actives.find(p=>correspond(p.libelle));if(deja)return{resultats:[],deja:deja.libelle};
 return{resultats:[libre]};
}
/** Recherche discrète : trois lignes au plus, la phrase elle-même en dernier si elle n’est pas déjà connue. */
export const lignesEpingles=(r:{resultats:ResultatEpingle[];libre?:ResultatEpingle})=>r.libre?[...r.resultats.slice(0,2),r.libre]:r.resultats.slice(0,3);
/** Changement de préférence seulement : le plan n’est pas modifié. */
export function basculerEpingle(pref:Pick<PreferencesSaisie,'epingles'|'epinglesLibres'>,p:PosteEpinglable,contexte:string):Pick<PreferencesSaisie,'epingles'|'epinglesLibres'>{
 const active=pref.epingles.includes(p.cle),epingles=active?pref.epingles.filter(c=>c!==p.cle):[...pref.epingles,p.cle];
 if(p.posteId)return{epingles,epinglesLibres:pref.epinglesLibres};
 // L’ordre d’épinglage est commun ; le contenu d’une épingle libre est gardé à part.
 const libres=(pref.epinglesLibres||[]).filter(e=>cleLibre(e)!==p.cle);
 return{epingles,epinglesLibres:active?libres:[...libres,{contexte,nature:p.nature,libelle:p.libelle,montant:p.montant,...(p.categorie?{categorie:p.categorie}:{})}]};
}
export const montantCourt=(n:number)=>n<1000?n.toLocaleString('fr-FR'):n<1e6?(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+'K':(n/1e6).toLocaleString('fr-FR',{maximumFractionDigits:2})+'M';
