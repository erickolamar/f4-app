const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
const jours=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
/** Adaptation lexicale vers les règles mensuelles existantes (pas de nouveau
 * calcul de calendrier). Une phrase complète ne devient jamais un simple dimanche. */
export function lireRegleMensuelleTexte(texte:string){
 const n=norm(texte),m=n.match(/\bchaque\s+(premier|1er|deuxieme|2e|2eme)\s+(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)(?:\s+du mois)?\b/);
 if(m)return {texte:texte.slice(0,m.index)+texte.slice(m.index!+m[0].length),regle:{type:'jour_classe' as const,rang:(['premier','1er'].includes(m[1])?1:2) as 1|2,jour:jours.indexOf(m[2]) as 0|1|2|3|4|5|6}};
 const f=n.match(/\bchaque\s+fin (?:du|de) mois\b/);if(f)return {texte:texte.slice(0,f.index)+texte.slice(f.index!+f[0].length),regle:{type:'fin_mois' as const}};
}
