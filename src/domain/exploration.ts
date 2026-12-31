import type {AppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from './resultats';
import {preparerProjectionProgrammes,arrondi,dateLocale,jourISO} from '../programmes/finance';
import {bornesPeriode,type PeriodeVue} from './periode';
export type RubriqueFlux='charge'|'engagement'|'besoin'|'entree'|'epargne'|'investissement'|'programme';
export interface CibleAjustement {type:RubriqueFlux;id:string;dateISO?:string}
export interface FluxExplication {compteGestionId?:string;sourceCompte?:CibleAjustement;budget?:import('./budgetsFinanciers').ReferenceBudget;cle:string;dateISO:string;libelle:string;montant:number;sens:'entree'|'sortie';compartiment:'depenses'|'entrees'|'epargne'|'placements';rubrique:RubriqueFlux;categorie:string;source?:CibleAjustement;cleEcheance?:string;explication:string}
export interface NoeudExplication {id:string;titre:string;montant:number;flux:FluxExplication[];enfants:NoeudExplication[];source?:CibleAjustement;cleEcheance?:string}
const noms:Record<RubriqueFlux,string>={charge:'Charges',engagement:'Engagements',besoin:'Besoins',entree:'Entrées',epargne:'Épargne',investissement:'Placements',programme:'Programmes et transferts'};
export function fenetreExploration(vue:PeriodeVue|'periode',reference:string,r:Pick<ResultatsFinanciers,'referenceISO'|'finISO'>){if(vue==='periode')return{debutISO:r.referenceISO,finISO:r.finISO};const b=bornesPeriode(vue,dateLocale(reference));return{debutISO:jourISO(b.debut)>r.referenceISO?jourISO(b.debut):r.referenceISO,finISO:jourISO(b.fin)<r.finISO?jourISO(b.fin):r.finISO};}
/** Chaque feuille reprend un mouvement daté du moteur ; aucune moyenne ni montant fabriqué. */
export function fluxExplication(store:AppStore,r:{referenceISO:string;diagnostic:ResultatsFinanciers['diagnostic'];plan:Pick<ResultatsFinanciers['plan'],'echeances'>}):FluxExplication[]{
 const utilises=new Set<unknown>();
 const parDate=new Map<string,typeof r.plan.echeances>();
 for(const e of r.plan.echeances){if(e.reste<=0)continue;const ancien=e.dateISO<r.referenceISO,k=(ancien?r.referenceISO:e.dateISO)+'|'+e.libelle+(ancien?' · impayé':'');parDate.set(k,[...(parDate.get(k)||[]),e]);}

 const programmes=preparerProjectionProgrammes({charges:store.charges,entrees:store.entrees,engagements:store.engagements,besoins:store.besoins,soldeInitial:store.soldeActuel},store.programmes).fluxProgrammes||[];
 return r.diagnostic.serie.flatMap(j=>j.details.filter(x=>x.montant>0).map((x,index)=>{
  const es=(parDate.get(j.iso+'|'+x.libelle)||[]).filter(e=>(e.libelle===x.libelle&&(store.contexteMini||e.source.type===x.type)||j.iso===r.referenceISO&&e.dateISO<r.referenceISO&&x.libelle===e.libelle+' · impayé')&&(e.dateISO===j.iso||j.iso===r.referenceISO&&e.dateISO<r.referenceISO)&&e.reste>0&&(!x.sourceId||e.source.id===x.sourceId));
  const depense=x.type!=='entree'&&x.type!=='epargne'&&x.type!=='investissement';
  const e=depense&&es.length===1?es[0]:undefined;
  const programme=x.type==='programme'?programmes.filter(f=>(f.dateISO<r.referenceISO?r.referenceISO:f.dateISO)===j.iso&&f.libelle===x.libelle&&f.montant===x.montant):[];
  const fp=x.programme||programme.find(f=>!utilises.has(f));if(fp)utilises.add(fp);
  const sens=fp?.sens||(x.type==='entree'?'entree':'sortie');
  const compartiment:FluxExplication['compartiment']=sens==='entree'?'entrees':x.type==='epargne'?'epargne':x.type==='investissement'||fp?.nature==='financement'?'placements':'depenses';
  const rubrique:RubriqueFlux=e?.source.type||(x.type==='epargne'&&!store.epargnesRegulieres.some(r=>r.libelle===x.libelle)&&store.investissements.some(i=>i.type==='epargne_programmee'&&i.libelle===x.libelle)?'investissement':x.type);
  const liste=rubrique==='charge'?store.charges:rubrique==='engagement'?store.engagements:rubrique==='besoin'?store.besoins:rubrique==='entree'?store.entrees:rubrique==='epargne'?store.epargnesRegulieres:rubrique==='investissement'?store.investissements:[];
  const candidats=liste.filter(p=>p.libelle===x.libelle);
  const objet=e?liste.find(p=>p.id===e.source.id):candidats.length===1?candidats[0]:undefined;
  const source=x.sourceId?{type:'charge' as const,id:x.sourceId,dateISO:j.iso}:fp?{type:'programme' as const,id:fp.programmeId,dateISO:j.iso}:e?{type:e.source.type,id:e.source.id,dateISO:e.source.dateISO}:objet?{type:rubrique,id:objet.id,dateISO:j.iso}:undefined;
  return{...(fp?.compteGestionId?{compteGestionId:fp.compteGestionId}:{}),...(fp?.sourceCompte?{sourceCompte:fp.sourceCompte}:{}),budget:x.budget,cle:j.iso+'|'+index,dateISO:j.iso,libelle:x.libelle,montant:x.montant,sens,compartiment,rubrique,categorie:(objet as {categorie?:string})?.categorie||noms[rubrique],source,cleEcheance:e?.cle,explication:x.budget?.reserve?'Part non affectée du budget, protégée dans le disponible prévisionnel. Aucune dépense réelle n’est supposée.':x.budget?'Utilisation prévue de l’enveloppe restante ; ce montant ne constitue pas une dette quotidienne.':e?'Reste de l’échéance datée, après prise en compte des paiements et décisions connus.':x.type==='programme'?'Mouvement du programme repris par le moteur F4. Son sens se vérifie dans les détails de la projection.':'Montant daté de la projection, issu du poste déclaré.'};
 }));
}
function grouper(flux:FluxExplication[],cle:(f:FluxExplication)=>string,titre:(f:FluxExplication)=>string,etage:number):NoeudExplication[]{
 const groupes=new Map<string,FluxExplication[]>();for(const f of flux){const k=cle(f);groupes.set(k,[...(groupes.get(k)||[]),f]);}
 return [...groupes].map(([id,fs])=>({id,titre:titre(fs[0]),montant:arrondi(fs.reduce((n,f)=>n+f.montant,0)),flux:fs,enfants:etage===0?grouper(fs,f=>f.categorie,f=>f.categorie,1):etage===1?grouper(fs,f=>f.source?f.source.type+'|'+f.source.id:f.libelle,f=>f.libelle,2):fs.map(f=>({id:f.cle,titre:f.dateISO,montant:f.montant,flux:[f],enfants:[],source:f.source,cleEcheance:f.cleEcheance})),source:etage===2&&fs[0].source&&fs.every(f=>f.source?.id===fs[0].source?.id)?{...fs[0].source,dateISO:undefined}:undefined})).sort((a,b)=>b.montant-a.montant||a.titre.localeCompare(b.titre));
}
export function arbreExplication(flux:FluxExplication[],type:'depenses'|'entrees'|'epargne'|'placements'|'tous'):NoeudExplication{
 const fs=flux.filter(f=>type==='tous'||f.compartiment===type);
 return{id:type,titre:({depenses:'Dépenses',entrees:'Entrées prévues',epargne:'Épargne prévue',placements:'Placements prévus',tous:'Mouvements de la projection'})[type],montant:arrondi(fs.reduce((n,f)=>n+f.montant,0)),flux:fs,enfants:grouper(fs,f=>f.rubrique,f=>noms[f.rubrique],0).map(compacterNoeud)};
}

/** Archive compacte : caractéristiques du poste une seule fois, dates et montants séparés. */
export type ArchiveFlux={poste:Omit<FluxExplication,'cle'|'dateISO'|'montant'|'cleEcheance'>;dates:[string,number,string?][]}[];
export function archiverFlux(flux:FluxExplication[]):ArchiveFlux{const map=new Map<string,ArchiveFlux[number]>();for(const f of flux){const {cle,dateISO,montant,cleEcheance,...poste}=f;const stable={...poste,source:poste.source?{type:poste.source.type,id:poste.source.id}:undefined},key=JSON.stringify(stable);const g:ArchiveFlux[number]=map.get(key)||{poste:stable,dates:[]};g.dates.push([dateISO,montant,cleEcheance]);map.set(key,g);}return [...map.values()];}
export function lireArchiveFlux(archive:ArchiveFlux):FluxExplication[]{return archive.flatMap((g,i)=>g.dates.map(([dateISO,montant,cleEcheance],n)=>({...g.poste,cle:'archive-'+i+'-'+n,dateISO,montant,cleEcheance,source:g.poste.source?{...g.poste.source,dateISO}:undefined})));}

function compacterNoeud(n:NoeudExplication):NoeudExplication{let enfants=n.enfants.map(compacterNoeud),source=n.source;while(enfants.length===1&&enfants[0].titre===n.titre&&enfants[0].enfants.length){source=source||enfants[0].source;enfants=enfants[0].enfants;}return{...n,enfants,source};}

export function fluxReste(store:AppStore,r:ResultatsFinanciers):FluxExplication[]{return r.plan.echeances.filter(e=>e.reste>0).map((e):FluxExplication=>{const liste=e.source.type==='charge'?store.charges:e.source.type==='besoin'?store.besoins:store.engagements,cfg=liste.find(x=>x.id===e.source.id);return{cle:e.cle,dateISO:e.dateISO<r.referenceISO?r.referenceISO:e.dateISO,libelle:e.libelle,montant:e.reste,sens:'sortie',compartiment:'depenses',rubrique:e.source.type,categorie:(cfg as {categorie?:string})?.categorie||noms[e.source.type],source:{type:e.source.type,id:e.source.id,dateISO:e.source.dateISO},cleEcheance:e.cle,explication:e.dateISO<r.referenceISO?'Échéance échue le '+e.dateISO+', prise en compte au départ de la projection ; aucun paiement n’est supposé.':'Reste dû de l’échéance après ses paiements et décisions enregistrés.'};}).concat((r.plan.versements||[]).map(v=>({cle:v.cle,dateISO:v.dateISO,libelle:v.libelle,montant:v.montant,sens:'sortie' as const,compartiment:'depenses' as const,rubrique:'epargne' as const,categorie:v.type==='epargne'?'Épargne programmée':'Cotisations',explication:'Versement prévu sur la période : il sort du solde courant.'} as FluxExplication)));}
