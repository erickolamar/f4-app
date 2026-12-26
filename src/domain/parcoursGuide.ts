/** Les choix d’ajustement du parcours guidé, tirés des postes réellement déclarés.
 * Chaque choix est une mesure ordinaire du plan d’ajustement : le même moteur en calcule l’effet. */
import type {AppStore} from '../store/useAppStore';
import type {ModificationPlan,PlanAjustement} from './ajustements';
import type {ResultatsFinanciers} from './resultats';
import {arrondi,dateLocale,jourISO} from '../programmes/finance';

export type Volet='tenir'|'securiser'|'equilibrer';
export type R='reporter'|'repartir'|'reduire'|'retirer'|'renforcer'|'puiser';
/** `saisie` : F4 ne propose aucun montant qu’il ne connaît pas, c’est l’utilisateur qui le donne. */
export interface Choix {id:string;r:R;titre:string;detail:string;mesures?:ModificationPlan[];saisie?:{aide:string;mesures:(montant:number)=>ModificationPlan[]}}
export const prefixe=(v:Volet)=>'guide-'+v+'-';
export const TITRES_R:Record<R,string>={reporter:'Reporter',repartir:'Répartir',reduire:'Réduire',retirer:'Retirer',renforcer:'Renforcer les revenus',puiser:'Puiser dans la réserve'};

const veille=(iso:string)=>{const d=dateLocale(iso);d.setDate(d.getDate()-1);return jourISO(d);};
const F=(n:number)=>Math.round(n).toLocaleString('fr-FR')+' F';
const jour=(iso:string)=>dateLocale(iso).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});

/** La première entrée d’argent après le jour difficile : c’est elle qui permet de reporter. */
export function prochaineEntree(r:ResultatsFinanciers,apresISO:string){return r.diagnostic.serie.find(j=>j.iso>apresISO&&j.entrees>0)?.iso;}

export function choixDuVolet(root:AppStore,r:ResultatsFinanciers,p:PlanAjustement,volet:Volet,manque:number):Choix[]{
 const id=(rang:string)=>prefixe(volet)+rang,liste:Choix[]=[];
 const risque=r.analyse.dateRisqueISO||undefined,entree=risque?prochaineEntree(r,risque):undefined;
 const avantEntree=(iso:string)=>!entree||iso<entree;
 const libres=r.plan.echeances.filter(e=>e.reste>0&&e.paye===0&&!e.budget&&!e.dateInactive&&e.dateISO>=p.debutISO&&e.dateISO<=p.finISO&&['charge','besoin','engagement'].includes(e.source.type));
 const utiles=risque?libres.filter(e=>e.dateISO<=risque||avantEntree(e.dateISO)).sort((a,b)=>b.reste-a.reste):[];
 const plusGros=utiles[0];
 const cible=(e:typeof libres[number])=>({type:e.source.type as 'charge',id:e.source.id,dateISO:e.source.dateISO});
 if(volet==='tenir'&&plusGros&&entree&&entree<=p.finISO){
  liste.push({id:id('reporter'),r:'reporter',titre:TITRES_R.reporter,detail:plusGros.libelle+' ('+F(plusGros.reste)+') au '+jour(entree)+', jour de votre prochaine entrée',
   mesures:[{id:id('reporter'),cible:cible(plusGros),libelle:plusGros.libelle,montant:plusGros.reste,nouvelleDateISO:entree,motif:'Tenir jusqu’à la prochaine entrée'}]});
  const moitie=Math.ceil(plusGros.reste/2);
  if(plusGros.reste-moitie>0)liste.push({id:id('repartir'),r:'repartir',titre:TITRES_R.repartir,detail:plusGros.libelle+' en deux : '+F(moitie)+' le '+jour(plusGros.dateISO)+', '+F(plusGros.reste-moitie)+' le '+jour(entree),
   mesures:[{id:id('repartir'),cible:cible(plusGros),libelle:plusGros.libelle,montant:plusGros.reste,fractions:[{dateISO:plusGros.dateISO,montant:moitie},{dateISO:entree,montant:arrondi(plusGros.reste-moitie)}],motif:'Répartir pour tenir'}]});
 }
 // Réduire : les dépenses récurrentes, les plus lourdes d’abord. Le nouveau montant est saisi.
 const recurrentes=root.charges.filter(c=>!c.budget&&!c.echelonne&&c.periode!=='Ponctuel'&&c.montant>0)
  .map(c=>({c,es:libres.filter(e=>e.source.type==='charge'&&e.source.id===c.id&&(volet!=='tenir'||avantEntree(e.dateISO)))}))
  // Un poste déjà réduit à une étape précédente n’est pas proposé une seconde fois.
  .filter(x=>x.es.length&&!(volet==='equilibrer'&&p.modifications.some(m=>m.id.startsWith('guide-securiser-reduire-'+x.c.id)))).sort((a,b)=>b.es.reduce((n,e)=>n+e.reste,0)-a.es.reduce((n,e)=>n+e.reste,0)).slice(0,volet==='tenir'?1:2);
 for(const {c,es} of recurrentes){
  liste.push({id:id('reduire-'+c.id),r:'reduire',titre:'Réduire · '+c.libelle,detail:F(c.montant)+' aujourd’hui'+(volet==='tenir'&&entree?' · jusqu’au '+jour(veille(entree)):''),
   saisie:{aide:'Nouveau montant',mesures:montant=>volet==='equilibrer'?[{id:id('reduire-'+c.id),cible:{type:'charge' as const,id:c.id},libelle:c.libelle,montant,durable:{dateEffet:p.debutISO},motif:'Train de vie revu'}]:es.map(e=>({id:id('reduire-'+c.id)+'-'+e.source.dateISO,cible:{type:'charge' as const,id:c.id,dateISO:e.source.dateISO},libelle:c.libelle,montant,motif:'Réduction choisie'}))}});
 }
 const retirable=(volet==='tenir'?utiles:libres).find(e=>e.source.type==='charge'&&root.charges.some(c=>c.id===e.source.id&&!c.echelonne&&c.type!=='Fixe'));
 if(retirable&&volet!=='equilibrer')liste.push({id:id('retirer'),r:'retirer',titre:TITRES_R.retirer,detail:'Ne pas faire « '+retirable.libelle+' » du '+jour(retirable.dateISO)+' ('+F(retirable.reste)+')',
  mesures:[{id:id('retirer'),cible:cible(retirable),libelle:retirable.libelle,montant:0,motif:'Dépense retirée'}]});
 const arrivee=volet==='tenir'&&risque?risque:p.debutISO;
 const revenu=(nature:'entree'|'epargne',montant:number,dateISO:string,libelle:string,compteEpargneId?:string):ModificationPlan=>{const cle=id(nature==='entree'?'renforcer':'puiser-'+compteEpargneId);return{id:cle,cible:{type:'entree',id:cle+'-'+p.id},libelle,montant,motif:libelle,ressource:{nature,dateISO,certain:true,source:libelle,...(compteEpargneId?{compteEpargneId}:{})}};};
 // Un revenu ponctuel ne change pas le train de vie : il n’est proposé que pour tenir ou sécuriser.
 if(volet!=='equilibrer')liste.push({id:id('renforcer'),r:'renforcer',titre:TITRES_R.renforcer,detail:'Une entrée d’argent que vous êtes sûr de recevoir'+(volet==='tenir'&&risque?' avant le '+jour(risque):''),
  saisie:{aide:'Montant attendu',mesures:montant=>[revenu('entree',montant,arrivee,'Entrée en plus')]}});
 // Puiser : dernier recours, l’épargne personnelle seulement, jamais un argent confié.
 if(volet==='tenir'&&manque>0&&risque)for(const c of root.comptabilite?.comptes.filter(c=>c.nature==='epargne'&&!c.aAutrui&&c.solde>0)||[]){
  const montant=Math.min(manque,c.solde);
  liste.push({id:id('puiser-'+c.id),r:'puiser',titre:'Puiser dans « '+c.nom+' »',detail:'Dernier recours · prévoir '+F(montant)+' vers le courant, il resterait '+F(c.solde-montant),mesures:[revenu('epargne',montant,risque,'Retrait prévu · '+c.nom,c.id)]});
 }
 return liste;
}
/** Les mesures déjà choisies pour un choix donné. */
export const mesuresChoisies=(p:PlanAjustement,choix:string)=>p.modifications.filter(m=>m.id===choix||m.id.startsWith(choix+'-'));
