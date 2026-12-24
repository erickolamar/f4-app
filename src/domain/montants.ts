/** Écriture des montants : M à partir d'un million, K dans les petites cases à partir de 10 000. */
const separer=(n:number,decimales=0)=>n.toLocaleString('fr-FR',{maximumFractionDigits:decimales}).replace(/[\u202f\u00a0]/g,' ');
export const montantComplet=(n:number)=>(n<0?'− ':'')+separer(Math.round(Math.abs(n)));
export const montantLisible=(n:number)=>Math.abs(n)>=1e6?(n<0?'− ':'')+separer(Math.abs(n)/1e6,2)+' M':montantComplet(n);
export const montantPetit=(n:number)=>Math.abs(n)>=1e4&&Math.abs(n)<1e6?(n<0?'− ':'')+separer(Math.abs(n)/1e3,2)+' K':montantLisible(n);
