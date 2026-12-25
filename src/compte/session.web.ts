/** Session du compte sur cet appareil.
 *  La session retenue ouvre F4 aussitôt, même sans réseau ; Firebase la confirme ensuite et la retire si elle n’est plus valable.
 *  C’est un accueil, pas une protection : les données F4 restent liées à l’appareil. */
import {useSyncExternalStore} from 'react';
import {onAuthStateChanged,signOut} from 'firebase/auth';
import {auth,ouvrirGoogle} from './google';
export type Compte={nom:string;email:string};
export const connexionRequise=true;

const CLE='f4-compte-v1';
const lire=():Compte|null=>{try{const v=JSON.parse(localStorage.getItem(CLE)||'null');return v&&typeof v.email==='string'?{nom:String(v.nom||''),email:v.email}:null;}catch{return null;}};
let compte=lire(),enCours=false;
const abonnes=new Set<()=>void>();
const retenir=(c:Compte|null)=>{compte=c;try{c?localStorage.setItem(CLE,JSON.stringify(c)):localStorage.removeItem(CLE);}catch{/* stockage indisponible : la connexion sera redemandée */}abonnes.forEach(f=>f());};

onAuthStateChanged(auth,u=>{
 if(!u){if(compte)retenir(null);}
 // Déconnexion interrompue avant la fin : on la termine.
 else if(!compte&&!enCours)signOut(auth).catch(()=>{});
});
// Connexion ou déconnexion faite dans un autre onglet.
window.addEventListener('storage',e=>{if(e.key===CLE){compte=lire();abonnes.forEach(f=>f());}});

export function useCompte():Compte|null{return useSyncExternalStore(f=>{abonnes.add(f);return()=>{abonnes.delete(f);};},()=>compte);}

export async function connecterGoogle():Promise<{ok:true;prenom:string}|{ok:false;message:string}>{
 enCours=true;
 try{
  const r=await ouvrirGoogle();
  if(!r.ok)return r;
  retenir({nom:r.nom,email:r.email});
  return {ok:true,prenom:r.nom.split(/\s+/)[0]||''};
 }finally{enCours=false;}
}
/** Ramène à la fenêtre de connexion. Les données F4 ne sont pas touchées. */
export async function deconnecter():Promise<void>{retenir(null);try{await signOut(auth);}catch{/* reprise au prochain démarrage */}}
