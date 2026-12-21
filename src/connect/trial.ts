// Active uniquement lors de la construction réservée au site d’essai.
declare const process:{env:{EXPO_PUBLIC_F4_CONNECT_TRIAL?:string}};
export const trial=process.env.EXPO_PUBLIC_F4_CONNECT_TRIAL==='isolated-v1' &&
 typeof window!=='undefined' && ['f4-connect-essai.clark-banaken.chatgpt.site','127.0.0.1','localhost'].includes(window.location.hostname);
