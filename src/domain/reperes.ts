/** Un repère : la dépense attend un événement au lieu d'une date. */
export type Repere=({type:'salaire';jour?:number}|{type:'chaque_salaire'}|{type:'cotisation'}|{type:'possible';limite?:string})&{part?:number;pourcent?:number;/** Entrée ou cotisation suivie. */ref?:string};
export const libelleRepere=(r:Repere)=>r.type==='salaire'?(r.jour===undefined?'Au prochain salaire':'Au salaire de '+['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][r.jour]):r.type==='chaque_salaire'?'À chaque salaire':r.type==='cotisation'?'À la cotisation':'Quand la situation le permet';
