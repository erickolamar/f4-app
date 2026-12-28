import React, { useEffect, useState } from 'react';
import { Icone } from '../components/Icone';
import { LOGO_4, LOGO_F } from '../components/coffre/logoTraces';
export default function JyoHeader({ onLogo, onSettings, contexte, outils }: { outils?:React.ReactNode; onLogo?:()=>void; onSettings?:()=>void; contexte?:{titre:string;onRetour:()=>void;onChoisir:()=>void} }) {
 const [fullscreen,setFullscreen]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{const sync=()=>setFullscreen(!!document.fullscreenElement);sync();document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync)},[]);
 async function toggle() {
  setMessage('');
  try { if (document.fullscreenElement) await document.exitFullscreen();
   else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
   else setMessage('Le plein écran système n’est pas disponible ici. Sur iPhone, ajoutez F4 à l’écran d’accueil pour l’ouvrir sans les barres du navigateur.');
  } catch { setMessage('Le navigateur a refusé le plein écran. Le mode immersif reste actif.'); }
 }
 return <><header className="jyo-header f4-header">
 {contexte&&<div className="f4-mobile-contexte"><button onClick={contexte.onRetour} aria-label="Revenir à mon F4 personnel">‹</button><button className="f4-contexte-titre" onClick={contexte.onChoisir} aria-label="Changer de contexte F4">F4 · {contexte.titre} ⌄</button></div>}
 <button className={"jyo-brand"+(contexte?" f4-brand-contexte":"")} onClick={onLogo} aria-label="Accueil général F4"><svg width="42" height="27" viewBox="172 223 778 507" fillRule="evenodd" aria-hidden="true" style={{display:'block'}}><path d={LOGO_F} fill="#f6f5f1"/><path d={LOGO_4} fill="#f1c777"/></svg><span>Dessinons le futur de vos finances.</span></button>
 <div id="f4-entete-total"/>
 <div className="header-tools">{outils}<button onClick={toggle} aria-label={fullscreen?'Quitter le plein écran':'Activer le plein écran'} aria-pressed={fullscreen} title={fullscreen?'Quitter le plein écran':'Plein écran'}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5"><path d={fullscreen?'M8 3v5H3m18 0h-5V3M3 16h5v5m8 0v-5h5':'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5'}/></svg></button>
 <button onClick={onSettings} aria-label="Réglages"><Icone nom="reglage" taille={21} couleur="#f6f5f1"/></button></div>
 </header>{message&&<div className="f4-fullscreen-message" role="status">{message}<button onClick={()=>setMessage('')} aria-label="Fermer le message">×</button></div>}</>;
}
