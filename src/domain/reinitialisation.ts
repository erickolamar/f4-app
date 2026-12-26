import type {AppStore} from '../store/useAppStore';

export type PartieF4='entrees'|'depenses'|'plan';
export const PARTIES_F4:{id:PartieF4;label:string;detail:string}[]=[
 {id:'entrees',label:'Les entrées',detail:'Vos revenus, reçus et prévus'},
 {id:'depenses',label:'Les dépenses saisies',detail:'L’historique, en gardant le plan'},
 {id:'plan',label:'Le plan',detail:'Les prévisions, en gardant l’historique'},
];
const lie=(s:AppStore,type:string,id:string)=>s.programmes?.items?.some(p=>p.source?.type===type&&p.source.id===id);

/** Ce qui disparaîtra, annoncé avant de confirmer. */
export function contenuPartie(s:AppStore,partie:PartieF4):string[]{
 const n=(x:number,un:string,plusieurs:string)=>x+' '+(x>1?plusieurs:un);
 if(partie==='entrees')return [n(s.entrees.length,'entrée prévue','entrées prévues'),n(s.suiviFinancier?.encaissements?.length||0,'encaissement','encaissements')];
 if(partie==='depenses')return [n(s.validations.length+s.reglements.length,'dépense enregistrée','dépenses enregistrées'),n(Object.values(s.listesDepenses||{}).filter(l=>!l.source).length,'liste libre','listes libres')];
 return [n(s.charges.filter(c=>!lie(s,'charge',c.id)).length,'charge','charges'),n(s.engagements.filter(e=>!lie(s,'engagement',e.id)).length,'engagement','engagements'),n(s.besoins.filter(b=>!lie(s,'besoin',b.id)).length,'besoin','besoins')];
}

/**
 * Effacement partiel. Les soldes des comptes ne changent jamais ; les Mini F4 ne sont pas touchés.
 * Le plan conserve ce qui est déjà réglé (il est porté par les prévisions elles-mêmes).
 */
export function reinitialiserPartie(s:AppStore,partie:PartieF4):Partial<AppStore>{
 const journal=s.journal||[],suivi=s.suiviFinancier;
 const typeDe=(j:AppStore['journal'][number])=>(j.nouvelleValeur as {type?:string}|undefined)?.type;
 if(partie==='entrees'){
  return {entrees:s.entrees.filter(e=>lie(s,'entree',e.id)),suiviFinancier:{...suivi,encaissements:[]},journal:journal.filter(j=>typeDe(j)!=='encaisser'&&(j.typeObjet as string)!=='entree'),charges:s.charges.map(({financementEntreeId:_,...c}:any)=>c),engagements:s.engagements.map(({financementEntreeId:_,...e})=>e)};
 }
 if(partie==='depenses'){
  const listes=Object.fromEntries(Object.entries(s.listesDepenses||{}).filter(([,l])=>l.source));
  // Le reste dû est déjà porté par la prévision (montant diminué, avances) : il devient sa nouvelle référence.
  const repartir=(es:any[]|undefined)=>es?.map(({montantInitial:_,...e})=>e);
  const solder=(x:any)=>{const {montantInitial:_,...reste}=x;return reste.echeances?{...reste,echeances:repartir(reste.echeances)}:reste;};
  const paiements=['payer','annuler_paiement','corriger_paiement'];
  return {validations:[],reglements:[],imprevus:[],ajustementsSolde:[],detailsOperations:{},listesDepenses:listes,brouillonsListes:{},validationsListes:{},lotsSaisie:[],
   charges:s.charges.map(c=>c.echelonne?{...c,echeances:repartir(c.echeances) as typeof c.echeances}:c),engagements:s.engagements.map(solder),besoins:s.besoins.map(solder),
   journal:journal.filter(j=>!paiements.includes(typeDe(j)||'')),suiviFinancier:{...suivi,cloturesBudget:[]}};
 }
 // L’historique reste, sans réclamer le reste d’une prévision effacée.
 const validations=s.validations.map(v=>v.programmeId||!v.qualificationInitiale?v:{...v,qualificationInitiale:{...v.qualificationInitiale,affectations:v.qualificationInitiale.affectations.filter(x=>lie(s,x.source.type,x.source.id))}});
 return {validations,charges:s.charges.filter(c=>lie(s,'charge',c.id)),engagements:s.engagements.filter(e=>lie(s,'engagement',e.id)),besoins:s.besoins.filter(b=>lie(s,'besoin',b.id)),
  plansAjustement:[],revisionsPlan:[],diagnosticsPlan:[],impayesIgnores:[],epargnesRegulieres:[],suiviFinancier:{...suivi,decisions:[],verifications:[],traitementsEcheances:[],cloturesBudget:[]}};
}
