/** « + Cotisation » : une seule façon de créer, dans Saisir. Les fenêtres ouvertes se ferment, l’application ouvre Saisir. */
const ecouteurs=new Set<()=>void>();
export function demanderCotisation(){[...ecouteurs].forEach(f=>f());}
export function ecouterCotisation(f:()=>void){ecouteurs.add(f);return()=>{ecouteurs.delete(f);};}
