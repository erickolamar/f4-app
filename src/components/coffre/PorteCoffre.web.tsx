/** La porte et l'intérieur du coffre. Tout ce qu'on y fait reste dans son décor. */
import React,{useEffect,useRef} from 'react';
import {View} from 'react-native';
import {lireObjectif,OUVERTURES,type ModeleCoffre,type OuvertureCoffre} from '../../domain/coffre';
import {montantLisible} from '../../domain/montants';
import {choisirOuverture,CSS_DECOR,esc,feuille,habiller,logo,P,porteSVG,THEMES} from './decor';
import type {PorteProps} from './types';

const CSS=CSS_DECOR+`.f4c .dedans{position:absolute;inset:0;display:flex;flex-direction:column;overflow-y:auto;padding:68px 16px 18px;text-align:center;background:radial-gradient(circle at 50% 18%,var(--a),var(--b) 74%);opacity:0;pointer-events:none;transform:scale(.74);transition:opacity .4s,transform 1.2s cubic-bezier(.2,.8,.2,1)}
.f4c.ouvert .dedans{opacity:1;pointer-events:auto;transform:none;transition-delay:.3s}
.f4c .cadre{position:absolute;inset:56px 4px 4px;border-radius:26px;border:7px solid var(--m2);box-shadow:inset 0 0 0 3px var(--m3),inset 0 0 34px 8px #000a;pointer-events:none;z-index:2;opacity:0;transition:opacity .4s .5s}.f4c.ouvert .cadre{opacity:1}
.f4c .dedans>*{position:relative;z-index:1;flex:none}
.f4c .dedans>.filigrane{position:absolute;z-index:0;left:50%;bottom:110px;width:190px;margin-left:-95px;opacity:.13;pointer-events:none}
.f4c .plaque{margin:0 auto;min-width:220px;padding:8px 18px;border-radius:12px;background:linear-gradient(135deg,var(--m1),var(--or) 50%,var(--m2));color:var(--b);box-shadow:0 4px 12px #000a,inset 0 0 0 2px var(--m3)}
.f4c .plaque h2{font-size:10px;letter-spacing:3px;text-transform:uppercase}.f4c .montant{font-size:34px;font-weight:800;letter-spacing:-1px}.f4c .dev{font-size:9px;letter-spacing:3px}
.f4c .jauge{margin:10px 8px 2px;font-size:14px;color:var(--doux)}.f4c .jauge b{color:var(--or)}.f4c .barre{height:10px;margin:6px 0;border-radius:9px;background:var(--saisie);border:1px solid var(--trait);overflow:hidden}.f4c .barre i{display:block;height:100%;background:linear-gradient(90deg,var(--m2),var(--m1));transition:width 1s}
.f4c .jours{font-size:12px;color:var(--doux);margin:6px 8px}.f4c .jours b{color:var(--or)}.f4c .alerte{font-size:13px;color:var(--or);font-weight:700;margin:4px 8px}
.f4c .planche{height:11px;margin:0 4px 10px;background:linear-gradient(var(--m2),var(--m3) 45%,var(--saisie));border-radius:3px;box-shadow:0 8px 12px #000a}
.f4c .lingots{width:100%;height:auto;display:block;margin-top:2px}
.f4c .rang{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;padding:0 8px}
.f4c .mini{position:relative;width:100%;height:88px;perspective:500px;display:block}
.f4c .trou,.f4c .pm{position:absolute;inset:0;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.f4c .trou{background:radial-gradient(var(--fond),#000);box-shadow:inset 0 0 12px #000,0 0 0 2px var(--m3);gap:6px}.f4c .trou b{color:var(--or);font-size:14px}.f4c .trou i{width:48px;height:13px;border-radius:4px;background:repeating-linear-gradient(var(--m1) 0 3px,var(--m3) 3px 5px)}
.f4c .pm{z-index:2;gap:6px;transform-origin:left;transition:transform .6s .25s cubic-bezier(.5,0,.2,1.2);background:linear-gradient(135deg,var(--m1),var(--m2) 58%,var(--or));color:var(--b);border:2px solid var(--m3)}.f4c .pm em{font-style:normal;font-weight:800;font-size:12px;max-width:92%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.f4c .pm u{width:34px;height:34px;border-radius:50%;border:4px solid var(--m3);background:conic-gradient(var(--m3) 0 4%,var(--m1) 0 33%,var(--m3) 0 37%,var(--m1) 0 66%,var(--m3) 0 70%,var(--m1) 0);transition:transform .45s}
.f4c .mini.on .pm{transform:rotateY(-108deg)}.f4c .mini.on .pm u{transform:rotate(360deg)}
.f4c .casier{height:88px;border-radius:10px;background:linear-gradient(135deg,var(--a),var(--b) 60%,var(--carte));border:1px solid var(--trait);display:flex;align-items:center;justify-content:center}.f4c .casier u{width:16px;height:16px;border-radius:50%;background:var(--b);border:3px solid var(--m2)}
.f4c .mur{row-gap:9px;margin-bottom:10px}
.f4c .tir{margin:0 4px 8px;border-radius:10px;overflow:hidden;box-shadow:0 5px 10px #000b;border:1px solid var(--m2)}
.f4c .face{display:flex;width:100%;min-height:46px;align-items:center;justify-content:center;gap:12px;font-weight:700;background:repeating-linear-gradient(92deg,var(--carte) 0 9px,var(--a) 9px 13px)}.f4c .face u{width:40px;height:8px;border-radius:5px;background:linear-gradient(var(--m1),var(--m2))}
.f4c .fond{max-height:0;overflow:hidden;background:var(--saisie);transition:max-height .5s;padding:0 4px}.f4c .tir.ouv .fond{max-height:420px;padding:10px 4px}
.f4c .pieces{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.f4c .pieces u{width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--m1),var(--m2) 70%);border:2px dashed var(--m3)}
.f4c .objets{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px;padding:2px 30px 0}
.f4c .livre{min-height:46px;border-radius:5px 9px 9px 5px;background:linear-gradient(90deg,var(--m3) 0 9px,var(--carte) 9px);border:1px solid var(--m2);color:var(--or);font-weight:700;font-size:13px;box-shadow:0 5px 8px #0009}
.f4c .pages{margin:0 8px 8px;padding:2px 12px;border-radius:10px;background:var(--saisie);border:1px solid var(--trait);font-size:13px;text-align:left}.f4c .pages p{display:flex;justify-content:space-between;gap:10px;padding:7px 0;color:var(--doux);border-top:1px solid var(--trait)}.f4c .pages p:first-child{border:0}.f4c .pages b{color:var(--or);white-space:nowrap}
.f4c .actions{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:9px;margin:6px 8px}.f4c .actions button{min-height:48px;border:1px solid var(--m2);border-radius:13px;background:linear-gradient(var(--carte),var(--saisie));font-weight:700;box-shadow:inset 0 1px 0 var(--trait)}
.f4c .discret{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 16px;margin:4px 0}.f4c .discret button{min-height:40px;font-size:13px;color:var(--doux);text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--trait)}
.f4c .dedans>.refermer{margin:auto 4px 0;width:auto;min-height:50px}
.f4c .dedans>.pousse{margin-top:auto}
.f4c .case{width:24px;height:24px;flex:none;border-radius:7px;border:2px solid var(--m2);display:grid;place-items:center;color:var(--b);font-weight:800}.f4c .sel .case,.f4c .fait .case{background:var(--or);border-color:var(--or)}.f4c .sel .case::after,.f4c .fait .case::after{content:'✓'}.f4c .ligne.fait{opacity:.6}
.f4c .total{display:flex;justify-content:space-between;padding:10px 4px;border-top:2px solid var(--trait);font-weight:800}.f4c .total b{color:var(--or);white-space:nowrap}
.f4c .porte{position:absolute;inset:0;z-index:2;transform-origin:0 50%;backface-visibility:hidden;transition:transform 1.1s cubic-bezier(.6,0,.2,1),opacity .4s .1s,filter 1.1s}
.f4c.ouvert .porte{transform:perspective(1200px) rotateY(-106deg);opacity:0;filter:brightness(.4);pointer-events:none;transition:transform 1.2s cubic-bezier(.6,0,.2,1),opacity .45s .8s,filter 1.2s}
.f4c svg.meca{width:100%;height:100%;display:block;touch-action:none}
.f4c .haut{position:absolute;top:0;left:0;right:0;padding:10px 12px;display:flex;align-items:center;gap:8px;z-index:4;pointer-events:none}.f4c .haut>*{pointer-events:auto}.f4c .haut .nom{flex:1;min-width:0;font-weight:700;font-size:15px;text-shadow:0 1px 8px #000;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.f4c .bas{position:absolute;left:0;right:0;bottom:0;padding:10px 12px 16px;text-align:center;z-index:3;transition:opacity .3s}.f4c.ouvert .bas{opacity:0;pointer-events:none}
.f4c .etat{font-size:14px;color:#e6edf3;text-shadow:0 1px 8px #000;margin-bottom:9px}.f4c .options{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.f4c .eclat{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden}.f4c .eclat s{position:absolute;left:50%;top:50%;width:200vmax;height:200vmax;margin:-100vmax;border-radius:50%;background:repeating-conic-gradient(var(--trait) 0 5deg,#0000 5deg 18deg);-webkit-mask:radial-gradient(#000,#0000 55%);mask:radial-gradient(#000,#0000 55%);animation:f4cray 1.8s ease-out forwards}
@keyframes f4cray{0%{transform:scale(0);opacity:0}30%{opacity:1}100%{transform:scale(1) rotate(50deg);opacity:0}}
.f4c .eclat i{position:absolute;left:50%;top:50%;width:8px;height:8px;border-radius:50%;background:var(--m1);box-shadow:0 0 9px var(--or);animation:f4cpart 1.5s cubic-bezier(.1,.7,.4,1) both}@keyframes f4cpart{0%{opacity:0}10%{opacity:1}100%{transform:translate(var(--x),var(--y)) scale(.2);opacity:0}}
.f4c .vole{position:absolute;z-index:9;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--m1),var(--m2) 70%);pointer-events:none}
.f4c .alarme{position:absolute;inset:0;z-index:6;pointer-events:none;box-shadow:inset 0 0 90px 30px #c02a3a;animation:f4calarme 1.2s forwards}@keyframes f4calarme{0%,40%,80%{opacity:1}20%,60%,100%{opacity:0}}.f4c .alarme span{position:absolute;left:0;right:0;top:30%;margin:0 auto;width:max-content;padding:11px 18px;border-radius:12px;background:var(--saisie);border:2px solid var(--or);font-weight:800;letter-spacing:1px}
.f4c .porte.faux{animation:f4cfaux .7s}@keyframes f4cfaux{15%,45%,75%{transform:translateX(-14px) rotate(-1deg)}30%,60%{transform:translateX(14px) rotate(1deg)}}
.f4c .onde{animation:f4conde .65s ease-out forwards}@keyframes f4conde{from{transform:scale(.6);opacity:1}to{transform:scale(2.4);opacity:0}}
@media (prefers-reduced-motion:reduce){.f4c .tourne,.f4c .tige,.f4c .porte,.f4c .dedans{transition:none}.f4c.ouvert .porte{transform:none}.f4c .point.actif .halo{animation:none}}`;
const HTML='<section class="dedans" aria-live="polite" data-i="dedans"></section><div class="cadre"></div><div class="porte" data-i="porte"></div><div class="haut"><button class="pil" data-i="retour" aria-label="Retour">‹</button><span class="nom" data-i="nom"></span><button class="pil" data-i="modele"></button></div><div class="bas"><div class="etat" data-i="etat" role="status"></div><div class="options"><button class="pil" data-i="rapide" aria-pressed="false">Sans code</button><button class="pil" data-i="son" aria-pressed="true">Son</button></div></div>';
const lire=(cle:string,defaut:boolean)=>{try{const v=localStorage.getItem(cle);return v===null?defaut:v==='1';}catch{return defaut;}};
const garder=(cle:string,v:boolean)=>{try{localStorage.setItem(cle,v?'1':'0');}catch{/* préférence non retenue */}};
/** Endroits secrets, dans le repère de la porte. */
const PLACES:Record<string,[number,number]>={hg:[96,188],hd:[318,160],haut:[200,200],centre:[200,422],bg:[84,690],bd:[308,662]};
const F=(n:number)=>montantLisible(n);

function monter(racine:HTMLElement,props:{current:PorteProps}){
 racine.innerHTML='<style>'+CSS+'</style><main class="f4c">'+HTML+'</main>';
 const ecran=racine.querySelector('main') as HTMLElement,q=(i:string)=>ecran.querySelector('[data-i="'+i+'"]') as any;
 const p0=props.current;
 let modele:ModeleCoffre=p0.modele,cle='',pas=0,occupe=false,tour=0,son=lire('f4-coffre-son',true),ac:any;
 // « Sans code » est retenu pour la porte à trois points ; un code choisi se redemande à chaque fois.
 let rapide=!p0.invite&&p0.ouverture==='points'&&lire('f4-coffre-rapide',false);
 let essais=3,carnetOuvert=false,tiroirs=new Set(['emplacements']);
 const type=():OuvertureCoffre=>rapide?'sans':props.current.ouverture;
 const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms));
 function bruit(f:number,d:number,v:number,forme:OscillatorType='square'){if(!son)return;try{ac=ac||new((window as any).AudioContext||(window as any).webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=forme;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/3,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);}catch{/* son indisponible */}}
 const dire=(t:string)=>{q('etat').textContent=t;};
 const tourner=(i:string,deg:number)=>{q(i).style.transform=`rotate(${deg}deg)`;};
 const tiges=(ids:string[],rentrees=true)=>ids.forEach(i=>{const e=q(i);e.style.transform=rentrees?`translate(${e.dataset.dx}px,0)`:'';});
 const svg=()=>q('porte').querySelector('svg') as SVGSVGElement;
 const ajouter=(nom:string,attrs:Record<string,string|number>,parent:Element=svg())=>{const e=document.createElementNS('http://www.w3.org/2000/svg',nom);for(const k in attrs)e.setAttribute(k,String(attrs[k]));parent.appendChild(e);return e as SVGElement;};
 const couche=(classe:string,html:string,ms:number)=>{const d=document.createElement('div');d.className=classe;d.innerHTML=html;ecran.appendChild(d);setTimeout(()=>d.remove(),ms);};

 async function verrou(n:number){
  bruit(900,.05,.12);navigator.vibrate?.(18);
  if(n===1){tourner('r1',140);tourner('r2',-200);await pause(300);bruit(180,.12,.3);tiges(['t1','t3']);}
  if(n===2){tourner('r3',-140);tourner('r4',200);await pause(280);bruit(150,.16,.35);tiges(['t2','t4']);}
  if(n===3){tourner('molette',300);bruit(90,.5,.18,'sawtooth');await pause(450);bruit(70,.3,.4);}
  pas=n;points();await pause(120);
 }
 async function reussir(depuis=pas){
  occupe=true;const moi=tour;
  for(let k=depuis+1;k<=3;k++){await verrou(k);if(moi!==tour)return;}
  let h='<s></s>';for(let i=0;i<34;i++){const a=i*Math.PI/17,r=130+Math.random()*190;h+=`<i style="--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r}px;animation-delay:${.3+Math.random()*.25}s"></i>`;}
  couche('eclat',h,2300);navigator.vibrate?.([30,50,30,50,120]);[523,659,784,1047].forEach((f,i)=>setTimeout(()=>bruit(f,.35,.1,'sine'),500+i*130));
  ecran.classList.add('ouvert');essais=3;interieur();occupe=false;
 }
 async function faux(){
  occupe=true;const moi=tour,porte=q('porte');if(props.current.invite)essais--;
  couche('alarme','<span>COMBINAISON FAUSSE</span>',1250);porte.classList.add('faux');navigator.vibrate?.([80,60,80,60,160]);[0,260,520].forEach(t=>setTimeout(()=>bruit(110,.2,.3,'sawtooth'),t));
  await pause(1250);if(moi!==tour)return;porte.classList.remove('faux');occupe=false;pas=0;dessiner();
  if(props.current.invite){if(essais<=0){porte.style.pointerEvents='none';dire('Coffre bloqué. Demandez au propriétaire.');}else dire('Code faux : '+essais+' essai'+(essais>1?'s':'')+' restant'+(essais>1?'s':''));}
  else dire('Recommencez depuis le début');
 }
 function points(){
  const t=type();
  [1,2,3].forEach(n=>{const e=q('p'+n);e.classList.toggle('fait',n<=pas);e.classList.toggle('actif',pas<3&&(t==='sans'?n===3:t==='points'&&n===pas+1));});
  dire(t==='sans'?'Touchez le médaillon F4':t==='points'?['Touchez le point lumineux du haut','Premier verrou libéré. Touchez le bas','Deuxième verrou libéré. Touchez le médaillon',''][pas]:t==='combinaison'?'Faites tourner le cadran, lâchez sur le bon chiffre':'Touchez vos 3 endroits secrets');
 }
 function dessiner(){
  habiller(ecran,modele);q('modele').textContent='Modèle : '+THEMES[modele].nom;q('porte').innerHTML=porteSVG(modele);q('porte').style.pointerEvents='';
  const t=type(),toucher=(n:number)=>{const e=q('p'+n),f=()=>{if(occupe||pas>=3)return;if(t==='sans'){if(n===3)void reussir();}else if(t==='points'){if(n===pas+1){if(n===3)void reussir(2);else{occupe=true;const moi=tour;void verrou(n).then(()=>{if(moi===tour)occupe=false;});}}else if(n>pas+1||n===3)void faux();}else if(t==='secrets'&&n!==2&&n!==1)secret('centre');else if(t==='secrets')secret(n===1?'haut':'bas');};e.onclick=f;e.onkeydown=(k:KeyboardEvent)=>{if(k.key==='Enter'||k.key===' '){k.preventDefault();f();}};};
  [1,2,3].forEach(toucher);
  if(t==='combinaison')cadran();if(t==='secrets')secrets();
  points();
 }
 /* Combinaison : trois chiffres à la molette. */
 let rang=0;
 function cadran(){
  const c=q('cadran') as SVGElement&{style:CSSStyleDeclaration};q('crans').style.display='none';q('p1').style.display='none';q('p2').style.display='none';
  for(let i=0;i<10;i++){const [x,y]=P(110,i*Math.PI/5-Math.PI/2);ajouter('text',{x,y:y+6,'text-anchor':'middle','font-size':17,'font-weight':800,fill:THEMES[modele].m1,transform:`rotate(${i*36} ${x} ${y})`},c);}
  ajouter('path',{d:'M188 282L212 282L200 304Z',fill:THEMES[modele].or,stroke:'#000'});
  ajouter('rect',{x:172,y:244,width:56,height:34,rx:8,fill:'#07121d',stroke:THEMES[modele].or});
  const lu=ajouter('text',{x:200,y:269,'text-anchor':'middle','font-size':24,'font-weight':800,fill:'#f5f4f0'});lu.textContent='0';
  let rot=0,a0:number|null=null;rang=0;
  const chiffre=()=>((Math.round(-rot/36)%10)+10)%10;
  const lieu=(e:PointerEvent)=>{const s=svg(),pt=s.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const r=pt.matrixTransform(s.getScreenCTM()!.inverse());return{a:Math.atan2(r.y-422,r.x-200)*180/Math.PI,d:Math.hypot(r.x-200,r.y-422)};};
  const s=svg();
  s.onpointerdown=e=>{if(occupe||pas>=3)return;const l=lieu(e);if(l.d<46||l.d>170)return;a0=l.a;c.style.transition='none';s.setPointerCapture(e.pointerId);};
  s.onpointermove=e=>{if(a0===null)return;const a=lieu(e).a;let d=a-a0;if(d>180)d-=360;if(d<-180)d+=360;const avant=chiffre();rot+=d;a0=a;c.style.transform=`rotate(${rot}deg)`;if(chiffre()!==avant)bruit(600+chiffre()*40,.04,.1);lu.textContent=String(chiffre());};
  s.onpointerup=async()=>{
   if(a0===null)return;a0=null;rot=Math.round(rot/36)*36;c.style.transition='';c.style.transform=`rotate(${rot}deg)`;
   const code=props.current.code||[];if(chiffre()!==code[rang]){void faux();return;}
   rang++;if(rang===3){void reussir(2);return;}
   occupe=true;const moi=tour;await verrou(rang);if(moi!==tour)return;occupe=false;dire('Bon chiffre. Encore '+(3-rang));
  };
 }
 /* Endroits secrets. */
 let trouve=0;
 function onde(cle:string){const [x,y]=PLACES[cle]||[200,644],o=ajouter('circle',{cx:x,cy:y,r:30,fill:'none',stroke:THEMES[modele].or,'stroke-width':6,class:'onde'});o.style.transformOrigin=x+'px '+y+'px';setTimeout(()=>o.remove(),700);}
 async function secret(cle:string){
  if(occupe||pas>=3)return;onde(cle);
  if(cle!==(props.current.lieux||[])[trouve]){trouve=0;void faux();return;}
  bruit(1100,.06,.12);trouve++;if(trouve===3){void reussir(2);return;}
  occupe=true;const moi=tour;await verrou(trouve);if(moi!==tour)return;occupe=false;dire('Bien. Encore '+(3-trouve));
 }
 function secrets(){
  trouve=0;q('p1').style.display='';
  for(const k of ['hg','hd','bg','bd']){const [x,y]=PLACES[k],z=ajouter('circle',{cx:x,cy:y,r:44,fill:'transparent',role:'button','data-lieu':k,'aria-label':'Endroit '+k});z.style.cursor='pointer';z.onclick=()=>void secret(k);}
 }
 /* L'intérieur : étagères, casiers ou tiroirs selon la porte. */
 const mini=(e:{compteId:string;nom:string;valeur:number},ouverts:Set<string>)=>`<button class="mini${ouverts.has(e.compteId)?' on':''}" data-mini="${esc(e.compteId)}" aria-label="Mini coffre ${esc(e.nom)}"><span class="trou"><b>${F(e.valeur)}</b><i></i></span><span class="pm"><u></u><em>${esc(e.nom)}</em></span></button>`;
 const pagesCarnet=()=>'<div class="pages">'+(props.current.carnet.length?props.current.carnet.map(x=>`<p><span>${esc(x.libelle)}</span><b>${esc(x.valeur)}</b></p>`).join(''):'<p>Rien pour l’instant</p>')+'</div>';
 const lingots=()=>{let h='';for(const [y,xs] of [[50,[86,150,214]],[28,[118,182]],[6,[150]]] as [number,number[]][])for(const x of xs)h+=`<g transform="translate(${x} ${y})"><path d="M8 0H52L60 21H0Z" style="fill:var(--or)" stroke="#0006"/><path d="M12 4H48" stroke="#fff8" stroke-width="2"/>${logo(30,13,18,'var(--m3)',false)}</g>`;return '<svg class="lingots" viewBox="0 0 360 74">'+h+'</svg>';};
 function interieur(){
  const p=props.current,d=q('dedans'),haut=d.scrollTop,invite=!!p.invite;
  const ouverts=new Set<string>((Array.from(d.querySelectorAll('.mini.on')) as HTMLElement[]).map(x=>x.dataset.mini!));
  const vue=p.ouverture==='combinaison'?'casiers':p.ouverture==='secrets'?'tiroirs':'etageres';
  const jours=p.preservation+(p.preservation>1?' jours':' jour');
  let h=`<div class="plaque"><h2>${esc(p.nom)}</h2><div class="montant">${esc(p.montant)}</div><div class="dev">FCFA</div></div>`;
  if(p.objectif){const fait=p.montantBrut+p.paye;h+=`<div class="jauge"><b>${F(fait)}</b> sur ${F(p.objectif.montant)}${p.objectif.libelle?' · '+esc(p.objectif.libelle):''}<div class="barre"><i style="width:${Math.min(100,fait*100/p.objectif.montant)}%"></i></div>${p.paye?'<small>dont '+F(p.paye)+' déjà payés</small>':''}</div>`;}
  h+=`<div class="jours"><b>${jours}</b> de préservation · ${esc(p.niveau)}${p.record>p.preservation?' · record '+p.record+' j':''}</div>`;
  if(p.alerte)h+=`<div class="alerte">⚠ ${esc(p.alerte)}</div>`;
  const minis=p.emplacements.map(e=>mini(e,ouverts));
  const liste=p.objectif&&(!invite||p.liste.length)?'<button class="livre" data-a="liste">Ma liste</button>':'';
  const carnet=invite?'':'<button class="livre" data-a="carnet">Carnet</button>';
  if(vue==='etageres')h+=lingots()+'<div class="planche"></div>'+(minis.length?'<div class="rang">'+minis.join('')+'</div><div class="planche"></div>':'')+(liste||carnet?'<div class="objets">'+liste+carnet+'</div><div class="planche"></div>':'')+(carnetOuvert?pagesCarnet():'');
  else if(vue==='casiers'){const cases=[...minis];const total=Math.max(6,Math.ceil((cases.length+3)/3)*3);for(let i=cases.length;i<total;i++)cases.splice(i%2?0:cases.length,0,'<div class="casier"><u></u></div>');h+='<div class="rang mur">'+cases.join('')+'</div>'+(liste||carnet?'<div class="objets">'+liste+carnet+'</div>':'')+(carnetOuvert?pagesCarnet():'');}
  else{const tir=(k:string,titre:string,contenu:string)=>`<div class="tir${tiroirs.has(k)?' ouv':''}"><div class="fond">${contenu}</div><button class="face" data-t="${k}"><u></u>${titre}</button></div>`;
   h+=tir('pieces','Mes pièces','<div class="pieces">'+'<u></u>'.repeat(11)+'</div>')+tir('emplacements','Emplacements',minis.length?'<div class="rang">'+minis.join('')+'</div>':'<small>Vide</small>')+(invite?'':tir('carnet','Carnet',pagesCarnet()))+(liste?'<div class="objets">'+liste+'</div>':'');}
  if(!invite){
   h+='<div class="actions"><button data-a="alimenter">Alimenter</button>'+(p.vide?'':'<button data-a="retirer">Retirer</button>')+'</div>';
   h+='<div class="discret"><button data-a="partager">Partager</button><button data-a="ouverture">Ouverture</button>'+(p.objectif?'<button data-a="objectif">Objectif</button>':'<button data-a="objectif">Ajouter un objectif</button>')+(p.vide?'<button data-a="archiver">Archiver ce coffre vide</button>':'')+'</div>';
  }else h+='<p class="note pousse">Vous pouvez regarder, pas retirer.</p>';
  h+='<button class="plein refermer" data-a="refermer">Refermer le coffre</button>';
  h+='<svg class="filigrane" viewBox="0 0 778 507">'+logo(389,253,778,'var(--or)',false)+'</svg>';
  d.innerHTML=h;d.scrollTop=haut;
  (Array.from(d.querySelectorAll('.mini')) as HTMLElement[]).forEach(b=>b.onclick=()=>{const o=b.classList.toggle('on');bruit(o?700:240,.06,.15);setTimeout(()=>bruit(130,.2,.25),300);navigator.vibrate?.(15);});
  (Array.from(d.querySelectorAll('[data-t]')) as HTMLElement[]).forEach(b=>b.onclick=()=>{const k=b.dataset.t!;tiroirs.has(k)?tiroirs.delete(k):tiroirs.add(k);b.parentElement!.classList.toggle('ouv');bruit(220,.15,.2);});
  const actions:Record<string,()=>void>={liste:voirListe,carnet:()=>{carnetOuvert=!carnetOuvert;bruit(1200,.05,.1);interieur();},alimenter:()=>mouvement(true),retirer:()=>mouvement(false),partager,ouverture:changerOuverture,objectif:changerObjectif,archiver,refermer:()=>fermer(false)};
  (Array.from(d.querySelectorAll('[data-a]')) as HTMLElement[]).forEach(b=>b.onclick=()=>actions[b.dataset.a!]());
 }
 /** La petite porte s'ouvre, les pièces entrent ou sortent, puis elle se referme. */
 function animer(compteId:string,entre:boolean){
  const m=(Array.from(ecran.querySelectorAll('.mini')) as HTMLElement[]).find(x=>x.dataset.mini===compteId);
  bruit(880,.3,.12,'sine');if(!m)return;
  m.scrollIntoView({block:'nearest'});void m.offsetWidth;m.classList.add('on');
  setTimeout(()=>{const r=m.getBoundingClientRect(),e=ecran.getBoundingClientRect(),x=r.left-e.left+r.width/2-9,y=r.top-e.top+r.height/2-9;
   for(let i=0;i<12;i++){const c=document.createElement('i');c.className='vole';c.style.left=x+'px';c.style.top=y+'px';ecran.appendChild(c);const dx=(Math.random()-.5)*260,bas=e.height-y-40,k=[{transform:`translate(${dx}px,${bas}px)`,opacity:1},{transform:`translate(${dx*.3}px,-70px)`,opacity:1,offset:.7},{transform:'translate(0,0) scale(.5)',opacity:.2}];
    const a=c.animate?.(entre?k:k.slice().reverse(),{duration:800,delay:i*55,fill:'both',easing:'ease-in-out'});if(a)a.onfinish=()=>c.remove();else c.remove();setTimeout(()=>bruit(1200+i*60,.04,.08),500+i*55);}
  },600);
  setTimeout(()=>{ecran.querySelectorAll('.mini.on').forEach(x=>x.classList.remove('on'));bruit(120,.2,.25);},2600);
 }
 const nombre=(t:string)=>Number(String(t).replace(/\s/g,'').replace(',','.'));
 /** La fenêtre reste ouverte et dit pourquoi, tant que la commande n'est pas faite. */
 const executer=(w:ReturnType<typeof feuille>,commande:Record<string,unknown>,apres?:()=>void)=>{const e=props.current.onCommande(commande);if(e){w.q('.erreur').textContent=e;return;}w.fermer();setTimeout(()=>{maj();apres?.();},60);};
 function mouvement(entre:boolean){
  const p=props.current,l=entre?p.sources:p.emplacements.map(e=>({id:e.compteId,nom:e.nom,max:e.valeur}));
  let choisi=l.length===1?l[0].id:'',motif='';
  const w=feuille(ecran,entre?'Mettre au coffre':'Retirer du coffre',(l.length?'':'<p class="note">Aucun compte n’a d’argent libre.</p>')
   +'<p class="note">'+(entre?'Depuis quel compte ? L’argent y reste, mais sort de votre disponible.':'De quel mini coffre ? La somme redevient disponible.')+'</p><div class="'+(l.length>1?'deux':'')+'" style="margin-bottom:10px">'+l.map(x=>`<button class="ligne${x.id===choisi?' sel':''}" data-c="${esc(x.id)}"><span>${esc(x.nom)}<small>${F(x.max)}</small></span></button>`).join('')+'</div>'
   +'<input class="champ" data-m placeholder="Montant" aria-label="Montant" inputmode="numeric">'
   +(!entre&&p.objectif?`<button class="ligne" data-p="objectif"><i class="case"></i><span>Pour ${esc(p.objectif.libelle||'mon objectif')}<small>Les jours continuent</small></span></button><button class="ligne" data-p="autre"><i class="case"></i><span>Autre chose<small>Les jours repartent à 0</small></span></button>`:'')
   +'<div class="erreur" role="alert"></div><button class="plein" data-ok>'+(entre?'Mettre au coffre':'Retirer')+'</button>');
  const marquer=(s:string,b:HTMLElement)=>w.tous(s).forEach(x=>x.classList.toggle('sel',x===b));
  w.tous('[data-c]').forEach(b=>b.onclick=()=>{choisi=b.dataset.c!;marquer('[data-c]',b);});
  w.tous('[data-p]').forEach(b=>b.onclick=()=>{motif=b.dataset.p!;marquer('[data-p]',b);});
  w.q('[data-ok]').onclick=()=>{
   if(!choisi){w.q('.erreur').textContent='Choisissez un compte.';return;}
   if(!entre&&p.objectif&&!motif){w.q('.erreur').textContent='Dites pourquoi vous retirez.';return;}
   executer(w,{type:entre?'coffre_alimenter':'coffre_retirer',compteId:choisi,montant:nombre(w.q('[data-m]').value),...(motif==='objectif'?{motif}:{})},()=>animer(choisi,entre));
  };
 }
 const coches=new Set<string>();
 function voirListe(){
  const p=props.current,invite=!!p.invite,total=p.liste.reduce((n,x)=>n+x.montant,0),paye=p.liste.reduce((n,x)=>n+(x.paye?x.montant:0),0);
  for(const id of Array.from(coches))if(!p.liste.some(x=>x.id===id&&!x.paye))coches.delete(id);
  const somme=p.liste.reduce((n,x)=>n+(coches.has(x.id)?x.montant:0),0);
  const w=feuille(ecran,'Ma liste',p.liste.map(x=>`<button class="ligne${x.paye?' fait':coches.has(x.id)?' sel':''}" data-l="${esc(x.id)}"><i class="case"></i><span>${esc(x.libelle)}${x.paye?'<small>Payé</small>':''}</span><em>${F(x.montant)}</em></button>`).join('')
   +(p.liste.length?`<div class="total"><span>Total${paye?'<small>payé '+F(paye)+' · reste '+F(total-paye)+'</small>':''}</span><b>${F(total)}</b></div>`:'')
   +(invite?'':'<input class="champ'+(p.liste.length?' replie':'')+'" data-aj placeholder="Ajouter : boissons 15000, puis Entrée" aria-label="Ajouter à la liste" enterkeyhint="enter">'+(p.liste.length?'<button class="plus-liste" data-plus aria-label="Ajouter une ligne à la liste">+</button>':'')+'<div class="erreur" role="alert"></div>'+(coches.size?'<button class="plein" data-ok>Valider · '+F(somme)+'</button>':'')));
  if(invite)return;
  let appui:any,long=false;
  w.tous('[data-l]').forEach(b=>{
   const id=b.dataset.l!,libre=()=>!!props.current.liste.find(x=>x.id===id&&!x.paye);
   // Comme dans les autres listes de F4 : un appui long coche ou décoche tout.
   b.onpointerdown=()=>{long=false;appui=setTimeout(()=>{long=true;const l=props.current.liste.filter(x=>!x.paye),tout=l.every(x=>coches.has(x.id));l.forEach(x=>tout?coches.delete(x.id):coches.add(x.id));navigator.vibrate?.(25);voirListe();},550);};
   b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(appui);
   b.oncontextmenu=e=>e.preventDefault();
   b.onclick=()=>{if(long){long=false;return;}if(!libre())return;coches.has(id)?coches.delete(id):coches.add(id);voirListe();};
  });
  // La zone reste fermée pendant la lecture ; le « + » l’ouvre avec le clavier. Une liste vide s’ouvre prête à écrire.
  const champ=w.q('[data-aj]') as unknown as HTMLInputElement,plus=ecran.querySelector('[data-plus]') as HTMLElement|null;
  const ouvrir=()=>{champ.classList.remove('replie');if(plus)plus.hidden=true;champ.focus();};
  if(plus){plus.onclick=ouvrir;champ.onblur=()=>setTimeout(()=>{if(!champ.value.trim()&&document.activeElement!==champ){champ.classList.add('replie');plus.hidden=false;}},160);}
  else champ.focus();
  w.q('[data-aj]').onkeydown=(e:KeyboardEvent)=>{
   if(e.key!=='Enter')return;const m=String(w.q('[data-aj]').value).trim().match(/^(.*?)[\s:]+(\d[\d\s.]*)$/);
   if(!m){w.q('.erreur').textContent='Écrivez le nom puis le montant.';return;}
   const err=props.current.onCommande({type:'coffre_ligne',libelle:m[1],montant:Number(m[2].replace(/[\s.]/g,''))});
   if(err){w.q('.erreur').textContent=err;return;}setTimeout(()=>{maj();voirListe();{const a=ecran.querySelector('[data-aj]') as HTMLInputElement|null;a?.classList.remove('replie');const b=ecran.querySelector('[data-plus]') as HTMLElement|null;if(b)b.hidden=true;a?.focus();}},60);
  };
  const valider=ecran.querySelector('[data-ok]') as HTMLElement|null;
  if(valider)valider.onclick=()=>{
   const q2=props.current,l=q2.emplacements;
   const payer=(compteId:string,f:ReturnType<typeof feuille>)=>executer(f,{type:'coffre_payer',compteId,lignes:Array.from(coches)},()=>{coches.clear();animer(compteId,false);});
   if(!l.length){w.q('.erreur').textContent='Le coffre est vide.';return;}
   if(l.length===1){payer(l[0].compteId,w);return;}
   const c=feuille(ecran,'Depuis quel mini coffre ?',`<p class="note">${F(somme)} pour l’objectif. Les jours continuent.</p>`+l.map(x=>`<button class="ligne" data-c="${esc(x.compteId)}"><span>${esc(x.nom)}<small>${F(x.valeur)}</small></span><em>›</em></button>`).join('')+'<div class="erreur" role="alert"></div>');
   c.tous('[data-c]').forEach(b=>b.onclick=()=>payer(b.dataset.c!,c));
  };
 }
 function changerObjectif(){
  const o=props.current.objectif;
  const w=feuille(ecran,'Objectif du coffre',`<input class="champ" data-o aria-label="Objectif" placeholder="300000 pour mon projet" maxlength="80" value="${o?esc(o.montant+(o.libelle?' pour '+o.libelle:'')):''}"><div class="erreur" role="alert"></div><button class="plein" data-ok>Garder</button>`);
  const garderO=()=>{const v=lireObjectif(w.q('[data-o]').value);if(!v){w.q('.erreur').textContent='Écrivez le montant, puis ce qu’il vise.';return;}executer(w,{type:'coffre_objectif',objectif:v});};
  w.q('[data-ok]').onclick=garderO;w.q('[data-o]').onkeydown=(e:KeyboardEvent)=>{if(e.key==='Enter')garderO();};
 }
 function changerOuverture(permis?:OuvertureCoffre[],apres?:()=>void){
  choisirOuverture(ecran,props.current.ouverture,props.current.code,(ouverture,code,lieux)=>{rapide=false;garder('f4-coffre-rapide',false);const e=props.current.onCommande({type:'coffre_ouverture',ouverture,code,lieux});if(!e)setTimeout(()=>{maj();apres?.();},60);},permis);
 }
 function partager(){
  const p=props.current;
  // Un coffre partagé a toujours un code.
  if(p.ouverture!=='combinaison'&&p.ouverture!=='secrets'){
   const w=feuille(ecran,'Partager ce coffre','<p class="note">Un coffre partagé a toujours un code. Choisissez-le d’abord.</p><button class="plein" data-ok>Choisir un code</button>');
   w.q('[data-ok]').onclick=()=>{w.fermer();changerOuverture(['combinaison','secrets'],partager);};return;
  }
  const url=p.lien?.()||'',texte='Voici mon coffre « '+p.nom+' » dans F4 : '+url;
  const w=feuille(ecran,'Partager ce coffre','<p class="note">La personne verra le coffre tel qu’il est maintenant, sans pouvoir retirer. Donnez-lui le code à part. Le code évite l’ouverture par mégarde : ce n’est pas une sécurité.</p><button class="ligne" data-s="wa"><span>Envoyer par WhatsApp</span><em>›</em></button><button class="ligne" data-s="autre"><span>Autre moyen</span><em>›</em></button><button class="ligne" data-s="copier"><span>Copier le lien</span><em>›</em></button><div class="erreur" role="status"></div>');
  const copier=async()=>{try{await navigator.clipboard.writeText(url);w.q('.erreur').textContent='Lien copié.';}catch{w.q('.erreur').textContent=url;}};
  w.q('[data-s=wa]').onclick=()=>{window.open('https://wa.me/?text='+encodeURIComponent(texte),'_blank','noopener');};
  w.q('[data-s=autre]').onclick=async()=>{if(!navigator.share)return copier();try{await navigator.share({text:texte});}catch{/* envoi annulé */}};
  w.q('[data-s=copier]').onclick=copier;
 }
 function archiver(){
  const w=feuille(ecran,'Archiver ce coffre ?','<p class="note">Il disparaît de vos coffres. Ses mouvements restent dans votre historique.</p><div class="erreur" role="alert"></div><button class="plein" data-ok>Archiver</button>');
  w.q('[data-ok]').onclick=()=>{const e=props.current.onCommande({type:'coffre_archiver'});if(e)w.q('.erreur').textContent=e;else props.current.onQuitter();};
 }
 /** Effet de fermeture, propre à chaque porte. */
 async function effet(t:OuvertureCoffre,moi:number){
  tiges(['t1','t2','t3','t4']);await pause(900);if(moi!==tour)return;
  for(const i of ['t1','t3','t2','t4']){tiges([i],false);bruit(130,.14,.35);navigator.vibrate?.(25);await pause(150);if(moi!==tour)return;}
  if(t==='combinaison'){tourner('cadran',1116);for(let i=0;i<10;i++){bruit(600+i*60,.04,.08);await pause(70);}dire('Combinaison brouillée');}
  else if(t==='secrets'){for(const k of Object.keys(PLACES)){if(moi!==tour)return;onde(k);bruit(1000,.05,.08);await pause(90);}dire('Vos endroits sont de nouveau cachés');}
  else{tourner('molette',-360);bruit(70,.5,.4);dire('Coffre fermé');}
 }
 function fermer(sec:boolean){
  const etait=ecran.classList.contains('ouvert');tour++;occupe=false;pas=0;carnetOuvert=false;tiroirs=new Set(['emplacements']);coches.clear();
  ecran.querySelectorAll('.voile,.vole,.eclat,.alarme').forEach(x=>x.remove());const porte=q('porte');porte.classList.remove('faux');
  if(sec){porte.style.transition='none';ecran.classList.remove('ouvert');void porte.offsetWidth;porte.style.transition='';}else ecran.classList.remove('ouvert');
  q('dedans').innerHTML='';dessiner();
  if(!sec&&etait){bruit(110,.35,.3);occupe=true;const moi=tour;void effet(type(),moi).then(()=>{if(moi===tour){occupe=false;setTimeout(()=>{if(moi===tour&&pas===0){dessiner();}},900);}});}
 }
 /** Le montant n’est écrit dans la page qu’une fois la porte ouverte. */
 function maj(){
  const p=props.current;q('nom').textContent=p.nom;
  const nouvelle=p.ouverture+(p.code||[]).join('')+(p.lieux||[]).join('');
  const change=nouvelle!==cle||p.modele!==modele;cle=nouvelle;modele=p.modele;
  if(ecran.classList.contains('ouvert')){habiller(ecran,modele);q('modele').textContent='Modèle : '+THEMES[modele].nom;if(change)q('porte').innerHTML=porteSVG(modele);interieur();}
  else if(change){dessiner();}
 }
 q('retour').onclick=()=>{if(ecran.classList.contains('ouvert'))fermer(false);else props.current.onQuitter();};
 q('modele').onclick=()=>{if(!props.current.invite)props.current.onCommande({type:'coffre_modele',modele:modele==='royal'?'titan':'royal'});setTimeout(maj,60);};
 if(p0.invite){q('modele').style.display='none';q('rapide').style.display='none';}
 const boutonRapide=()=>{q('rapide').setAttribute('aria-pressed',String(rapide));q('rapide').style.display=p0.invite||props.current.ouverture==='sans'?'none':'';};
 q('son').setAttribute('aria-pressed',String(son));
 q('rapide').onclick=()=>{rapide=!rapide;if(props.current.ouverture==='points')garder('f4-coffre-rapide',rapide);boutonRapide();fermer(true);};
 q('son').onclick=()=>{son=!son;garder('f4-coffre-son',son);q('son').setAttribute('aria-pressed',String(son));};
 const cache=()=>{if(document.hidden&&ecran.classList.contains('ouvert'))fermer(true);};document.addEventListener('visibilitychange',cache);
 maj();boutonRapide();
 return{maj:()=>{maj();boutonRapide();},demonter:()=>{tour++;document.removeEventListener('visibilitychange',cache);ac?.close?.();racine.innerHTML='';}};
}
export default function PorteCoffre(props:PorteProps){
 const hote=useRef<View>(null),courant=useRef(props),porte=useRef<ReturnType<typeof monter>|null>(null),vu=useRef('');
 courant.current=props;
 useEffect(()=>{porte.current=monter(hote.current as unknown as HTMLElement,courant);return()=>{porte.current?.demonter();porte.current=null;};},[]);
 // On ne redessine que lorsque le contenu change, pour ne pas couper les petites portes en mouvement.
 useEffect(()=>{const etat=JSON.stringify(props);if(etat!==vu.current){vu.current=etat;porte.current?.maj();}});
 return <View ref={hote} style={{flex:1,width:'100%',backgroundColor:'#041320'}}/>;
}
