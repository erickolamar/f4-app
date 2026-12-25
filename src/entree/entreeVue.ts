/** L’entrée n’est montrée qu’une fois par appareil. */
const CLE='f4-entree-v1';
export function entreeDejaVue():boolean{try{return !!globalThis.localStorage?.getItem(CLE);}catch{return false;}}
export function retenirEntree(prenom:string){try{globalThis.localStorage?.setItem(CLE,JSON.stringify({prenom}));}catch{/* stockage indisponible : l’entrée sera revue */}}
