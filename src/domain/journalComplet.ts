import type {AppStore,JournalEntry} from '../store/useAppStore';
/** Complète les anciens chemins sans effacer leurs journaux et sans écrire de monnaie. */
export function completerJournal(avant:AppStore,patch:Partial<AppStore>):JournalEntry[]{
 const courant=patch.journal||avant.journal,nouveaux=courant.slice(avant.journal.length),ajouts:JournalEntry[]=[];
 const rubriques=[['charges','charge'],['engagements','engagement'],['besoins','besoin'],['entrees','entree'],['investissements','investissement'],['epargnesRegulieres','epargne'],['imprevus','imprevu'],['validations','validation']] as const;
 for(const [cle,typeObjet]of rubriques){if(!patch[cle]||patch[cle]===avant[cle])continue;const a=avant[cle] as any[],b=patch[cle] as any[];for(const id of new Set([...a,...b].map(x=>x.id))){const x=a.find(x=>x.id===id),y=b.find(x=>x.id===id);if(JSON.stringify(x)===JSON.stringify(y)||nouveaux.some(j=>j.ancienneValeur?.id===id||j.nouvelleValeur?.id===id||j.id===id))continue;ajouts.push({id:'trace-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),dateHeure:new Date().toISOString(),typeObjet,libelle:(y||x).libelle||'Mise à jour',ancienneValeur:x||null,nouvelleValeur:y?{...y,...(y.programmeId?{contexte:y.programmeId}:{})}:null,commentaire:y?x?'Modification enregistrée':'Création enregistrée':'Retrait enregistré ; ancienne valeur conservée'});}}
 return ajouts.length?[...courant,...ajouts]:courant;
}
