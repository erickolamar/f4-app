// @ts-nocheck — mécanique reprise telle quelle du prototype validé « F4 · La porte du coffre ».
import React,{useEffect,useRef} from 'react';
import {View} from 'react-native';
import type {PorteProps} from './types';

const CSS='.f4c,.f4c *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}.f4c{height:100%;overflow:hidden;background:#02090f;color:#f5f4f0;font-family:-apple-system,Segoe UI,Roboto,Inter,sans-serif;font-variant-numeric:tabular-nums}.f4c{position:relative;max-width:430px;height:100%;height:100dvh;margin:0 auto;overflow:hidden;background:#041320}.f4c button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}.f4c .dedans{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:safe center;overflow-y:auto;padding:72px 22px 24px;text-align:center;background:radial-gradient(circle at 50% 30%,#1c2f3d,#041320 70%);opacity:0;pointer-events:none;transition:opacity .35s}.f4c.ouvert .dedans{opacity:1;pointer-events:auto}.f4c .dedans h2{font-size:14px;letter-spacing:4px;text-transform:uppercase;color:#9fb0c0;font-weight:600}.f4c .montant{font-size:56px;font-weight:700;letter-spacing:-2px;color:var(--or);margin-top:8px}.f4c .dev{color:#9fb0c0;letter-spacing:3px;font-size:13px}.f4c .duree{margin:24px 0 8px;border:1px solid var(--trait);border-radius:20px;padding:16px;background:#0f2233}.f4c .duree b{font-size:34px;color:#f5f4f0}.f4c .duree span{display:block;color:#9fb0c0;font-size:14px}.f4c .niveau{display:inline-block;margin-top:10px;border:1px solid var(--trait);border-radius:99px;padding:4px 14px;color:var(--or);font-size:13px;font-weight:700}.f4c .record{font-size:13px;color:#9fb0c0;margin-bottom:18px}.f4c .lien{display:flex;justify-content:space-between;align-items:center;width:100%;min-height:52px;border:1px solid #263b4c;border-radius:15px;padding:0 16px;margin-bottom:8px;font-size:16px;font-weight:600;background:#0f2233}.f4c .lien i{font-style:normal;color:var(--or)}.f4c .detail{display:none;text-align:left;border:1px solid #263b4c;border-radius:15px;padding:2px 14px;margin:-2px 0 8px}.f4c .detail.on{display:block}.f4c .detail p{display:flex;justify-content:space-between;gap:10px;padding:9px 0;font-size:14px;color:#9fb0c0;border-top:1px solid #263b4c}.f4c .detail p:first-child{border:0}.f4c .detail b{color:#f5f4f0}.f4c .refermer{margin-top:10px;min-height:52px;border-radius:15px;background:var(--or);color:#041320;font-weight:700;width:100%}.f4c .porte{position:absolute;inset:0;transform-origin:50% 50%;transition:transform .7s cubic-bezier(.55,0,.25,1),opacity .7s}.f4c.ouvert .porte{transform:scale(2.6) rotate(8deg);opacity:0;pointer-events:none}.f4c svg.meca{width:100%;height:100%;display:block;touch-action:manipulation}.f4c .tourne{transform-box:fill-box;transform-origin:center;transition:transform .42s cubic-bezier(.3,1.5,.5,1)}.f4c .tige{transition:transform .4s cubic-bezier(.6,0,.3,1.3)}.f4c .point{cursor:pointer;outline:none}.f4c .point .halo{opacity:0}.f4c .point.actif .halo{opacity:1;animation:f4cpulse 1.5s ease-in-out infinite;transform-box:fill-box;transform-origin:center}.f4c .point .oeil{fill:#46586a}.f4c .point.actif .oeil{fill:var(--or)}.f4c .point.fait .oeil{fill:#69d6a6}.f4c .point:focus-visible .anneau{stroke:#fff;stroke-width:4}@keyframes f4cpulse{0%,100%{transform:scale(.85);opacity:.55}50%{transform:scale(1.15);opacity:1}}.f4c .haut{position:absolute;top:0;left:0;right:0;padding:10px 12px;display:flex;align-items:center;gap:8px;z-index:3}.f4c .haut .nom{flex:1;font-weight:700;font-size:15px;text-shadow:0 1px 8px #000}.f4c .pil{min-height:44px;padding:0 13px;border:1px solid #3e5364;border-radius:99px;background:rgba(4,19,32,.82);font-size:13px}.f4c .pil[aria-pressed=true]{border-color:var(--or);color:var(--or)}.f4c .bas{position:absolute;left:0;right:0;bottom:0;padding:10px 12px 16px;text-align:center;z-index:3;transition:opacity .3s}.f4c.ouvert .bas{opacity:0;pointer-events:none}.f4c .etat{font-size:14px;color:#d9e2ea;text-shadow:0 1px 8px #000;margin-bottom:9px}.f4c .options{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}@media (prefers-reduced-motion:reduce){.f4c .tourne,.f4c .tige,.f4c .porte{transition:none}.f4c.ouvert .porte{transform:none}.f4c .point.actif .halo{animation:none}}.f4c{position:relative;width:100%;max-width:430px;height:100%;margin:0 auto;overflow:hidden;background:#041320;color:#f5f4f0;font-family:-apple-system,Segoe UI,Roboto,Inter,sans-serif;font-variant-numeric:tabular-nums}.f4c .actions{display:flex;gap:8px;margin-bottom:8px}.f4c .actions .lien{justify-content:center}.f4c h2{font-family:inherit;margin:0}.f4c .alerte{color:#ff929e;font-size:14px;margin-bottom:12px}';
const HTML='<section class="dedans" aria-live="polite"><h2 data-i="titre"></h2><div class="montant" data-i="montant">0</div><div class="dev">FCFA</div><div class="duree"><b data-i="jours"></b><span>de préservation</span><div class="niveau" data-i="niveau"></div></div><div class="record" data-i="record"></div><div class="alerte" data-i="alerte"></div><div class="actions"><button class="lien" data-i="alimenter">Alimenter</button><button class="lien" data-i="retirer">Retirer</button></div><button class="lien" data-d="d1">Emplacements <i>›</i></button><div class="detail" data-i="d1"></div><button class="lien" data-d="d2">Carnet du coffre <i>›</i></button><div class="detail" data-i="d2"></div><button class="lien" data-i="archiver">Archiver ce coffre vide</button><button class="refermer" data-i="refermer">Refermer le coffre</button></section><div class="porte" data-i="porte"></div><div class="haut"><button class="pil" data-i="retour" aria-label="Retour">‹</button><span class="nom" data-i="nom"></span><button class="pil" data-i="modele">Modèle : Royal</button></div><div class="bas"><div class="etat" data-i="etat" role="status">Touchez le point lumineux du haut</div><div class="options"><button class="pil" data-i="rapide" aria-pressed="false">Ouverture rapide</button><button class="pil" data-i="son" aria-pressed="true">Son</button></div></div>';
const M={royal:{nom:'Royal',or:'#f2c777',trait:'rgba(242,199,119,.45)',a:'#1d3a5c',b:'#081a2e',m1:'#fbe3ac',m2:'#b4863c',m3:'#6b4b1d'},
titan:{nom:'Titan',or:'#cfd9e2',trait:'rgba(207,217,226,.4)',a:'#4a5058',b:'#14171b',m1:'#eef2f6',m2:'#848d97',m3:'#3a4048'}};
const lire=(cle:string,defaut:boolean)=>{try{const v=localStorage.getItem(cle);return v===null?defaut:v==='1';}catch{return defaut;}};
const garder=(cle:string,v:boolean)=>{try{localStorage.setItem(cle,v?'1':'0');}catch{}};
const P=(r,a,cx=200,cy=422)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
function roue(cx,cy,r,dents,fill,id){let d='';for(let i=0;i<dents*2;i++){const rr=i%2?r:r*1.2,a0=i*Math.PI/dents-.09,a1=(i+1)*Math.PI/dents-.09;const [x,y]=P(rr,a0+.05,cx,cy),[u,v]=P(rr,a1-.05,cx,cy);d+=(i?'L':'M')+x+' '+y+'L'+u+' '+v}
 let rayons='';for(let i=0;i<6;i++){const [x,y]=P(r*.68,i*Math.PI/3,cx,cy);rayons+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${fill}" stroke-width="${r*.13}"/>`}
 return `<g class="tourne" data-i="${id}"><path d="${d}Z" fill="${fill}" stroke="#000" stroke-opacity=".5"/><circle cx="${cx}" cy="${cy}" r="${r*.72}" fill="#0a1420"/>${rayons}<circle cx="${cx}" cy="${cy}" r="${r*.22}" fill="${fill}"/></g>`}
function point(n,cx,cy,r,label){return `<g class="point" data-i="p${n}" role="button" tabindex="0" aria-label="${label}"><circle class="halo" cx="${cx}" cy="${cy}" r="${r+18}" fill="url(#f4c-lueur)"/><circle class="anneau" cx="${cx}" cy="${cy}" r="${r}" fill="#07121d" stroke="url(#f4c-metal)" stroke-width="5"/><circle class="oeil" cx="${cx}" cy="${cy}" r="${r*.45}"/><circle cx="${cx}" cy="${cy}" r="34" fill="transparent"/></g>`}
function tige(x,y,w,h,id,dx,dy){return `<g class="tige" data-i="${id}" data-dx="${dx}" data-dy="${dy}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w,h)/2}" fill="url(#f4c-metal)" stroke="#000" stroke-opacity=".6"/><rect x="${x+3}" y="${y+3}" width="${w-6}" height="${Math.max(3,h*.22)}" rx="3" fill="#fff" opacity=".22"/></g>`}

function monter(racine:HTMLElement,props:{current:PorteProps}){
 racine.innerHTML='<style>'+CSS+'</style><main class="f4c">'+HTML+'</main>';
 const ecran=racine.querySelector('main') as HTMLElement,q=(i:string)=>ecran.querySelector('[data-i="'+i+'"]') as any;
 let pas=0,occupe=false,tour=0,rapide=lire('f4-coffre-rapide',false),son=lire('f4-coffre-son',true),ac:any,modele=props.current.modele,image=0;
 function dessiner(){const c=M[modele],t=modele==='titan';ecran.style.setProperty('--or',c.or);ecran.style.setProperty('--trait',c.trait);q('modele').textContent='Modèle : '+c.nom;
 let rivets='';for(let i=0;i<(t?16:28);i++){const [x,y]=P(232,i*2*Math.PI/(t?16:28));rivets+=`<circle cx="${x}" cy="${y}" r="${t?9:5.5}" fill="url(#f4c-metal)" stroke="#000" stroke-opacity=".6"/>`}
 let crans='';for(let i=0;i<72;i++){const [x,y]=P(108,i*Math.PI/36),[u,v]=P(i%6?102:96,i*Math.PI/36);crans+=`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c.m1}" stroke-width="${i%6?1:2.5}" opacity=".75"/>`}
 let branches='';for(let i=0;i<(t?3:5);i++){const a=i*2*Math.PI/(t?3:5)-Math.PI/2,[x,y]=P(t?86:82,a);branches+=`<line x1="200" y1="422" x2="${x}" y2="${y}" stroke="url(#f4c-metal)" stroke-width="${t?22:13}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${t?13:11}" fill="url(#f4c-metal)" stroke="#000" stroke-opacity=".5"/>`}
 const w=t?34:22;
 q('porte').innerHTML=`<svg class="meca" viewBox="0 0 400 844" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="f4c-metal" gradientUnits="userSpaceOnUse" x1="0" y1="180" x2="400" y2="660"><stop offset="0" stop-color="${c.m1}"/><stop offset=".3" stop-color="${c.m2}"/><stop offset=".55" stop-color="${c.m1}"/><stop offset="1" stop-color="${c.m3}"/></linearGradient>
 <radialGradient id="f4c-acier" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></radialGradient>
 <radialGradient id="f4c-lueur"><stop offset=".35" stop-color="${c.or}" stop-opacity=".9"/><stop offset="1" stop-color="${c.or}" stop-opacity="0"/></radialGradient></defs>
 <rect width="400" height="844" fill="url(#f4c-acier)"/>
 <circle cx="200" cy="422" r="262" fill="none" stroke="url(#f4c-metal)" stroke-width="20"/><circle cx="200" cy="422" r="232" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="30"/>${rivets}
 <circle cx="200" cy="422" r="200" fill="url(#f4c-acier)" stroke="url(#f4c-metal)" stroke-width="6"/>
 ${tige(-40,330,150,w,'t1',-95,0)}${tige(-40,492,150,w,'t2',-95,0)}${tige(290,330,150,w,'t3',95,0)}${tige(290,492,150,w,'t4',95,0)}
 ${roue(96,188,t?54:44,t?14:18,'url(#f4c-metal)','r1')}${roue(318,160,t?34:28,12,'url(#f4c-metal)','r2')}
 ${roue(308,662,t?58:46,t?14:18,'url(#f4c-metal)','r3')}${roue(84,690,t?34:28,12,'url(#f4c-metal)','r4')}
 <circle cx="200" cy="422" r="138" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="16"/>
 <g class="tourne" data-i="cadran"><circle cx="200" cy="422" r="128" fill="url(#f4c-acier)" stroke="url(#f4c-metal)" stroke-width="10"/>${crans}</g>
 <g class="tourne" data-i="molette"><circle cx="200" cy="422" r="88" fill="none" stroke="url(#f4c-metal)" stroke-width="${t?8:5}"/>${branches}</g>
 ${point(1,200,200,26,'Premier verrou, en haut')}${point(2,200,644,26,'Deuxième verrou, en bas')}${point(3,200,422,34,'Molette centrale')}
 </svg>`;

  [1,2,3].forEach(n=>{const e=q('p'+n);e.onclick=()=>toucher(n);e.onkeydown=(k:KeyboardEvent)=>{if(k.key==='Enter'||k.key===' '){k.preventDefault();toucher(n);}};});actifs();}
 function actifs(){[1,2,3].forEach(n=>{const e=q('p'+n);e.classList.toggle('fait',n<=pas);e.classList.toggle('actif',pas<3&&(rapide?n===3:n===pas+1));});
  q('etat').textContent=rapide?'Touchez la molette centrale':['Touchez le point lumineux du haut','Premier verrou libéré. Touchez le bas','Deuxième verrou libéré. Touchez la molette',''][pas];}
 function bruit(f:number,d:number,v:number,type='square'){if(!son)return;try{ac=ac||new((window as any).AudioContext||(window as any).webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/3,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);}catch{}}
 const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms));
 const tourner=(i:string,deg:number)=>q(i).style.transform=`rotate(${deg}deg)`;
 const tiges=(ids:string[])=>ids.forEach(i=>{const e=q(i);e.style.transform=`translate(${e.dataset.dx}px,${e.dataset.dy}px)`;});
 async function verrou(n:number){bruit(900,.05,.12);navigator.vibrate?.(18);
  if(n===1){tourner('r1',140);tourner('r2',-200);tourner('cadran',45);await pause(330);bruit(180,.12,.3);tiges(['t1','t3']);}
  if(n===2){tourner('r3',-140);tourner('r4',200);tourner('cadran',-30);await pause(300);bruit(150,.16,.35);tiges(['t2','t4']);}
  if(n===3){tourner('molette',300);tourner('cadran',180);bruit(90,.5,.18,'sawtooth');await pause(480);bruit(70,.3,.4);}
  pas=n;actifs();await pause(120);}
 async function toucher(n:number){if(occupe||pas>=3||n!==(rapide?3:pas+1))return;occupe=true;const moi=tour;
  for(let k=pas+1;k<=n;k++){await verrou(k);if(moi!==tour)return;}
  if(pas===3){ecran.classList.add('ouvert');maj();await pause(350);if(moi!==tour)return;compter();}occupe=false;}
 function compter(){const p=props.current,d=performance.now(),moi=tour;const f=(t:number)=>{if(moi!==tour)return;const k=Math.min(1,(t-d)/650),n=p.montantBrut*(1-Math.pow(1-k,3));q('montant').textContent=k<1?Math.round(n).toLocaleString('fr-FR'):props.current.montant;if(k<1)image=requestAnimationFrame(f);};image=requestAnimationFrame(f);}
 const lignes=(i:string,l:[string,string][])=>{const e=q(i);e.textContent='';for(const [a,b] of l){const p=document.createElement('p'),g=document.createElement('b');p.textContent=a+' ';g.textContent=b;p.appendChild(g);e.appendChild(p);}};
 /** Le montant n’est écrit dans la page qu’une fois la porte ouverte. */
 function maj(){const p=props.current,ouvert=ecran.classList.contains('ouvert');
  q('nom').textContent=p.nom;if(p.modele!==modele){modele=p.modele;fermer(true);}
  if(!ouvert){q('montant').textContent='0';lignes('d1',[]);lignes('d2',[]);return;}
  q('titre').textContent=p.nom;if(!occupe)q('montant').textContent=p.montant;
  q('jours').textContent=p.preservation+(p.preservation>1?' jours':' jour');q('niveau').textContent=p.niveau;q('record').textContent='Record : '+p.record+(p.record>1?' jours':' jour');
  q('alerte').textContent=p.alerte||'';q('alerte').style.display=p.alerte?'':'none';q('retirer').style.display=p.vide?'none':'';q('archiver').style.display=p.vide?'':'none';
  lignes('d1',p.emplacements.map(x=>[x.nom,x.montant]));lignes('d2',p.carnet.map(x=>[x.libelle,x.valeur]));}
 function fermer(sec:boolean){tour++;cancelAnimationFrame(image);occupe=false;pas=0;ecran.querySelectorAll('.detail').forEach(d=>d.classList.remove('on'));
  const porte=q('porte');if(sec){porte.style.transition='none';ecran.classList.remove('ouvert');porte.offsetWidth;porte.style.transition='';}else{ecran.classList.remove('ouvert');bruit(110,.35,.35);}maj();dessiner();}
 q('refermer').onclick=()=>fermer(false);
 q('retour').onclick=()=>{if(ecran.classList.contains('ouvert'))fermer(false);else props.current.onQuitter();};
 q('alimenter').onclick=()=>props.current.onAlimenter();q('retirer').onclick=()=>props.current.onRetirer();q('archiver').onclick=()=>props.current.onArchiver();
 const cache=()=>{if(document.hidden)fermer(true);};document.addEventListener('visibilitychange',cache);
 ecran.querySelectorAll<HTMLElement>('[data-d]').forEach(b=>b.onclick=()=>q(b.dataset.d!).classList.toggle('on'));
 q('modele').onclick=()=>props.current.onModele(modele==='royal'?'titan':'royal');
 q('rapide').setAttribute('aria-pressed',String(rapide));q('son').setAttribute('aria-pressed',String(son));
 q('rapide').onclick=()=>{rapide=!rapide;garder('f4-coffre-rapide',rapide);q('rapide').setAttribute('aria-pressed',String(rapide));fermer(true);};
 q('son').onclick=()=>{son=!son;garder('f4-coffre-son',son);q('son').setAttribute('aria-pressed',String(son));};
 dessiner();maj();
 return{maj,demonter:()=>{tour++;cancelAnimationFrame(image);document.removeEventListener('visibilitychange',cache);ac?.close?.();racine.innerHTML='';}};
}
export default function PorteCoffre(props:PorteProps){
 const hote=useRef<View>(null),courant=useRef(props),porte=useRef<ReturnType<typeof monter>|null>(null);
 courant.current=props;
 useEffect(()=>{porte.current=monter(hote.current as unknown as HTMLElement,courant);return()=>{porte.current?.demonter();porte.current=null;};},[]);
 useEffect(()=>{porte.current?.maj();});
 return <View ref={hote} style={{flex:1,width:'100%',backgroundColor:'#041320'}}/>;
}
