export type StyleIcones='elegant'|'ludique'|'minimal'|'sans';
export type DessinCategorie='repas'|'voiture'|'bus'|'moto'|'taxi'|'logement'|'internet'|'sante'|'education'|'portefeuille'|'vente'|'tirelire'|'coffre'|'emprunt'|'engagement'|'programme'|'courses'|'autre';
export interface PreferencesIcones {style:StyleIcones;categories:Record<string,DessinCategorie>}
export const stylesIcones:StyleIcones[]=['elegant','ludique','minimal','sans'];
export const dessinsCategories:{id:DessinCategorie;label:string}[]=[{id:'repas',label:'Couverts'},{id:'voiture',label:'Voiture'},{id:'bus',label:'Bus'},{id:'moto',label:'Moto'},{id:'taxi',label:'Taxi'},{id:'logement',label:'Maison'},{id:'internet',label:'Wi-Fi'},{id:'sante',label:'Santé'},{id:'education',label:'Livre'},{id:'portefeuille',label:'Portefeuille'},{id:'vente',label:'Progression'},{id:'tirelire',label:'Tirelire'},{id:'coffre',label:'Coffre'},{id:'emprunt',label:'Poignée de main'},{id:'engagement',label:'Document'},{id:'programme',label:'Programme'},{id:'courses',label:'Courses'},{id:'autre',label:'Reçu'}];
export const cleCategorie=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
export function styleIcones(p?:Partial<PreferencesIcones>):StyleIcones{return stylesIcones.includes(p?.style as StyleIcones)?p!.style!:'elegant';}
export function dessinCategorie(categorie:string,p?:Partial<PreferencesIcones>):DessinCategorie{
 const v=cleCategorie(categorie),choisi=p?.categories?.[v];if(dessinsCategories.some(d=>d.id===choisi))return choisi!;
 const defaut=(()=>{
 if(/repas|aliment|restaurant|nourriture|dejeuner/.test(v))return 'repas';
 if(/transport|taxi|voiture|carburant|moto/.test(v))return 'voiture';
 if(/loyer|logement|maison/.test(v))return 'logement';
 if(/internet|wifi|telephone|recharge/.test(v))return 'internet';
 if(/sante|medical|pharmacie/.test(v))return 'sante';
 if(/education|ecole|formation/.test(v))return 'education';
 if(/epargne|reserve/.test(v))return 'tirelire';
 if(/emprunt|preteur|pret /.test(v))return 'emprunt';
 if(/engagement|dette/.test(v))return 'engagement';
 if(/programme|projet|mini f4/.test(v))return 'programme';
 if(/vente/.test(v))return 'vente';
 if(/salaire|revenu|prime|entree/.test(v))return 'portefeuille';
 if(/course|achat/.test(v))return 'courses';
 return 'autre';
 })();
 const canon:Partial<Record<DessinCategorie,string>>={repas:'repas',voiture:'transport',logement:'logement',internet:'internet',sante:'sante',education:'education',tirelire:'epargne',emprunt:'emprunt',engagement:'engagement',programme:'programme',vente:'vente',portefeuille:'salaire',courses:'courses'};
 const personnalise=p?.categories?.[canon[defaut]||v];
 return dessinsCategories.some(d=>d.id===personnalise)?personnalise!:defaut;
}
