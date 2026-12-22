// Active uniquement lors de la construction réservée au site d’essai.
declare const process:{env:{EXPO_PUBLIC_F4_CONNECT_TRIAL?:string}};
export const invitedTrial=process.env.EXPO_PUBLIC_F4_CONNECT_TRIAL==='invitation-v1' &&
 typeof window!=='undefined' && ['f4-connect-invitation.clark-banaken.chatgpt.site','127.0.0.1','localhost'].includes(window.location.hostname);
export const connectEnabled=invitedTrial||typeof window!=='undefined'&&window.location.hostname==='f4-jyo-premium.vercel.app';
export const startConnect=()=>connectEnabled&&(window.location.hash.startsWith('#programme=')||invitedTrial&&!new URLSearchParams(window.location.search).has('f4'));
export const trial=invitedTrial||process.env.EXPO_PUBLIC_F4_CONNECT_TRIAL==='isolated-v1' &&
 typeof window!=='undefined' && ['f4-connect-essai.clark-banaken.chatgpt.site','127.0.0.1','localhost'].includes(window.location.hostname);
