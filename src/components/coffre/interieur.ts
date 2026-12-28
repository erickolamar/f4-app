/** L'intérieur du coffre : gravure, mini coffres en profondeur, liste sur or sablé et carnet. */
import {lireObjectif} from '../../domain/coffre';
import {montantLisible} from '../../domain/montants';
import {esc,feuille,logo} from './decor';
import type {LigneVue,PorteProps} from './types';

export const CSS_INTERIEUR=`
.f4c .haut{top:env(safe-area-inset-top,0px)}
.f4c .dedans{padding:calc(86px + env(safe-area-inset-top,0px)) 22px 24px}
.f4c .cadre{inset:calc(56px + env(safe-area-inset-top,0px)) 4px 4px;border-radius:6px;border-style:solid;border-width:18px 12px 14px;border-color:var(--m3) var(--m3) var(--m1) var(--m3);border-right-color:var(--m2);box-shadow:0 0 0 3px var(--m2),inset 0 16px 20px -8px #000d,inset 12px 0 14px -9px #000c,inset -12px 0 14px -9px #000c}
.f4c .haut .nom{margin:0 4px;padding:9px 8px;border-radius:9px;text-align:center;text-transform:uppercase;letter-spacing:2px;font-size:13px;color:var(--b);text-shadow:0 1px 0 #ffffff80;background:linear-gradient(135deg,var(--m1),var(--or) 55%,var(--m2));border:2px solid var(--m3)}
.f4c .haut .coffre-i{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:22px;color:var(--b);background:radial-gradient(circle at 35% 30%,var(--m1),var(--m2));border:3px solid var(--m3);touch-action:none;-webkit-user-select:none;user-select:none}
.f4c .plaque .cree{font-size:10px;margin-top:2px;opacity:.85}
.f4c .grave{position:relative;border-radius:10px;border:2px solid var(--m2);background:linear-gradient(145deg,var(--a),var(--b));box-shadow:inset 0 1px 0 #ffffff33,inset 0 -2px 4px #000a,0 5px 9px #0008;color:var(--or);font-weight:700;text-shadow:0 -1.5px 0 #000,-1px -1px 0 #000,0 1.5px 0 #82a7d480}
.f4c .grave b{display:block;font:700 16px Georgia,serif}
.f4c .jauge.grave{margin:10px 2px 0;padding:8px 14px;font-size:12px;color:var(--or)}.f4c .jauge.grave b{color:var(--or)}
.f4c .jauge .barre{height:9px;margin:6px 0 2px;background:#0008;border:0;box-shadow:inset 0 2px 3px #000b,0 1px 0 #ffffff40}
.f4c .manque{display:block;font-size:11.5px;margin-top:2px}
.f4c .suivi{display:flex;gap:10px;align-items:center;margin:12px 0 4px;text-align:left}
.f4c .rondjours{flex:none;width:100px;height:100px;border-radius:50%;border:4px solid var(--m2);box-shadow:0 0 0 2px var(--m3),0 5px 10px #000a;background:repeating-conic-gradient(var(--trait) 0 2deg,#0000 2deg 12deg),var(--b);display:grid;place-items:center}
.f4c .rondjours>span{width:70px;height:70px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center}
.f4c .rondjours strong{font-size:30px;line-height:1}.f4c .rondjours small{font-size:9px;letter-spacing:2px}
.f4c .suivi>.grave{flex:1;min-width:0;padding:9px 12px;font-size:12.5px;line-height:1.5}.f4c .suivi>.grave span{display:block}
.f4c .planche{margin:0 -2px 8px}
.f4c .cases{display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;padding:10px 4px 10px 0;margin:2px -6px 0;scrollbar-width:none;touch-action:pan-x;scroll-snap-type:x proximity}.f4c .cases::-webkit-scrollbar{display:none}
.f4c .case-c{position:relative;flex:none;width:122px;height:114px;margin-left:34px;scroll-snap-align:start;scroll-margin-left:34px;transition:transform .2s}
.f4c .case-c .mini{width:100%;height:100%;perspective:1400px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.f4c .creux{position:absolute;inset:0;border-radius:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-style:solid;border-width:13px 8px 10px;border-color:var(--saisie) var(--b) var(--a) var(--fond);background:linear-gradient(145deg,var(--a),var(--b));box-shadow:0 0 0 3px var(--m3),inset 0 9px 11px -3px #000c,inset 7px 0 9px -5px #0009,inset -7px 0 9px -5px #0009;color:var(--or);text-shadow:0 -1.5px 0 #000,-1px -1px 0 #000,0 1.5px 0 #82a7d480}
.f4c .creux span{font:700 12px Georgia,serif;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.f4c .creux strong{font-size:25px;font-weight:900;line-height:1.2;white-space:nowrap}.f4c .creux small{font-size:9.5px;font-weight:800;white-space:nowrap}
.f4c .volet{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;border-radius:9px;border:3px solid var(--m3);background:linear-gradient(135deg,var(--m1),var(--m2) 58%,var(--or));color:var(--b);transform-origin:left center;transition:transform .9s cubic-bezier(.3,.8,.2,1),box-shadow .9s;font:700 11px Georgia,serif}
.f4c .volet svg{width:66px;height:66px;transition:transform .8s}.f4c .volet em{font-style:normal;max-width:92%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.f4c .volet>*{transition:opacity .15s,transform .8s}.f4c .volet s{position:absolute;right:5px;width:11px;height:13px;border-radius:2px;background:linear-gradient(var(--m1),var(--m3))}
.f4c .mini.on .volet{transform:rotateY(-102deg);box-shadow:0 0 0 1px var(--m3),inset -8px 0 10px -4px var(--m3)}.f4c .mini.on .volet>*:not(s){opacity:0;transition-delay:.45s}.f4c .mini:not(.on) .volet svg{transform:none}.f4c .mini.on .volet svg{transform:rotate(200deg)}
.f4c .case-c .info{position:absolute;top:2px;right:2px;z-index:3;width:24px;height:24px;border-radius:50%;background:var(--saisie);border:1px solid var(--or);color:var(--or);font:italic 700 13px Georgia,serif}
.f4c .case-c.leve{transform:scale(1.08) rotate(-2deg);filter:drop-shadow(0 12px 14px #000);z-index:5}
.f4c .points-c{display:flex;gap:6px;justify-content:center;margin:-4px 0 4px}.f4c .points-c i{width:6px;height:6px;border-radius:50%;background:var(--trait)}.f4c .points-c i.on{width:16px;border-radius:4px;background:var(--or)}
.f4c .objets-c{display:flex;gap:10px;align-items:center;margin:4px 0 2px}
.f4c .objets-c .cahier{flex:1;min-height:78px;border-radius:5px 10px 10px 5px;border:2px solid var(--m2);background:linear-gradient(90deg,var(--m3) 0 9px,#4a2c1a 9px);color:var(--m1);font:700 14px Georgia,serif;letter-spacing:4px;text-transform:uppercase;box-shadow:0 5px 9px #0009}
.f4c .objets-c .liste-b{flex:none;width:78px;letter-spacing:.5px;text-transform:none;line-height:1.3;padding-left:8px;background:linear-gradient(90deg,var(--m3) 0 9px,var(--carte) 9px)}
.f4c .molette{flex:none;width:74px;height:74px;border-radius:50%;border:4px solid var(--m3);background:radial-gradient(circle at 35% 30%,var(--m1),var(--m2));color:var(--b);font-size:30px;font-weight:700;box-shadow:0 5px 10px #000a;transition:transform .7s}.f4c .molette.act{transform:rotate(180deg)}
.f4c .choix-mvt{display:none;gap:9px;margin:6px 0 0}.f4c .choix-mvt.on{display:grid;grid-auto-flow:column;grid-auto-columns:1fr}
.f4c .choix-mvt button{min-height:46px;border-radius:12px;border:2px solid var(--m3);background:linear-gradient(135deg,var(--m1),var(--or) 55%,var(--m2));color:var(--b);font-weight:800}
.f4c .dedans>.refermer{margin:10px 0 0}
.f4c .feuille.sable{border-style:solid;border-width:13px 10px 0;border-color:#3f2908 #8a6128 #f7dc9d #6b4a1c;border-radius:14px 14px 0 0;color:#2b1a03;text-shadow:0 1.5px 0 #fff0c4,0 -1px 0 #0000008c;background:var(--sable);box-shadow:0 0 0 4px #c2963f,0 -18px 30px #000c,inset 0 10px 14px -7px #2a1a02b0;animation:f4cmonte .35s cubic-bezier(.2,.8,.2,1)}
.f4c .feuille{animation:f4cmonte .35s cubic-bezier(.2,.8,.2,1)}@keyframes f4cmonte{from{transform:translateY(70%);opacity:.3}}
.f4c .sable h3{font:700 17px Georgia,serif;letter-spacing:1.5px;text-transform:uppercase;justify-content:center;position:relative}.f4c .sable h3{padding:0 36px;text-align:center}.f4c .sable .ligne small{color:#4a3208}.f4c .sable h3 button{position:absolute;right:0;color:#2b1a03}
.f4c .lg{display:flex;align-items:flex-start;gap:10px;width:100%;padding:11px 2px;border-bottom:1px solid #4a300a99;box-shadow:0 1px 0 #fff3cf;text-align:left}
.f4c .lg .coche{flex:none;width:28px;height:28px;border-radius:6px;background:#7a562030;box-shadow:inset 0 2px 4px #2a1a02cc,0 1px 0 #fff3cf;font-size:19px;font-weight:900;color:#2b1a03}
.f4c .lg .nomc{flex:1;min-width:0;font:700 15px Georgia,serif;overflow-wrap:anywhere}.f4c .lg .nomc small{display:block;font:600 11.5px system-ui,sans-serif;margin-top:2px}
.f4c .lg .nat{display:inline-block;margin-top:3px;padding:3px 8px;border-radius:9px;font:700 11px system-ui,sans-serif;background:#7a56201f;box-shadow:inset 0 1px 3px #3a250599,0 1px 0 #fff3cf;color:#2b1a03}
.f4c .lg .mt{flex:none;font-weight:900;font-size:17px;white-space:nowrap;color:#2b1a03;min-height:30px;text-shadow:inherit}
.f4c .lg.fait .nomc>span,.f4c .lg.fait .mt{text-decoration:line-through;opacity:.6}
.f4c .sable .total{border-top:0;margin-top:4px}.f4c .sable .total b{color:#2b1a03;font-size:19px}.f4c .sable .total small{display:block;font-size:11.5px}
.f4c .sable .champ{background:#7a56201f;border:0;box-shadow:inset 0 2px 5px #3a250599,0 1px 0 #fff3cf;color:#2b1a03}.f4c .sable .champ::placeholder{color:#5a3d13}.f4c .sable .champ.replie{box-shadow:none}
.f4c .sable .plus-liste{display:block;width:46px;height:46px;margin:6px auto;border-radius:50%;border:0;background:#7a56201f;box-shadow:inset 0 2px 5px #3a250599,0 1px 0 #fff3cf;color:#2b1a03;font-size:24px}.f4c .sable .plus-liste[hidden]{display:none}
.f4c .sable .plein{background:#7a56201f;color:#2b1a03;box-shadow:inset 0 3px 6px #3a2505a8,0 1px 0 #fff3cf;font:800 17px Georgia,serif}
.f4c .sable .deux-b{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}
.f4c .sable .ligne{background:#7a56201f;border:0;box-shadow:inset 0 2px 5px #3a250599,0 1px 0 #fff3cf;color:#2b1a03}.f4c .sable .ligne em{color:#2b1a03}
.f4c .sable .erreur,.f4c .sable .note,.f4c .sable small{color:#33220a;font-weight:700;opacity:1;text-shadow:0 1px 0 #fff0c4}
.f4c .mvt{display:flex;justify-content:space-between;gap:10px;width:100%;padding:11px 4px;border-bottom:1px solid var(--trait);font-size:13px;text-align:left;color:var(--doux)}.f4c .mvt b{color:var(--or);white-space:nowrap}
`;
const F=(n:number)=>montantLisible(n);
const jour=(d:string)=>new Date(d.slice(0,10)+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace(/^1 /,'1er ');
/** Or sablé uni marqué F4 : le grain et le monogramme sont dessinés sur place, sans image à charger. */
let sable='';
function fondSable(){
 if(sable)return sable;
 let grain='';
 try{const c=document.createElement('canvas');c.width=c.height=192;const x=c.getContext('2d')!,d=x.createImageData(192,192);let g=4;
  for(let i=0;i<d.data.length;i+=4){g=(g*16807)%2147483647;const r=g/2147483647;const [R,V,B,A]=r>.62?[255,247,214,(r-.62)*330]:r<.38?[74,46,6,(.38-r)*300]:[0,0,0,0];d.data[i]=R;d.data[i+1]=V;d.data[i+2]=B;d.data[i+3]=A;}
  x.putImageData(d,0,0);grain=`url(${c.toDataURL()}) 0 0/96px 96px,`;}catch{/* sans grain : l'or uni suffit */}
 const m=(x:number,y:number)=>`<g transform="translate(0 1.2)" opacity=".5">${logo(x,y,40,'#fff6cf',false)}</g><g opacity=".22">${logo(x,y,40,'#5a3b08',false)}</g>`;
 const motif='<svg xmlns="http://www.w3.org/2000/svg" width="120" height="92">'+m(30,23)+m(90,69)+'</svg>';
 return sable=`url("data:image/svg+xml,${encodeURIComponent(motif)}") 0 0/120px 92px,${grain}linear-gradient(#d9b465,#d9b465)`;
}
const engrenage=()=>{const roue=(cx:number,cy:number,r:number,n:number)=>{let d='';for(let i=0;i<n*4;i++){const a=i*Math.PI/(n*2),q=i%4<2?r:r*.8;d+=(i?'L':'M')+(cx+q*Math.cos(a)).toFixed(1)+' '+(cy+q*Math.sin(a)).toFixed(1);}return `<path d="${d}Z" style="fill:var(--m2)" stroke="#0008"/><circle cx="${cx}" cy="${cy}" r="${r*.55}" style="fill:var(--b);stroke:var(--m1)" stroke-width="2"/><path d="M${cx-r*.5} ${cy}H${cx+r*.5}M${cx} ${cy-r*.5}V${cy+r*.5}" style="stroke:var(--m1)" stroke-width="3"/>`;};
 return '<svg viewBox="0 0 70 70" aria-hidden="true">'+roue(30,30,27,12)+roue(55,55,13,8)+'</svg>';};

export interface Contexte{
 ecran:HTMLElement;props:{current:PorteProps};dedans:()=>HTMLElement;maj:()=>void;bruit:(f:number,d:number,v:number,forme?:OscillatorType)=>void;
 executer:(w:ReturnType<typeof feuille>,commande:Record<string,unknown>,apres?:()=>void)=>void;
 animer:(compteId:string,entre:boolean)=>void;mouvement:(entre:boolean)=>void;partager:()=>void;ouverture:()=>void;archiver:()=>void;fermer:()=>void;
 modele:()=>void;lingots:()=>string;
}
export function monterInterieur(ctx:Contexte){
 const {ecran,props}=ctx;
 const coches=new Map<string,number>(),ouverts=new Set<string>(),vus=new Set<string>();let minuteries:any[]=[],defile=0;
 const nettoyer=()=>{minuteries.forEach(clearTimeout);minuteries=[];};
 const apresCommande=(commande:Record<string,unknown>,puis?:()=>void,dire?:(m:string)=>void)=>{const e=props.current.onCommande(commande);if(e){dire?.(e);return false;}setTimeout(()=>{ctx.maj();puis?.();},60);return true;};
 /** Une fenêtre qui monte du bas, sur or sablé ou dans le décor du coffre. */
 const fenetre=(titre:string,html:string,or:boolean)=>{const w=feuille(ecran,titre,html);if(or){w.f.classList.add('sable');w.f.style.setProperty('--sable',fondSable());}return w;};

 function rendre(){
  const p=props.current,d=ctx.dedans(),haut=d.scrollTop,invite=!!p.invite;
  nettoyer();
  const reste=p.liste.reduce((n,x)=>n+(x.reste??(x.paye?0:x.montant)),0),manque=Math.max(0,reste-p.montantBrut);
  let h=`<div class="plaque"><h2>${esc(p.nom)}</h2><div class="montant">${esc(p.montant)}</div><div class="dev">FCFA</div>${p.creeLe?`<div class="cree">créé le ${esc(p.creeLe)}</div>`:''}</div>`;
  if(p.objectif){const fait=p.montantBrut+p.paye;h+=`<div class="jauge grave"><b>${F(fait)} sur ${F(p.objectif.montant)}</b>${esc(p.objectif.libelle)}${p.paye?' · dont '+F(p.paye)+' déjà payés':''}<div class="barre"><i style="width:${Math.min(100,fait*100/p.objectif.montant)}%"></i></div>${manque?`<span class="manque">Il manque ${F(manque)} pour toute la liste</span>`:''}</div>`;}
  h+=`<div class="suivi"><div class="rondjours"><span class="grave"><strong data-jours>${p.preservation}</strong><small>${p.preservation>1?'JOURS':'JOUR'}</small></span></div><div class="grave"><b>Sans mouvement</b>${p.depuis?`<span>depuis le ${esc(p.depuis)}</span>`:''}<span>Niveau ${esc(p.palier||p.niveau)}</span>${p.suivant?`<span>${esc(p.suivant)}</span>`:''}${p.record>p.preservation?`<span>record ${p.record} j</span>`:''}</div></div>`;
  if(p.alerte)h+=`<div class="alerte">⚠ ${esc(p.alerte)}</div>`;
  h+=ctx.lingots()+'<div class="planche"></div>';
  if(p.emplacements.length){
   h+='<div class="cases">'+p.emplacements.map(e=>`<div class="case-c" data-case="${esc(e.compteId)}"><button class="mini${ouverts.has(e.compteId)?' on':''}" data-mini="${esc(e.compteId)}" aria-label="Mini coffre ${esc(e.nom)}"><span class="creux"><span>${esc(e.nom)}</span><strong>${F(e.valeur)}</strong>${e.depuis?`<small>depuis le ${esc(e.depuis)}</small>`:''}</span><span class="volet"><s style="top:16px"></s><s style="top:50px"></s><s style="top:84px"></s>${engrenage()}<em>${esc(e.nom)}</em></span></button>${invite?'':`<button class="info" data-info="${esc(e.compteId)}" aria-label="Où se trouve cet argent : ${esc(e.nom)}">i</button>`}</div>`).join('')+'</div>';
   if(p.emplacements.length>2)h+='<div class="points-c">'+p.emplacements.map(()=>'<i></i>').join('')+'</div>';
   h+='<div class="planche"></div>';
  }
  const liste=p.objectif&&(!invite||p.liste.length)?'<button class="cahier liste-b" data-a="liste">Ma liste</button>':'';
  h+='<div class="objets-c">'+liste+(invite?'':'<button class="cahier" data-a="carnet">Carnet</button><button class="molette" data-a="mouvement" aria-label="Alimenter ou retirer" aria-expanded="false">⇅</button>')+'</div>';
  if(!invite)h+='<div class="choix-mvt"><button data-a="alimenter">Alimenter</button>'+(p.vide?'':'<button data-a="retirer">Retirer</button>')+'</div>';
  else h+='<p class="note">Vous pouvez regarder, pas retirer.</p>';
  h+='<button class="plein refermer" data-a="refermer">Refermer le coffre</button>';
  h+='<svg class="filigrane" viewBox="0 0 778 507">'+logo(389,253,778,'var(--or)',false)+'</svg>';
  d.innerHTML=h;d.scrollTop=haut;
  const actions:Record<string,(b:HTMLElement)=>void>={liste:()=>voirListe(),carnet:voirCarnet,refermer:()=>{coches.clear();ouverts.clear();vus.clear();ctx.fermer();},
   mouvement:b=>{const c=d.querySelector('.choix-mvt') as HTMLElement,on=c.classList.toggle('on');b.classList.toggle('act',on);b.setAttribute('aria-expanded',String(on));ctx.bruit(700,.08,.1);if(on)c.scrollIntoView({block:'nearest'});},
   alimenter:()=>ctx.mouvement(true),retirer:()=>ctx.mouvement(false)};
  (Array.from(d.querySelectorAll('[data-a]')) as HTMLElement[]).forEach(b=>b.onclick=()=>actions[b.dataset.a!](b));
  (Array.from(d.querySelectorAll('[data-info]')) as HTMLElement[]).forEach(b=>b.onclick=()=>ou(b.dataset.info!));
  cases(d,invite);
 }
 /** Les mini coffres : un toucher ouvre ou ferme, un appui long les déplace. */
 function cases(d:HTMLElement,invite:boolean){
  const rang=d.querySelector('.cases') as HTMLElement|null;if(!rang)return;
  rang.scrollLeft=defile;
  const points=Array.from(d.querySelectorAll('.points-c i'));
  const point=()=>{defile=rang.scrollLeft;const max=rang.scrollWidth-rang.clientWidth,k=max>0?Math.round(rang.scrollLeft/max*(points.length-1)):0;points.forEach((e,i)=>e.classList.toggle('on',i===k));};
  rang.addEventListener('scroll',point);point();
  (Array.from(rang.querySelectorAll('.case-c')) as HTMLElement[]).forEach((boite,k)=>{
   const id=boite.dataset.case!,m=boite.querySelector('.mini') as HTMLElement,valeur=props.current.emplacements[k].valeur,chiffre=m.querySelector('strong') as HTMLElement;
   // À l'ouverture du coffre, les portes s'ouvrent l'une après l'autre et les montants montent.
   if(!vus.has(id)){vus.add(id);minuteries.push(setTimeout(()=>{ouverts.add(id);m.classList.add('on');ctx.bruit(500,.08,.12);const t0=performance.now();(function f(t:number){const q=Math.min(1,(t-t0)/900);chiffre.textContent=F(q<1?Math.round(valeur*(1-Math.pow(1-q,3))):valeur);if(q<1)requestAnimationFrame(f);})(t0);},1500+k*350));}
   let attente:any,x0=0,pris=false,bouge=false;
   m.onpointerdown=e=>{x0=e.clientX;pris=false;bouge=false;if(invite)return;attente=setTimeout(()=>{pris=true;boite.classList.add('leve');rang.style.touchAction='none';try{m.setPointerCapture(e.pointerId);}catch{/* pointeur déjà relâché */}navigator.vibrate?.(25);},450);};
   m.onpointermove=e=>{if(pris)boite.style.transform=`translateX(${e.clientX-x0}px) scale(1.08) rotate(-2deg)`;else if(Math.abs(e.clientX-x0)>10){bouge=true;clearTimeout(attente);}};
   m.onpointercancel=()=>{clearTimeout(attente);boite.classList.remove('leve');boite.style.transform='';rang.style.touchAction='';pris=false;};
   m.onpointerup=e=>{clearTimeout(attente);if(!pris)return;const pas=Math.round((e.clientX-x0)/160),ordre=props.current.emplacements.map(x=>x.compteId),vers=Math.max(0,Math.min(ordre.length-1,k+pas));rang.style.touchAction='';boite.classList.remove('leve');boite.style.transform='';if(vers!==k){ordre.splice(vers,0,ordre.splice(k,1)[0]);apresCommande({type:'coffre_ordre',ordre});}};
   m.onclick=()=>{if(pris||bouge){pris=false;return;}const o=m.classList.toggle('on');o?ouverts.add(id):ouverts.delete(id);chiffre.textContent=F(valeur);ctx.bruit(o?700:240,.06,.15);navigator.vibrate?.(15);};
   m.oncontextmenu=e=>e.preventDefault();
  });
 }
 function ou(id:string){
  const e=props.current.emplacements.find(x=>x.compteId===id);if(!e)return;
  const w=fenetre('Où se trouve « '+e.nom+' » ?',`<input class="champ" data-l aria-label="Où se trouve cet argent" placeholder="Orange Money, tiroir du bureau…" maxlength="80" value="${esc(e.lieu||'')}"><div class="erreur" role="alert"></div><button class="plein" data-ok>Ranger l’étiquette</button>`,false);
  const garder=()=>ctx.executer(w,{type:'coffre_lieu',compteId:id,lieu:w.q('[data-l]').value});
  w.q('[data-ok]').onclick=garder;w.q('[data-l]').onkeydown=(k:KeyboardEvent)=>{if(k.key==='Enter')garder();};
 }
 /* La liste, comme les pointages de F4 : cocher, payer une partie, enregistrer ou valider, puis le rapport. */
 const resteDe=(x:LigneVue)=>x.reste??(x.paye?0:x.montant);
 const enCours=(x:LigneVue)=>(x.paiements||[]).filter(p=>p.enCours).reduce((n,p)=>n+p.montant,0);
 function voirListe(){
  const p=props.current,invite=!!p.invite,defilement=(ecran.querySelector('.voile .feuille') as HTMLElement|null)?.scrollTop||0;
  for(const id of Array.from(coches.keys()))if(!p.liste.some(x=>x.id===id&&resteDe(x)>0))coches.delete(id);
  const total=p.liste.reduce((n,x)=>n+x.montant,0),reste=p.liste.reduce((n,x)=>n+resteDe(x),0),manque=Math.max(0,reste-p.montantBrut),somme=Array.from(coches.values()).reduce((n,m)=>n+m,0),ouvert=p.liste.some(x=>enCours(x)>0);
  const lignes=p.liste.map(x=>{
   const r=resteDe(x),sel=coches.has(x.id),ec=enCours(x),mention=r?'à planifier'+(x.dateISO?' · le '+jour(x.dateISO):''):'';
   const faits=(x.paiements||[]).reduce((t,q)=>{const m=t.find(y=>y.dateISO===q.dateISO&&!y.enCours===!q.enCours);if(m)m.montant+=q.montant;else t.push({...q});return t;},[] as NonNullable<LigneVue['paiements']>).map((q,_,t)=>`<small>${r||t.length>1?F(q.montant)+' le ':'Payé le '}${jour(q.dateISO)}${q.enCours?' · en cours':''}</small>`).join('');
   return `<div class="lg${r?'':' fait'}" data-l="${esc(x.id)}"><button class="coche" data-c aria-pressed="${sel||!r||ec>0}" aria-label="${esc((r?'Payer ':'Payé : ')+x.libelle)}">${sel||!r?'✓':ec?'◐':''}</button><div class="nomc"><span data-n>${esc(x.libelle)}</span>${mention?`<small>${mention}</small>`:''}${faits}${r&&r<x.montant?`<small>reste ${F(r)}</small>`:''}${sel&&coches.get(x.id)!<r?`<small>cette fois : ${F(coches.get(x.id)!)}</small>`:''}${x.paiements||x.nature?`<button class="nat" data-nat ${invite?'disabled':''}>${x.nature==='engagement'?'Engagement':'Besoin'}</button>`:''}</div><button class="mt" data-m aria-label="Ligne ${esc(x.libelle)} : payer une partie ou modifier">${F(x.montant)}</button></div>`;}).join('');
  const boutons=coches.size||ouvert?`<div class="deux-b">${coches.size?'<button class="plein" data-ok="garder">Enregistrer · '+F(somme)+'</button>':''}<button class="plein" data-ok="valider">Valider${somme?' · '+F(somme):''}</button></div>`:'';
  const w=fenetre('Ma liste',lignes+(p.liste.length?`<div class="total"><span>Total<small>payé ${F(total-reste)} · reste ${F(reste)}</small>${manque?`<small>il manque ${F(manque)} au coffre</small>`:''}</span><b>${F(total)}</b></div>`:'')
   +(invite?'':'<input class="champ'+(p.liste.length?' replie':'')+'" data-aj placeholder="Ajouter : boissons 15000, puis Entrée" aria-label="Ajouter à la liste" enterkeyhint="enter">'+(p.liste.length?'<button class="plus-liste" data-plus aria-label="Ajouter une ligne à la liste">+</button>':'')+'<div class="erreur" role="alert"></div>'+boutons+(p.executions?.length?'<button class="plein" data-rapports>Rapports</button>':'')),true);
  w.f.scrollTop=defilement;
  if(invite)return;
  const dire=(m:string)=>{w.q('.erreur').textContent=m;};
  const refaire=()=>voirListe();
  w.tous('[data-l]').forEach(boite=>{
   const id=boite.dataset.l!,ligne=()=>props.current.liste.find(x=>x.id===id)!;let appui:any,long=false;
   const coche=boite.querySelector('[data-c]') as HTMLElement,nom=boite.querySelector('[data-n]') as HTMLElement;
   for(const z of [coche,nom]){
    // Comme dans les autres listes de F4 : un appui long coche ou décoche tout.
    z.onpointerdown=()=>{long=false;appui=setTimeout(()=>{long=true;const l=props.current.liste.filter(x=>resteDe(x)>0),tout=l.every(x=>coches.has(x.id));l.forEach(x=>tout?coches.delete(x.id):coches.set(x.id,resteDe(x)));navigator.vibrate?.(25);refaire();},550);};
    z.onpointerup=z.onpointerleave=z.onpointercancel=()=>clearTimeout(appui);z.oncontextmenu=e=>e.preventDefault();
    z.onclick=()=>{if(long){long=false;return;}const x=ligne();if(coches.has(id)){coches.delete(id);refaire();return;}
     if(enCours(x)>0&&z===coche){apresCommande({type:'coffre_annuler',ligneId:id},refaire,dire);return;}
     if(resteDe(x)>0){coches.set(id,resteDe(x));ctx.bruit(900,.05,.1);refaire();}};
   }
   const nat=boite.querySelector('[data-nat]') as HTMLElement|null;
   if(nat)nat.onclick=()=>apresCommande({type:'coffre_ligne_modifier',ligneId:id,nature:ligne().nature==='engagement'?'besoin':'engagement'},refaire,dire);
   (boite.querySelector('[data-m]') as HTMLElement).onclick=()=>fiche(ligne());
  });
  // La zone reste fermée pendant la lecture ; le « + » l’ouvre avec le clavier. Une liste vide s’ouvre prête à écrire.
  const champ=w.q('[data-aj]') as HTMLInputElement,plus=w.q('[data-plus]') as HTMLElement|null;
  if(plus){plus.onclick=()=>{champ.classList.remove('replie');plus.hidden=true;champ.focus();};champ.onblur=()=>setTimeout(()=>{if(!champ.value.trim()&&document.activeElement!==champ){champ.classList.add('replie');plus.hidden=false;}},160);}
  else champ.focus();
  champ.onkeydown=(e:KeyboardEvent)=>{
   if(e.key!=='Enter')return;const m=champ.value.trim().match(/^(.*?)[\s:]+(\d[\d\s.]*)$/);
   if(!m){dire('Écrivez le nom puis le montant.');return;}
   apresCommande({type:'coffre_ligne',libelle:m[1],montant:Number(m[2].replace(/[\s.]/g,''))},()=>{voirListe();const a=ecran.querySelector('[data-aj]') as HTMLInputElement|null;a?.classList.remove('replie');const b=ecran.querySelector('[data-plus]') as HTMLElement|null;if(b)b.hidden=true;a?.focus();},dire);
  };
  w.tous('[data-ok]').forEach(b=>b.onclick=()=>payer(b.dataset.ok==='valider',dire));
  const r=w.q('[data-rapports]') as HTMLElement|null;if(r)r.onclick=()=>rapports();
 }
 /** Payer une partie, dater ou corriger une ligne. */
 function fiche(x:LigneVue){
  const r=resteDe(x);
  const w=fenetre(x.libelle,(r?`<p class="note">Reste ${F(r)}. Montant réglé cette fois :</p><input class="champ" data-part aria-label="Montant réglé cette fois" inputmode="numeric" value="${coches.get(x.id)??r}">`:'')
   +`<p class="note">Ligne</p><input class="champ" data-nom aria-label="Nom de la ligne" value="${esc(x.libelle)}"><input class="champ" data-montant aria-label="Montant de la ligne" inputmode="numeric" value="${x.montant}"><p class="note">Date prévue (facultative)</p><input class="champ" data-date type="date" aria-label="Date prévue" value="${x.dateISO||''}"><div class="erreur" role="alert"></div><button class="plein" data-ok>Garder</button>`,true);
  w.q('[data-ok]').onclick=()=>{
   const n=(t:string)=>Number(String(t).replace(/\s/g,'').replace(',','.')),montant=n(w.q('[data-montant]').value),libelle=String(w.q('[data-nom]').value),dateISO=String(w.q('[data-date]').value);
   const part=r?n(w.q('[data-part]').value):0,nouveau=Math.max(0,montant-(x.montant-r));
   if(r&&(!(part>=0)||part>nouveau)){w.q('.erreur').textContent='Le paiement dépasse ce qui reste.';return;}
   const change=montant!==x.montant||libelle!==x.libelle||dateISO!==(x.dateISO||'');
   const fini=()=>{if(part&&(part<r||coches.has(x.id)))coches.set(x.id,Math.min(part,nouveau));else coches.delete(x.id);voirListe();};
   if(change)apresCommande({type:'coffre_ligne_modifier',ligneId:x.id,libelle,montant,dateISO},fini,m=>{w.q('.erreur').textContent=m;});else fini();
  };
 }
 function payer(valider:boolean,dire:(m:string)=>void){
  const l=props.current.emplacements,lignes=Array.from(coches.keys()),montants=Object.fromEntries(coches),somme=Array.from(coches.values()).reduce((n,m)=>n+m,0);
  const faire=(compteId:string,err:(m:string)=>void)=>{
   const avant=new Set((props.current.executions||[]).map(e=>e.id));
   apresCommande({type:'coffre_payer',compteId,lignes,montants,valider},()=>{coches.clear();if(somme)ctx.bruit(1200,.1,.12,'sine');const e=(props.current.executions||[]).find(e=>!avant.has(e.id));if(valider&&e)rapport(e.id);else voirListe();},err);
  };
  if(!somme){faire(l[0]?.compteId||'',dire);return;}
  if(!l.length){dire('Le coffre est vide.');return;}
  if(l.length===1){faire(l[0].compteId,dire);return;}
  const c=fenetre('Depuis quel mini coffre ?',`<p class="note">${F(somme)} réglés hors de F4 pour l’objectif. Les jours continuent.</p>`+l.map(x=>`<button class="ligne" data-c="${esc(x.compteId)}"><span>${esc(x.nom)}<small>${F(x.valeur)}</small></span><em>›</em></button>`).join('')+'<div class="erreur" role="alert"></div>',true);
  c.tous('[data-c]').forEach(b=>b.onclick=()=>faire(b.dataset.c!,m=>{c.q('.erreur').textContent=m;}));
 }
 function rapport(id:string){
  const e=(props.current.executions||[]).find(e=>e.id===id);if(!e)return;
  const reste=props.current.liste.reduce((n,x)=>n+resteDe(x),0);
  const w=fenetre('Rapport du '+jour(e.dateISO),e.lignes.map(l=>`<div class="lg"><div class="nomc"><span>${esc(l.libelle)}</span><small>${l.reste?'payé en partie le ':'payé en entier le '}${jour(l.dateISO)}${l.reste?' · reste '+F(l.reste):''}</small></div><span class="mt">${F(l.paye)}</span></div>`).join('')
   +`<div class="total"><span>Payé cette fois<small>reste sur la liste ${F(reste)} · au coffre ${F(props.current.montantBrut)}</small></span><b>${F(e.total)}</b></div><button class="plein" data-retour>Retour à la liste</button>`,true);
  w.q('[data-retour]').onclick=()=>voirListe();
 }
 function rapports(){
  const w=fenetre('Rapports',(props.current.executions||[]).map(e=>`<button class="ligne" data-e="${esc(e.id)}"><span>${jour(e.dateISO)}<small>${e.lignes.length} ligne${e.lignes.length>1?'s':''}</small></span><em>${F(e.total)} ›</em></button>`).join(''),true);
  w.tous('[data-e]').forEach(b=>b.onclick=()=>rapport(b.dataset.e!));
 }
 function voirCarnet(){
  const c=props.current.carnet;ctx.bruit(1200,.05,.1);
  const w=fenetre('Carnet',c.length?c.map(x=>x.execution?`<button class="mvt" data-e="${esc(x.execution)}"><span>${esc(x.libelle)} ›</span><b>${esc(x.valeur)}</b></button>`:`<div class="mvt"><span>${esc(x.libelle)}</span><b>${esc(x.valeur)}</b></div>`).join(''):'<p class="note">Rien pour l’instant</p>',false);
  w.tous('[data-e]').forEach(b=>b.onclick=()=>rapport(b.dataset.e!));
 }
 /** Modifier ou partager : seulement par un appui long sur l'icône du coffre. */
 function menu(){
  const p=props.current;if(p.invite)return;
  const w=fenetre(p.nom,'<button class="plein" data-m="modifier">Modifier le coffre</button><p class="note">Nom, objectif, modèle, ouverture</p><button class="plein" data-m="partager">Partager le coffre</button>',false);
  w.q('[data-m=partager]').onclick=()=>{w.fermer();ctx.partager();};
  w.q('[data-m=modifier]').onclick=()=>modifier();
 }
 function modifier(){
  const p=props.current,o=p.objectif;
  const w=fenetre('Modifier le coffre',`<input class="champ" data-nom aria-label="Nom du coffre" maxlength="40" value="${esc(p.nom)}"><input class="champ" data-o aria-label="Objectif" placeholder="Objectif : 300000 pour mon projet" maxlength="80" value="${o?esc(o.montant+(o.libelle?' pour '+o.libelle:'')):''}"><button class="ligne" data-x="modele"><span>Modèle : ${p.modele==='royal'?'Royal':'Titan'}<small>Toucher pour changer</small></span></button><button class="ligne" data-x="ouverture"><span>Ouverture<small>Code, endroits secrets ou sans code</small></span><em>›</em></button>${p.vide?'<button class="ligne" data-x="archiver"><span>Archiver ce coffre vide</span></button>':''}<div class="erreur" role="alert"></div><button class="plein" data-ok>Garder</button>`,false);
  const dire=(m:string)=>{w.q('.erreur').textContent=m;};
  w.q('[data-x=modele]').onclick=()=>{w.fermer();ctx.modele();};
  w.q('[data-x=ouverture]').onclick=()=>{w.fermer();ctx.ouverture();};
  const a=w.q('[data-x=archiver]') as HTMLElement|null;if(a)a.onclick=()=>{w.fermer();ctx.archiver();};
  w.q('[data-ok]').onclick=()=>{
   const nom=String(w.q('[data-nom]').value),texte=String(w.q('[data-o]').value).trim(),objectif=texte?lireObjectif(texte):undefined;
   if(texte&&!objectif){dire('Écrivez le montant, puis ce qu’il vise.');return;}
   const e=props.current.onCommande({type:'coffre_renommer',nom});if(e){dire(e);return;}
   if(objectif){setTimeout(()=>ctx.executer(w,{type:'coffre_objectif',objectif}),60);}else{w.fermer();setTimeout(ctx.maj,60);}
  };
 }
 return{rendre,menu,oublier:()=>{nettoyer();coches.clear();ouverts.clear();vus.clear();defile=0;}};
}
