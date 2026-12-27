/** Créer un coffre : la porte choisie en bannière, et tout l'écran prend ses couleurs. */
import React,{useEffect,useRef} from 'react';
import {View} from 'react-native';
import {lireObjectif,OUVERTURES,type ModeleCoffre,type OuvertureCoffre} from '../../domain/coffre';
import {montantLisible} from '../../domain/montants';
import {choisirOuverture,CSS_DECOR,esc,feuille,habiller,porteSVG,THEMES} from './decor';
import type {CreationProps} from './creationTypes';

const CSS=CSS_DECOR+`.f4c.creation{background:var(--fond);overflow-y:auto;padding:12px 14px 24px}
.f4c .tete{display:flex;align-items:center;gap:10px;margin-bottom:10px}.f4c .tete h2{font-size:19px}.f4c .tete button{font-size:26px;min-width:36px;min-height:40px}
.f4c .banniere{border:1px solid var(--trait);border-radius:20px;overflow:hidden;background:var(--saisie);margin-bottom:6px}
.f4c .vue{display:block;width:100%;height:200px}.f4c .vue svg{width:100%;height:100%;display:block}
.f4c .vue .roue{animation:f4ctour 10s linear infinite}@keyframes f4ctour{to{transform:rotate(360deg)}}
.f4c .vue [data-i=molette]{animation:f4cva 6s ease-in-out infinite}@keyframes f4cva{40%{transform:rotate(110deg)}70%{transform:rotate(-40deg)}}
.f4c .pied{display:flex;gap:8px;padding:8px}.f4c .pied button{flex:1;min-height:52px;border:1px solid var(--trait);border-radius:13px;background:var(--carte);text-align:left;padding:6px 12px;font-weight:700}
.f4c label{display:block;font-size:12px;margin:9px 2px 5px;color:var(--doux)}`;

function monter(racine:HTMLElement,props:{current:CreationProps}){
 let modele:ModeleCoffre='royal',ouverture:OuvertureCoffre='points',code:number[]|undefined,lieux:string[]|undefined,source='';
 racine.innerHTML='<style>'+CSS+'</style><main class="f4c creation"><div class="tete"><button data-i="retour" aria-label="Retour">‹</button><h2>Coffre-fort</h2></div>'
  +'<div class="banniere"><button class="vue" data-i="vue" aria-label="Changer de porte"></button><div class="pied"><button data-i="porte"></button><button data-i="ouv"></button></div></div>'
  +'<label>Nom du coffre</label><input class="champ" data-i="nom" aria-label="Nom du coffre" maxlength="60">'
  +'<label>Objectif (facultatif)</label><input class="champ" data-i="objectif" aria-label="Objectif" placeholder="300000 pour mon projet" maxlength="80"><small data-i="lu"></small>'
  +'<label>Montant à mettre au coffre (facultatif)</label><input class="champ" data-i="montant" aria-label="Montant à mettre au coffre" inputmode="numeric">'
  +'<div data-i="zoneSource"></div><div class="erreur" data-i="erreur" role="alert"></div><button class="plein" data-i="creer">Créer ce coffre</button></main>';
 const ecran=racine.querySelector('main') as HTMLElement,q=(i:string)=>ecran.querySelector('[data-i="'+i+'"]') as any;
 q('nom').value=props.current.nom;
 const montant=()=>Number(String(q('montant').value).replace(/\s/g,'').replace(',','.'));
 function dessiner(){
  habiller(ecran,modele);const t=THEMES[modele];
  q('vue').innerHTML=porteSVG(modele,'-70 150 540 545','xMidYMid meet');
  q('porte').innerHTML=t.nom+'<small>'+t.detail+' · toucher pour changer</small>';
  q('ouv').innerHTML=OUVERTURES[ouverture][0]+'<small>ouverture ›</small>';
 }
 function sources(){
  const l=props.current.sources,z=q('zoneSource');
  if(!q('montant').value.trim()){z.innerHTML='';return;}
  if(!l.length){z.innerHTML='<p class="note">Aucun compte n’a d’argent libre.</p>';return;}
  if(l.length===1)source=l[0].id;
  const c=l.find(x=>x.id===source);
  z.innerHTML='<label>Depuis quel compte ? L’argent y reste, mais sort de votre disponible.</label><button class="ligne" data-i="depuis"><span>'+esc(c?c.nom:'Choisir le compte')+(c?'<small>'+montantLisible(c.max)+' libres</small>':'')+'</span><em>›</em></button>';
  // Deux comptes : un toucher change. Davantage : une fenêtre.
  q('depuis').onclick=()=>{
   if(l.length===2){source=source===l[0].id?l[1].id:l[0].id;sources();return;}
   if(l.length<2)return;
   const w=feuille(ecran,'Depuis quel compte ?','<div class="'+(l.length>4?'deux':'')+'">'+l.map(x=>`<button class="ligne${x.id===source?' sel':''}" data-c="${esc(x.id)}"><span>${esc(x.nom)}<small>${montantLisible(x.max)} libres</small></span></button>`).join('')+'</div>');
   w.tous('[data-c]').forEach(b=>b.onclick=()=>{source=b.dataset.c!;w.fermer();sources();});
  };
 }
 q('vue').onclick=q('porte').onclick=()=>{modele=modele==='royal'?'titan':'royal';navigator.vibrate?.(12);dessiner();};
 q('ouv').onclick=()=>choisirOuverture(ecran,ouverture,code,(o,c,l)=>{ouverture=o;code=c||code;lieux=l;dessiner();});
 q('objectif').oninput=()=>{const o=lireObjectif(q('objectif').value);q('lu').textContent=o?'Objectif : '+montantLisible(o.montant)+(o.libelle?' · '+o.libelle:''):'';};
 q('montant').oninput=sources;
 q('retour').onclick=()=>props.current.onRetour();
 q('creer').onclick=()=>{
  const texte=q('objectif').value.trim(),objectif=texte?lireObjectif(texte):undefined,avec=q('montant').value.trim();
  if(texte&&!objectif){q('erreur').textContent='Écrivez le montant de l’objectif, par exemple « 300000 pour mon projet ».';return;}
  if(avec&&!source){q('erreur').textContent='Choisissez le compte où se trouve cet argent.';return;}
  q('erreur').textContent=props.current.onCreer({nom:q('nom').value,modele,ouverture,code:ouverture==='combinaison'?code:undefined,lieux:ouverture==='secrets'?lieux:undefined,objectif,compteId:avec?source:undefined,montant:avec?montant():0})||'';
 };
 dessiner();
 return()=>{racine.innerHTML='';};
}
export default function CreationCoffre(props:CreationProps){
 const hote=useRef<View>(null),courant=useRef(props);courant.current=props;
 useEffect(()=>monter(hote.current as unknown as HTMLElement,courant),[]);
 return <View ref={hote} style={{flex:1,width:'100%'}}/>;
}
