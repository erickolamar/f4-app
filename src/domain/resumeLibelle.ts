/** Au-delà de cette longueur, le libellé est résumé et la phrase entière va dans « Observation ». */
export const LIBELLE_MAX=34;
const VIDES=new Set('a à au aux avec chez comme compris comprise dans de des du elle en et il la le les leur ma mes mon nos notre ou par pour sa ses son sur ta tes ton un une vers y l d qui que dont aussi tout toute tous'.split(' '));
const LIEUX=new Set(['dans','à','au','chez','vers']);
const nu=(m:string)=>m.replace(/^[ld][’']/i,'').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');
const coupe=(t:string,max:number)=>{if(t.length<=max)return t;const c=t.slice(0,max+1),i=c.lastIndexOf(' ');return (i>8?c.slice(0,i):t.slice(0,max)).replace(/[\s,;·-]+$/,'');};

/**
 * Résumé par règles simples, sur l’appareil : l’action et son objet, puis le lieu, puis la personne.
 * « Réparation de la fuite d’eau dans la cuisine avec le plombier Paul » → « Réparation fuite cuisine · Paul ».
 */
export function resumerLibelle(texte:string,max=LIBELLE_MAX):string{
 const entier=texte.replace(/\s+/g,' ').trim();if(entier.length<=max)return entier;
 const mots=entier.split(' ').map(brut=>({brut,mot:nu(brut),complement:/^d[’']/i.test(brut),fin:/[,;:.!?()]$/.test(brut)})).filter(m=>m.mot);
 const utile=(m:{mot:string})=>!VIDES.has(m.mot.toLocaleLowerCase('fr'));
 const personne=mots.find((m,i)=>i>0&&/^\p{Lu}\p{Ll}+/u.test(m.mot)&&utile(m))?.mot;
 let lieu:string|undefined;for(let i=0;i<mots.length-1&&!lieu;i++)if(LIEUX.has(mots[i].mot.toLocaleLowerCase('fr'))){const suite=mots.slice(i+1,i+4).find(utile)?.mot;if(suite&&suite!==personne)lieu=suite;}
 const tete:string[]=[];const limite=lieu||personne?2:4;
 for(const m of mots){if(!utile(m)||m.mot===personne||m.mot===lieu||m.complement&&tete.length)continue;tete.push(m.mot);if(tete.length>=limite||m.fin&&tete.length>1)break;}
 const base=[...tete,...(lieu?[lieu]:[])].join(' ')||entier;
 const fin=personne?' · '+personne:'';
 const resume=coupe(base,max-fin.length)+fin;
 return resume.charAt(0).toLocaleUpperCase('fr')+resume.slice(1);
}
