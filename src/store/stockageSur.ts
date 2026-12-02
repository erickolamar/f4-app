import AsyncStorage from '@react-native-async-storage/async-storage';
export type EtatOuverture={statut:'chargement'|'prete'|'erreur';message?:string;copieDifferee?:boolean};
let etat:EtatOuverture={statut:'chargement'};const abonnes=new Set<()=>void>();
export const etatOuverture=()=>etat;
export const suivreOuverture=(f:()=>void)=>{abonnes.add(f);return()=>{abonnes.delete(f);};};
function publier(v:EtatOuverture){etat=v;abonnes.forEach(f=>f());}
export function debutOuverture(){publier({statut:'chargement'});return(_:unknown,erreur?:unknown)=>{publier(erreur?{...etat,statut:'erreur',message:'La lecture des données locales n’a pas abouti. Aucun effacement n’a été effectué.'}:{...etat,statut:'prete'});};}
const copies=['miniF4-before-programmes-v1','miniF4-before-exploration-v1','miniF4-before-ecarts-v1','miniF4-before-revision-plan-v1','miniF4-before-focus-v1','miniF4-before-resultats-v1'];
export const stockageSur={...AsyncStorage,
 getItem:async(key:string)=>{
  const raw=await AsyncStorage.getItem(key);if(raw===null)return raw;
  const enveloppe=JSON.parse(raw);if(!enveloppe||typeof enveloppe.state!=='object'||!enveloppe.state||Array.isArray(enveloppe.state))throw Error('Format local non reconnu : original conservé.');
  if(enveloppe.version!==undefined&&enveloppe.version!==0)throw Error('Version locale non reconnue : original conservé.');
  for(const cle of ['charges','engagements','besoins','entrees','validations','reglements','journal','imprevus','investissements','epargnesRegulieres','revuesPeriodiques','constatsPlacements'])if(enveloppe.state[cle]!==undefined&&!Array.isArray(enveloppe.state[cle]))throw Error('Collection locale invalide : original conservé.');
  if(enveloppe.state.soldeActuel!==undefined&&(typeof enveloppe.state.soldeActuel!=='number'||!Number.isFinite(enveloppe.state.soldeActuel)))throw Error('Solde local invalide : original conservé.');
  for(const [objet,cles]of [[enveloppe.state.programmes,['items','lignes','mouvements','operations','evenements','rapports','commandes']],[enveloppe.state.suiviFinancier,['commandes','decisions','encaissements','traitementsEcheances']],[enveloppe.state.epargne,['transferts']]] as [any,string[]][])if(objet)for(const cle of cles)if(objet[cle]!==undefined&&!Array.isArray(objet[cle]))throw Error('Collection locale invalide : original conservé.');
  for(const vs of [enveloppe.state.revuesPeriodiques,enveloppe.state.constatsPlacements])if(vs?.some((v:any)=>v?.version!==1))throw Error('Version de bilan ou de placement non reconnue : original conservé.');
  // Une sauvegarde secondaire ne doit jamais empêcher la lecture de la source intacte.
  for(const copie of copies){try{if(!(await AsyncStorage.getItem(copie)))await AsyncStorage.setItem(copie,raw);}catch{publier({...etat,copieDifferee:true});break;}}
  return raw;
 },
 setItem:async(key:string,value:string)=>{if(etat.statut!=='prete')throw Error('Écriture bloquée tant que les données locales ne sont pas relues.');await AsyncStorage.setItem(key,value);},
 // Lecture brute uniquement : utile même si le JSON est invalide, sans le remplacer.
};
export async function lireSauvegardeBrute(){const lignes=await AsyncStorage.multiGet(['miniF4-storage-v2',...copies]);return JSON.stringify({format:'f4-sauvegarde-brute',date:new Date().toISOString(),stockage:Object.fromEntries(lignes)},null,2);}
