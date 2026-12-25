/** Hors navigateur, la connexion n’existe pas encore : F4 s’ouvre sans compte. */
export type Compte={nom:string;email:string};
export const connexionRequise=false;
export function useCompte():Compte|null{return null;}
export async function deconnecter():Promise<void>{}
export async function connecterGoogle():Promise<{ok:true;prenom:string}|{ok:false;message:string}>{return {ok:false,message:'La connexion Google n’est pas encore disponible ici.'};}
