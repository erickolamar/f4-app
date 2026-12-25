/** Connexion Google (Firebase, projet f4-app-e8614). Navigateur uniquement.
 *  Elle identifie la personne ; les données F4 restent sur l’appareil. */
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup} from 'firebase/auth';

/** Identifiants publics de l’application web : ce ne sont pas des secrets. Analytics n’est volontairement pas chargé. */
export const auth=getAuth(initializeApp({
 apiKey:'AIzaSyDjXx-P78XnUet5YTvPWP_9zYG8qCCr1Cg',
 authDomain:'f4-app-e8614.firebaseapp.com',
 projectId:'f4-app-e8614',
 storageBucket:'f4-app-e8614.firebasestorage.app',
 messagingSenderId:'441922080136',
 appId:'1:441922080136:web:91c69c15af22ab4485be3d',
}));
auth.useDeviceLanguage();

const MESSAGES:Record<string,string>={
 'auth/popup-closed-by-user':'Connexion annulée.',
 'auth/cancelled-popup-request':'Connexion annulée.',
 'auth/user-cancelled':'Connexion annulée.',
 'auth/popup-blocked':'Votre navigateur a bloqué la fenêtre Google. Autorisez-la, puis réessayez.',
 'auth/network-request-failed':'Pas de réseau. Réessayez une fois connecté à Internet.',
 'auth/unauthorized-domain':'La connexion Google n’est pas autorisée à cette adresse.',
};

/** À appeler directement depuis un geste, sinon le navigateur bloque la fenêtre Google. */
export async function ouvrirGoogle():Promise<{ok:true;nom:string;email:string}|{ok:false;message:string}>{
 try{
  const {user}=await signInWithPopup(auth,new GoogleAuthProvider());
  return {ok:true,nom:(user.displayName||'').trim(),email:user.email||''};
 }catch(e){
  return {ok:false,message:MESSAGES[(e as {code?:string})?.code||'']||'La connexion n’a pas abouti. Réessayez.'};
 }
}
