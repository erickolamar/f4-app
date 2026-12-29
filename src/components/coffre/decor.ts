/** Décor du coffre, commun à la porte, à l'intérieur et à la création : mêmes matières, mêmes couleurs. */
import {LIEUX,OUVERTURES,type ModeleCoffre,type OuvertureCoffre} from '../../domain/coffre';
import {LOGO_4,LOGO_F} from './logoTraces';

export const THEMES:Record<ModeleCoffre,{nom:string;detail:string;or:string;trait:string;a:string;b:string;m1:string;m2:string;m3:string;fond:string;carte:string;saisie:string;doux:string}>={
 royal:{nom:'Royal',detail:'bleu nuit et or',or:'#f2c777',trait:'rgba(242,199,119,.45)',a:'#1d3a5c',b:'#081a2e',m1:'#fbe3ac',m2:'#b4863c',m3:'#6b4b1d',fond:'#0f2334',carte:'#142c3f',saisie:'#0a1b29',doux:'#9fb0c0'},
 titan:{nom:'Titan',detail:'titane sombre',or:'#cfd9e2',trait:'rgba(207,217,226,.4)',a:'#4a5058',b:'#14171b',m1:'#eef2f6',m2:'#848d97',m3:'#3a4048',fond:'#17191d',carte:'#23272d',saisie:'#101215',doux:'#a3acb5'},
};
export function habiller(e:HTMLElement,modele:ModeleCoffre){
 const t=THEMES[modele];for(const k of ['or','trait','a','b','m1','m2','m3','fond','carte','saisie','doux'] as const)e.style.setProperty('--'+k,t[k]);
}
export const esc=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const P=(r:number,a:number,cx=200,cy=422):[number,number]=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
/** Les lettres F4, gravées : une ombre creusée puis le métal. */
export function logo(cx:number,cy:number,largeur:number,fill:string,ombre=true){
 const k=largeur/778,t=`translate(${cx-561*k} ${cy-476*k}) scale(${k})`,d=`<path d="${LOGO_F}" fill-rule="evenodd"/><path d="${LOGO_4}" fill-rule="evenodd"/>`;
 return (ombre?`<g transform="translate(0 1.4)"><g transform="${t}" fill="#000" opacity=".8">${d}</g></g>`:'')+`<g transform="${t}" fill="${fill}">${d}</g>`;
}
function roue(cx:number,cy:number,r:number,dents:number,fill:string,id:string){
 let d='';for(let i=0;i<dents*2;i++){const rr=i%2?r:r*1.2,a0=i*Math.PI/dents-.09,a1=(i+1)*Math.PI/dents-.09;const [x,y]=P(rr,a0+.05,cx,cy),[u,v]=P(rr,a1-.05,cx,cy);d+=(i?'L':'M')+x+' '+y+'L'+u+' '+v;}
 let rayons='';for(let i=0;i<6;i++){const [x,y]=P(r*.68,i*Math.PI/3,cx,cy);rayons+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${fill}" stroke-width="${r*.13}"/>`;}
 return `<g class="tourne roue" data-i="${id}"><path d="${d}Z" fill="${fill}" stroke="#000" stroke-opacity=".5"/><circle cx="${cx}" cy="${cy}" r="${r*.72}" fill="#0a1420"/>${rayons}<circle cx="${cx}" cy="${cy}" r="${r*.22}" fill="${fill}"/></g>`;
}
const point=(n:number,cx:number,cy:number,r:number,label:string)=>`<g class="point" data-i="p${n}" role="button" tabindex="0" aria-label="${label}"><circle class="halo" cx="${cx}" cy="${cy}" r="${r+18}" fill="url(#f4c-lueur)"/><circle class="anneau" cx="${cx}" cy="${cy}" r="${r}" fill="#07121d" stroke="url(#f4c-metal)" stroke-width="5"/><circle class="oeil" cx="${cx}" cy="${cy}" r="${r*.45}"/><circle cx="${cx}" cy="${cy}" r="34" fill="transparent"/></g>`;
/** Au centre de la porte, le médaillon F4 : il fait partie de la mécanique. */
const medaillon=()=>`<g class="point medaillon" data-i="p3" role="button" tabindex="0" aria-label="Molette centrale F4"><circle class="halo" cx="200" cy="422" r="58" fill="url(#f4c-lueur)"/><circle class="anneau" cx="200" cy="422" r="40" fill="url(#f4c-acier)" stroke="url(#f4c-metal)" stroke-width="6"/><circle cx="200" cy="422" r="32" fill="none" stroke="url(#f4c-metal)" stroke-width="1.5" stroke-dasharray="2 5"/>${logo(200,422,50,'url(#f4c-metal)')}<circle cx="200" cy="422" r="42" fill="transparent"/></g>`;
function tige(x:number,y:number,w:number,h:number,id:string,dx:number){return `<g class="tige" data-i="${id}" data-dx="${dx}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w,h)/2}" fill="url(#f4c-metal)" stroke="#000" stroke-opacity=".6"/><rect x="${x+3}" y="${y+3}" width="${w-6}" height="${Math.max(3,h*.22)}" rx="3" fill="#fff" opacity=".22"/></g>`;}
export function porteSVG(modele:ModeleCoffre,cadrage='0 0 400 844',ajust='xMidYMid slice'){
 const c=THEMES[modele],t=modele==='titan';
 let rivets='';for(let i=0;i<(t?16:28);i++){const [x,y]=P(232,i*2*Math.PI/(t?16:28));rivets+=`<circle cx="${x}" cy="${y}" r="${t?9:5.5}" fill="url(#f4c-metal)" stroke="#000" stroke-opacity=".6"/>`;}
 let crans='';for(let i=0;i<72;i++){const [x,y]=P(108,i*Math.PI/36),[u,v]=P(i%6?102:96,i*Math.PI/36);crans+=`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c.m1}" stroke-width="${i%6?1:2.5}" opacity=".75"/>`;}
 let branches='';for(let i=0;i<(t?3:5);i++){const a=i*2*Math.PI/(t?3:5)-Math.PI/2,[x,y]=P(t?86:82,a);branches+=`<line x1="200" y1="422" x2="${x}" y2="${y}" stroke="url(#f4c-metal)" stroke-width="${t?22:13}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${t?13:11}" fill="url(#f4c-metal)" stroke="#000" stroke-opacity=".5"/>`;}
 const w=t?34:22;
 return `<svg class="meca" viewBox="${cadrage}" preserveAspectRatio="${ajust}">
 <defs><linearGradient id="f4c-metal" gradientUnits="userSpaceOnUse" x1="0" y1="180" x2="400" y2="660"><stop offset="0" stop-color="${c.m1}"/><stop offset=".3" stop-color="${c.m2}"/><stop offset=".55" stop-color="${c.m1}"/><stop offset="1" stop-color="${c.m3}"/></linearGradient>
 <radialGradient id="f4c-acier" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></radialGradient>
 <radialGradient id="f4c-lueur"><stop offset=".35" stop-color="${c.or}" stop-opacity=".9"/><stop offset="1" stop-color="${c.or}" stop-opacity="0"/></radialGradient></defs>
 <rect x="-200" y="-100" width="800" height="1044" fill="url(#f4c-acier)"/>
 <circle cx="200" cy="422" r="262" fill="none" stroke="url(#f4c-metal)" stroke-width="20"/><circle cx="200" cy="422" r="232" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="30"/>${rivets}
 <circle cx="200" cy="422" r="200" fill="url(#f4c-acier)" stroke="url(#f4c-metal)" stroke-width="6"/>
 ${tige(-40,330,150,w,'t1',-95)}${tige(-40,492,150,w,'t2',-95)}${tige(290,330,150,w,'t3',95)}${tige(290,492,150,w,'t4',95)}
 ${roue(96,188,t?54:44,t?14:18,'url(#f4c-metal)','r1')}${roue(318,160,t?34:28,12,'url(#f4c-metal)','r2')}
 ${roue(308,662,t?58:46,t?14:18,'url(#f4c-metal)','r3')}${roue(84,690,t?34:28,12,'url(#f4c-metal)','r4')}
 <circle cx="200" cy="422" r="138" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="16"/>
 <g class="tourne" data-i="cadran"><circle cx="200" cy="422" r="128" fill="url(#f4c-acier)" stroke="url(#f4c-metal)" stroke-width="10"/><g data-i="crans">${crans}</g></g>
 <g class="tourne" data-i="molette"><circle cx="200" cy="422" r="88" fill="none" stroke="url(#f4c-metal)" stroke-width="${t?8:5}"/>${branches}</g>
 ${point(1,200,200,26,'Point du haut')}${point(2,200,644,26,'Point du bas')}${medaillon()}
 </svg>`;
}
/** Une fenêtre dans le style du coffre. */
export function feuille(ecran:HTMLElement,titre:string,contenu:string){
 let v=ecran.querySelector('.voile') as HTMLElement|null;
 if(!v){v=document.createElement('div');v.className='voile';ecran.appendChild(v);}
 v.innerHTML=`<div class="feuille" role="dialog" aria-label="${esc(titre)}"><h3><span>${esc(titre)}</span><button data-fermer aria-label="Fermer">×</button></h3>${contenu}</div>`;
 const fermer=()=>{v!.remove();};v.onclick=e=>{if(e.target===v)fermer();};(v.querySelector('[data-fermer]') as HTMLElement).onclick=fermer;
 return{f:v.firstElementChild as HTMLElement,fermer,q:(s:string)=>v!.querySelector(s) as any,tous:(s:string)=>Array.from(v!.querySelectorAll(s)) as HTMLElement[]};
}
/** Choix de l'ouverture (4 choix sur 2 colonnes), avec le code ou les endroits. */
export function choisirOuverture(ecran:HTMLElement,actuel:OuvertureCoffre,codeActuel:number[]|undefined,fin:(o:OuvertureCoffre,code?:number[],lieux?:string[])=>void,permis:OuvertureCoffre[]=['points','combinaison','secrets','sans']){
 const w=feuille(ecran,'Comment l’ouvrir ?','<div class="deux">'+permis.map(o=>`<button class="ligne${o===actuel?' sel':''}" data-o="${o}">${OUVERTURES[o][0]}<small>${OUVERTURES[o][1]}</small></button>`).join('')+'</div>');
 w.tous('[data-o]').forEach(b=>b.onclick=()=>{
  const o=b.dataset.o as OuvertureCoffre;
  if(o==='combinaison'){
   const code=[...(codeActuel||[3,7,1])];
   const c=feuille(ecran,'Mon code','<small>Touchez un chiffre pour le changer</small><div class="chiffres">'+code.map((n,i)=>`<button data-n="${i}">${n}</button>`).join('')+'</div><button class="plein" data-ok>Garder ce code</button>');
   c.tous('[data-n]').forEach(x=>x.onclick=()=>{const i=Number(x.dataset.n);code[i]=(code[i]+1)%10;x.textContent=String(code[i]);});
   c.q('[data-ok]').onclick=()=>{c.fermer();fin('combinaison',code);};
  }else if(o==='secrets'){
   const choisis:string[]=[];
   const c=feuille(ecran,'Mes 3 endroits, dans l’ordre','<div class="deux">'+Object.entries(LIEUX).map(([k,n])=>`<button class="ligne" data-l="${k}">${n}</button>`).join('')+'</div>');
   c.tous('[data-l]').forEach(x=>x.onclick=()=>{const k=x.dataset.l!;if(choisis.includes(k))return;choisis.push(k);x.classList.add('sel');x.textContent=choisis.length+' · '+LIEUX[k];if(choisis.length===3)setTimeout(()=>{c.fermer();fin('secrets',undefined,choisis);},350);});
  }else{w.fermer();fin(o);}
 });
 // Un seul choix permis : il est déjà fait, on demande directement le code.
 if(permis.length===1)w.tous('[data-o]')[0]?.click();
}
/** Style commun. Toutes les couleurs viennent du modèle de porte. */
export const CSS_DECOR=`.f4c,.f4c *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.f4c{position:relative;width:100%;max-width:430px;height:100%;margin:0 auto;overflow:hidden;background:var(--b);color:#f5f4f0;font-family:-apple-system,Segoe UI,Roboto,Inter,sans-serif;font-variant-numeric:tabular-nums}
.f4c button,.f4c input{font:inherit;color:inherit;background:none;border:0}.f4c button{cursor:pointer}.f4c input{user-select:text;-webkit-user-select:text}.f4c h2,.f4c h3{font-family:inherit}
.f4c em{font-family:inherit;font-style:normal;font-weight:700;color:inherit}
.f4c small{display:block;font-weight:400;font-size:11px;color:var(--doux)}
.f4c .pil{min-height:44px;padding:0 13px;border:1px solid var(--trait);border-radius:99px;background:var(--carte);font-size:13px}.f4c .pil[aria-pressed=true]{border-color:var(--or);color:var(--or)}
.f4c .voile{position:absolute;inset:0;z-index:8;background:#000a;display:flex;align-items:flex-end}
.f4c .feuille{width:100%;max-height:90%;overflow:auto;padding:12px 14px 18px;border-radius:24px 24px 0 0;background:var(--fond);border:4px solid var(--m2);border-bottom:0;text-align:left}
.f4c .feuille h3{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-size:18px}.f4c .feuille h3 button{font-size:26px;min-width:40px}
.f4c .deux{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.f4c .ligne{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;margin-bottom:8px;padding:8px 14px;border:1px solid var(--trait);border-radius:13px;background:var(--carte);text-align:left;font-weight:700}.f4c .deux .ligne{display:block;margin:0}.f4c .ligne>span{flex:1;min-width:0}.f4c .ligne em{font-style:normal;color:var(--or)}.f4c .ligne.sel{border-color:var(--or);box-shadow:inset 0 0 0 1px var(--or)}
.f4c .champ{display:block;width:100%;min-height:50px;margin-bottom:8px;padding:0 14px;border:1px solid var(--trait);border-radius:13px;background:var(--saisie);outline:none}.f4c .champ:focus{border-color:var(--or)}
.f4c .plein{display:block;width:100%;min-height:52px;margin-top:6px;border-radius:14px;background:linear-gradient(135deg,var(--m1),var(--or) 55%,var(--m2));color:var(--b);font-weight:800}.f4c .plein:disabled{opacity:.4}
.champ.replie{height:0;min-height:0;margin:0;padding:0;border:0;opacity:0}
.f4c .plus-liste{display:block;width:54px;height:54px;margin:6px 0 0 auto;border-radius:50%;background:var(--or);color:var(--b);font-size:30px;line-height:1}
.f4c .plus-liste[hidden]{display:none}
.champ[data-aj]:focus~.plein{width:auto;min-height:36px;margin-left:auto;padding:0 14px;background:none;border:1px solid var(--trait);color:var(--or);font-size:13px}
.f4c .note{font-size:12px;color:var(--doux);margin:2px 2px 10px}.f4c .erreur{font-size:13px;color:var(--or);margin:6px 2px;font-weight:700}
.f4c .chiffres{display:flex;gap:14px;justify-content:center;margin:10px 0}.f4c .chiffres button{width:68px;height:68px;border-radius:50%;border:3px solid var(--or);font-size:27px;font-weight:800}
.f4c .tourne{transform-box:fill-box;transform-origin:center;transition:transform .42s cubic-bezier(.3,1.5,.5,1)}.f4c .tige{transition:transform .4s cubic-bezier(.6,0,.3,1.3)}
.f4c .point{cursor:pointer;outline:none}.f4c .point .halo{opacity:0}.f4c .point.actif .halo{opacity:1;animation:f4cpulse 1.5s ease-in-out infinite;transform-box:fill-box;transform-origin:center}.f4c .point .oeil{fill:var(--m3)}.f4c .point.actif .oeil{fill:var(--or)}.f4c .point.fait .oeil{fill:var(--m1)}.f4c .medaillon.fait .anneau{stroke:var(--m1)}.f4c .point:focus-visible .anneau{stroke:#fff}
@keyframes f4cpulse{0%,100%{transform:scale(.85);opacity:.55}50%{transform:scale(1.15);opacity:1}}`;
