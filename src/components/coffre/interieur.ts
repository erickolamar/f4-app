/** L'intérieur du coffre : gravure, mini coffres en profondeur, liste sur or sablé et carnet. */
import {lireObjectif,LIEUX,OUVERTURES,type ModeleCoffre,type OuvertureCoffre} from '../../domain/coffre';
import {montantLisible,montantPetit} from '../../domain/montants';
import {esc,feuille,logo} from './decor';
import type {LigneVue,PorteProps} from './types';

export const CSS_INTERIEUR=`
.f4c.ouvert{background:radial-gradient(circle at 50% 20%,var(--o1),var(--o2) 75%)}
.f4c .dedans{top:calc(90px + env(safe-area-inset-top,0px));left:27px;right:27px;bottom:calc(29px + env(safe-area-inset-bottom,0px));padding:8px 6px 6px;background:var(--filigrane) no-repeat 50% calc(100% - 40px)/64% auto,linear-gradient(var(--po1),var(--po2))}
.f4c .cadre{inset:calc(70px + env(safe-area-inset-top,0px)) 13px calc(14px + env(safe-area-inset-bottom,0px));border-radius:5px;border-style:solid;border-width:20px 14px 15px;border-color:var(--c1) var(--c2) var(--c3) var(--c4);box-shadow:0 0 0 6px var(--c5),0 0 0 9px var(--c6),0 14px 22px #000a,inset 0 18px 22px -8px #000d,inset 13px 0 15px -9px #000c,inset -13px 0 15px -9px #000c}
.f4c .haut{top:env(safe-area-inset-top,0px)}
.f4c.ouvert .haut{padding:8px 12px;gap:10px}
.f4c.ouvert .haut .pil,.f4c .haut .coffre-i{flex:none;width:46px;height:46px;min-height:46px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;font-size:24px;font-weight:700;color:#07121d;background:radial-gradient(circle at 34% 28%,var(--m1),var(--m2) 62%,var(--m3));box-shadow:0 4px 8px #0008,inset 0 -2px 3px #0006;touch-action:none}
.f4c.ouvert .haut .nom{position:relative;height:40px;line-height:36px;padding:0 18px;border-radius:8px;border:2px solid var(--m3);background:linear-gradient(135deg,var(--m1),var(--m2));color:#07121d;text-shadow:none;text-align:center;text-transform:uppercase;letter-spacing:2px;font-size:13px}
.f4c.ouvert .haut .nom::before,.f4c.ouvert .haut .nom::after,.f4c .or::before,.f4c .or::after{content:'';position:absolute;top:50%;margin-top:-3px;width:6px;height:6px;border-radius:50%;background:var(--m3)}
.f4c.ouvert .haut .nom::before,.f4c .or::before{left:7px}.f4c.ouvert .haut .nom::after,.f4c .or::after{right:7px}
.f4c .or{position:relative;overflow:hidden;background:linear-gradient(135deg,var(--m1),var(--or) 45%,var(--m2));color:#07121d;border:3px solid var(--m3);border-radius:13px;text-align:center;box-shadow:0 6px 12px #0007}
.f4c .plaque.or{margin:0 30px;min-width:0;padding:9px 14px 5px}.f4c .plaque h2{font-size:11px;letter-spacing:5px;font-weight:400}.f4c .montant{font-size:42px;line-height:1.1;font-weight:700;letter-spacing:0}.f4c .plaque .cree{font-size:9.5px;opacity:.75;margin-top:2px}
.f4c .reflet{position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,#fff9,transparent);animation:f4creflet 4.5s 1s ease-out infinite;pointer-events:none}@keyframes f4creflet{0%{left:-60%}30%,100%{left:130%}}
.f4c .grave{position:relative;border-radius:10px;border:2px solid var(--m2);background:linear-gradient(145deg,var(--p1),var(--p2) 55%,var(--p3));box-shadow:inset 0 1px 0 var(--lum),inset 0 -2px 4px #040b14,0 5px 9px #0008;color:var(--enc);font-weight:700;text-shadow:0 -1.5px 0 #000,-1px -1px 0 #000,0 1.5px 0 var(--lum)}
.f4c .grave::before,.f4c .grave::after{content:'';position:absolute;top:5px;width:5px;height:5px;border-radius:50%;background:var(--m1);box-shadow:inset 0 -1px 1px #0008}.f4c .grave::before{left:5px}.f4c .grave::after{right:5px}
.f4c .grave b{display:block;font:700 16.5px Georgia,serif}
.f4c .jauge.grave{margin:8px 4px 0;padding:7px 14px 8px;font-size:11.5px;line-height:1.35;text-align:center;color:var(--enc)}.f4c .jauge.grave b{font-size:15px;color:var(--enc)}
.f4c .jauge .barre{height:8px;margin:5px 0 3px;background:#0006;border:0;box-shadow:inset 0 2px 3px #000b,0 1px 0 #ffffff55}.f4c .barre i{background:linear-gradient(var(--m1),var(--m2));transition:width 1.6s cubic-bezier(.3,.8,.2,1)}
.f4c .manque{display:block;font-size:11.5px;margin-top:2px}
.f4c .suivi{display:flex;gap:14px;align-items:center;margin:12px 4px 6px;text-align:left}
.f4c .cad{position:relative;flex:none;width:122px;height:122px}.f4c .cad svg{width:100%;height:100%;filter:drop-shadow(0 5px 7px #0008)}
.f4c .aig{transform-origin:64px 64px;transition:transform 1.6s cubic-bezier(.2,.9,.2,1)}
.f4c .cad .rond{position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center}.f4c .cad .rond::before,.f4c .cad .rond::after{display:none}
.f4c .cad .rond strong{font-size:34px;font-weight:900;line-height:1}.f4c .cad .rond small{color:var(--enc);font-size:9px;font-weight:900;letter-spacing:2px;margin-right:-2px}
.f4c .suivi>.grave{flex:1;min-width:0;padding:12px;font-size:13px;line-height:1.55}.f4c .suivi>.grave span{display:block}
.f4c .lingots-l{display:flex;flex-direction:column;align-items:center;gap:1px}.f4c .lingots-l>div{display:flex;gap:4px}
.f4c .lingot{width:50px;height:19px;background:linear-gradient(var(--m1),var(--or) 40%,var(--m2));clip-path:polygon(13% 0,87% 0,100% 100%,0 100%);color:var(--m3);font:italic 800 11px sans-serif;text-align:center;line-height:19px}.f4c .neuf .lingot{animation:f4ctombe .45s backwards}@keyframes f4ctombe{from{opacity:0;transform:translateY(-18px)}}
.f4c .planche{height:10px;border-radius:3px;margin:0 -4px;background:linear-gradient(var(--m2),var(--m3) 55%,#2a1d0b);box-shadow:0 7px 10px #0008}.f4c .planche.bas-p{margin-top:8px}
.f4c .cases{display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;padding:11px 4px 10px 0;margin:2px -6px 0;scrollbar-width:none;touch-action:pan-x;scroll-snap-type:x proximity}.f4c .cases::-webkit-scrollbar{display:none}
.f4c .case-c{position:relative;flex:none;width:122px;height:112px;margin-left:34px;scroll-snap-align:start;scroll-margin-left:34px;transition:transform .2s}
.f4c .case-c .mini{width:100%;height:100%;perspective:1400px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.f4c .creux{position:absolute;inset:0;overflow:hidden;border-radius:3px;display:flex;flex-direction:column;align-items:center;padding-top:14px;text-align:center;border-style:solid;border-width:13px 8px 10px;border-color:var(--k1) var(--k2) var(--k3) var(--k4);background:linear-gradient(145deg,var(--p1),var(--p2) 55%,var(--p3));box-shadow:0 0 0 3px var(--m2),inset 0 9px 11px -3px #000c,inset 7px 0 9px -5px #0009,inset -7px 0 9px -5px #0009;color:var(--enc);text-shadow:0 -1.5px 0 #000,-1px -1px 0 #000,0 1.5px 0 var(--lum)}
.f4c .creux span{font:700 12px Georgia,serif;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.f4c .creux strong{font-size:28px;font-weight:900;line-height:1.2;white-space:nowrap}.f4c .creux small{color:var(--enc);font-size:9.5px;font-weight:800;white-space:nowrap;letter-spacing:-.2px}
.f4c .creux::before{content:'';position:absolute;inset:-40%;background:repeating-conic-gradient(var(--trait) 0 8deg,transparent 8deg 24deg);-webkit-mask:radial-gradient(circle,#000 10%,transparent 62%);mask:radial-gradient(circle,#000 10%,transparent 62%);opacity:0;pointer-events:none}
.f4c .mini.on .creux::before{animation:f4crayons 2.2s ease-out}@keyframes f4crayons{20%{opacity:1}100%{opacity:0;transform:rotate(70deg)}}
.f4c .jauge.grave>b,.f4c .jauge.grave>span,.f4c .suivi>.grave>b,.f4c .suivi>.grave>span,.f4c .cad .rond>strong,.f4c .cad .rond>small,.f4c .creux>span,.f4c .creux>strong,.f4c .creux>small{display:block;color:transparent;text-shadow:none;-webkit-background-clip:text;background-clip:text;background-image:linear-gradient(180deg,var(--h0) 0,var(--h1) 30%,var(--h2) 52%,var(--h3) 100%);filter:drop-shadow(0 -.8px 0 #000c) drop-shadow(0 .8px 0 color-mix(in srgb,var(--lum) 40%,transparent))}
.f4c .jauge.grave>b,.f4c .suivi>.grave>b,.f4c .cad .rond>strong,.f4c .creux>strong{color:transparent;background-image:linear-gradient(180deg,var(--f0) 0,var(--f1) 35%,var(--f2) 60%,var(--f3) 100%)}
.f4c .feuille .qr{margin-bottom:9px;padding:9px 11px;border-radius:12px;background:#fff1c24d;box-shadow:inset 0 2px 6px #3a2505b0,0 1.5px 0 var(--clair);text-align:left}.f4c .feuille .qr b{display:block;font:800 14px Georgia,serif}.f4c .feuille .qr span{font-size:13.5px;line-height:1.4}
.f4c .feuille .det{display:flex;justify-content:space-between;padding:6px 12px;border-bottom:1px solid #4a300a66;font-size:14px}
.f4c .feuille .nat.reg{border-color:#6b2a12;color:#6b2a12;font-weight:800}
.f4c .volet{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-radius:11px;border:4px solid var(--m3);background:linear-gradient(135deg,var(--m1),var(--m2) 55%,var(--or));box-shadow:inset 0 0 0 2px var(--m1),inset 0 0 0 5px var(--m2),inset 0 0 18px var(--m3);color:#07121d;transform-origin:left center;transition:transform .9s cubic-bezier(.3,.8,.2,1);font-weight:700;font-size:12px}
.f4c .volet svg{width:74px;height:74px;overflow:visible;filter:drop-shadow(0 3px 3px #0009)}.f4c .volet em{font-style:normal;max-width:90%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.f4c .volet>*{transition:opacity .15s}.f4c .volet s{position:absolute;right:2px;width:15px;height:8px;border-radius:2px;background:linear-gradient(var(--m1),var(--m2) 75%);box-shadow:0 1px 2px #000a;transition:transform .35s .55s}
.f4c .g1,.f4c .g2{transform-box:fill-box;transform-origin:center;transition:transform 1s cubic-bezier(.45,0,.2,1)}.f4c .mini.tourne .g1,.f4c .mini.on .g1{transform:rotate(240deg)}.f4c .mini.tourne .g2,.f4c .mini.on .g2{transform:rotate(-480deg)}
.f4c .mini.tourne .volet s,.f4c .mini.on .volet s{transform:translateX(-13px)}
.f4c .mini.on .volet{transform:rotateY(-102deg);box-shadow:0 0 0 1px var(--m3),inset -8px 0 10px -4px var(--m3);background:linear-gradient(90deg,var(--m2),var(--or) 45%,var(--m2))}.f4c .mini.on .volet>*:not(s){opacity:0;transition-delay:.45s}
.f4c .case-c .info{position:absolute;top:1px;right:1px;z-index:3;width:22px;height:22px;border-radius:50%;background:var(--o2);border:1.5px solid var(--or);color:var(--or);font:italic 700 12px Georgia,serif}
.f4c .case-c.leve{transform:scale(1.09) rotate(-2deg);filter:drop-shadow(0 12px 14px #000);z-index:5}
.f4c .points-c{display:flex;gap:6px;justify-content:center;margin:-4px 0 2px}.f4c .points-c i{width:6px;height:6px;border-radius:50%;background:#ffffff33}.f4c .points-c i.on{width:16px;border-radius:4px;background:var(--or)}
.f4c .objets-c{display:flex;gap:10px;align-items:center;margin:10px 0 0;padding:0 4px}
.f4c .liste-b{flex:none;width:76px;height:86px;border-radius:5px 10px 10px 5px;border:2px solid var(--m2);background:linear-gradient(90deg,var(--m3) 0 9px,var(--po1) 9px);color:var(--or);font:700 13px Georgia,serif;letter-spacing:.5px;line-height:1.3;padding-left:8px;box-shadow:0 5px 9px #0009}
.f4c .livre-c{flex:1;min-width:0;height:86px;position:relative;perspective:700px}
.f4c .livre-c .pages-c{position:absolute;inset:3px 4px;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:6px 8px;border-radius:4px 9px 9px 4px;background:repeating-linear-gradient(#f3e6c6 0 15px,#d8c59a 15px 16px);color:#3a2a12;font:11px Georgia,serif}.f4c .pages-c>span{display:flex;justify-content:space-between;gap:6px;white-space:nowrap;overflow:hidden}
.f4c .livre-c .couv{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:5px 11px 11px 5px;border:2px solid var(--m2);background:linear-gradient(120deg,#6a3b22,#3c1f12);color:var(--or);font:700 16px Georgia,serif;letter-spacing:4px;box-shadow:inset 9px 0 0 #2a150b;transform-origin:left;transition:transform .9s,opacity .2s .7s;backface-visibility:hidden}
.f4c .livre-c .couv::after{content:'';position:absolute;right:10px;top:-2px;bottom:-2px;width:11px;background:linear-gradient(90deg,var(--m2),var(--m1),var(--m2));opacity:.8}.f4c .livre-c.lu .couv{transform:rotateY(-160deg);opacity:0}
.f4c .molette{position:relative;flex:none;width:84px;height:84px}
.f4c .molette>button:first-child{width:84px;height:84px;display:grid;place-items:center;border-radius:50%;border:4px solid var(--m3);background:radial-gradient(circle at 34% 28%,var(--m1),var(--m2) 62%,var(--m3));color:#07121d;box-shadow:0 4px 8px #0008,inset 0 -2px 3px #0006;transition:transform .7s}.f4c .molette.act>button:first-child{transform:rotate(180deg)}
.f4c .tiroir{position:absolute;right:0;z-index:6;width:142px;height:46px;font-weight:700;opacity:0;pointer-events:none;transform:translateY(20px) scale(.6);transition:.35s}.f4c .tiroir.or{position:absolute}.f4c .molette.act .tiroir{opacity:1;pointer-events:auto;transform:none}
.f4c .dedans>.refermer{margin:auto 0 0;width:100%;min-height:52px;flex:none;letter-spacing:1px;font-weight:700;color:#07121d}
.f4c .dedans>.objets-c{margin-bottom:8px}

/* Toutes les fenêtres du coffre montent du bas : une plaque sablée F4, les lignes en creux, les lettres gravées. */
.f4c .voile{background:#02080fb8}
.f4c .feuille{position:relative;max-height:84%;padding:16px 14px calc(22px + env(safe-area-inset-bottom,0px));border-radius:16px 16px 0 0;border-style:solid;border-width:13px 10px 0;border-color:var(--c1) #8a6128 var(--c3) var(--c4);border-right-color:var(--c2);background:var(--sable);box-shadow:0 0 0 4px var(--c5),0 -18px 30px #000c,inset 0 10px 14px -7px #2a1a02b0;animation:f4cmonte .42s cubic-bezier(.2,.8,.2,1)}
@keyframes f4cmonte{from{transform:translateY(100%)}}.f4c .feuille.fixe,.f4c .feuille.fixe .lg{animation:none}
.f4c .feuille,.f4c .feuille *{color:var(--encre);text-shadow:0 1.6px 0 var(--clair),0 -1px 0 #0000008c}
.f4c .feuille h3{position:relative;display:block;margin:0 0 14px;padding:0 34px;text-align:center;font:700 18px Georgia,serif;letter-spacing:2.5px;text-transform:uppercase}.f4c .feuille h3 button{position:absolute;right:-6px;top:50%;margin-top:-18px;width:36px;height:36px;min-width:0;font-size:25px}
.f4c .lg{display:flex;align-items:flex-start;gap:10px;width:100%;margin:0 0 10px;padding:11px;border-radius:12px;background:#fff1c24d;box-shadow:inset 0 2px 6px #3a2505b0,inset 0 -1px 0 #fff6d8,0 1.5px 0 var(--clair);text-align:left;animation:f4cpose .45s calc(var(--k,0)*.07s) backwards}@keyframes f4cpose{from{transform:translateY(18px);opacity:0}}
.f4c .lg.sel{background:#fff6d699;box-shadow:inset 0 0 0 2px var(--c6),0 1.5px 0 var(--clair)}
.f4c .lg .coche{flex:none;width:30px;height:30px;border-radius:8px;font-size:20px;font-weight:900;background:#3a250522;box-shadow:inset 0 2px 4px #2a1a02cc,0 1px 0 var(--clair)}
.f4c .lg .nomc{flex:1;min-width:0;font:700 16px Georgia,serif;overflow-wrap:anywhere}.f4c .lg .nomc small{display:block;font:700 12px Georgia,serif;margin-top:2px}
.f4c .lg .nat{display:inline-block;margin-top:4px;padding:3px 9px;border-radius:9px;font:800 11px Georgia,serif;background:#3a25051c;box-shadow:inset 0 1px 3px #3a250599,0 1px 0 var(--clair)}
.f4c .lg .mt{flex:none;min-height:30px;font:900 18px system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums}
.f4c .lg.fait{opacity:.62}.f4c .lg.fait .nomc>span,.f4c .lg.fait .mt{text-decoration:line-through}
.f4c .feuille .total{display:flex;justify-content:space-between;align-items:center;margin:4px 6px 8px;padding:0;border:0;font-weight:800;text-align:left}.f4c .feuille .total small{display:block;font-size:12px;font-weight:600}.f4c .feuille .total b{font-size:23px;white-space:nowrap}
.f4c .feuille .champ{min-height:50px;border:0;border-radius:10px;font-size:16px;background:#3a250518;box-shadow:inset 0 2px 5px #3a250599,0 1px 0 var(--clair)}.f4c .feuille .champ.replie{min-height:0;box-shadow:none}.f4c .feuille .champ::placeholder{color:#5a3d13}
.f4c .feuille .plus-liste{display:block;width:46px;height:46px;margin:6px auto;border-radius:50%;background:#3a25051c;box-shadow:inset 0 2px 5px #3a250599,0 1px 0 var(--clair);font-size:24px}.f4c .feuille .plus-liste[hidden]{display:none}
.f4c .feuille .plein{min-height:50px;margin-top:8px;border-radius:12px;font:800 15px Georgia,serif;background:#3a25051c;box-shadow:inset 0 3px 6px #3a2505a8,0 1px 0 var(--clair)}
.f4c .feuille .deux-b{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}
.f4c .feuille .ligne,.f4c .feuille .mvt{border:0;border-radius:12px;background:#fff1c24d;box-shadow:inset 0 2px 6px #3a2505b0,0 1.5px 0 var(--clair)}
.f4c .feuille .ligne.sel{background:#fff6d699;box-shadow:inset 0 0 0 2px var(--c6),0 1.5px 0 var(--clair)}
.f4c .feuille .case{border-color:var(--encre)}.f4c .feuille .sel .case{background:var(--encre)}.f4c .feuille .sel .case::after{color:var(--or);text-shadow:none}
.f4c .feuille .chiffres button{border-color:var(--c6);background:#3a250518;box-shadow:inset 0 2px 5px #3a250599}
.f4c .feuille small,.f4c .feuille .note,.f4c .feuille .erreur{font-weight:700;opacity:1}.f4c .feuille .note{font-size:13px}
.f4c .feuille .total b,.f4c .feuille .ligne em,.f4c .feuille .mvt b{color:var(--encre)}
.f4c .mvt{display:flex;justify-content:space-between;gap:10px;width:100%;margin-bottom:10px;padding:12px 11px;text-align:left;font:700 13.5px Georgia,serif}.f4c .mvt b{white-space:nowrap;font:900 17px system-ui,sans-serif}
@media (prefers-reduced-motion:reduce){.f4c .feuille,.f4c .lg,.f4c .reflet,.f4c .lingot,.f4c .creux::before{animation:none!important}.f4c .volet,.f4c .g1,.f4c .g2,.f4c .aig,.f4c .barre i{transition:none!important}}
`;
const F=(n:number)=>montantLisible(n);
const NATURES={besoin:'Besoin',engagement:'Engagement',investissement:'Investissement'} as const;
const jour=(d:string)=>new Date(d.slice(0,10)+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace(/^1 /,'1er ');
/** Les matières de l'intérieur, propres à chaque modèle : plaques, creux, cadre et sable des fenêtres. */
const MATIERES:Record<ModeleCoffre,Record<string,string>&{grain:string}>={
 royal:{o1:'#1d3a5c',o2:'#07121d',po1:'#16304d',po2:'#0a1a2c',p1:'#2b5080',p2:'#203f68',p3:'#173256',lum:'#82a7d4',enc:'#f0cd85',k1:'#03090f',k2:'#1c3656',k3:'#4d729c',k4:'#0a1a2e',c1:'#3f2908',c2:'#7a5620',c3:'#f7dc9d',c4:'#654516',c5:'#c2963f',c6:'#5a3d13',encre:'#2b1a03',clair:'#fff0c4',grain:'#d9b465',h0:'#a67c31',h1:'#b58c3f',h2:'#f0cd85',h3:'#f7da99',f0:'#b9883a',f1:'#c8953f',f2:'#d6a34b',f3:'#dcab55'},
 titan:{o1:'#343a42',o2:'#0c0d0f',po1:'#2a2f36',po2:'#121418',p1:'#5a626c',p2:'#434a53',p3:'#2f353d',lum:'#a9b4bf',enc:'#f2f6fa',k1:'#050607',k2:'#2b3036',k3:'#7b848f',k4:'#15181c',c1:'#24272c',c2:'#5b636d',c3:'#e6ebf0',c4:'#474e57',c5:'#9aa3ad',c6:'#3a4048',encre:'#14171b',clair:'#f4f7fa',grain:'#c3ccd4',h0:'#8f9aa6',h1:'#9fa9b4',h2:'#f2f6fa',h3:'#ffffff',f0:'#8793a0',f1:'#96a1ad',f2:'#a7b2bd',f3:'#b2bcc7'},
};
/** Sablé uni marqué F4 : le grain et le monogramme sont dessinés sur place, sans image à charger. */
const sables:Partial<Record<ModeleCoffre,string>>={};
function fondSable(modele:ModeleCoffre){
 const deja=sables[modele];if(deja)return deja;
 const base=MATIERES[modele].grain,sombre=modele==='royal'?[74,46,6]:[40,46,54],clair=modele==='royal'?[255,247,214]:[250,252,255];
 let grain='';
 try{const c=document.createElement('canvas');c.width=c.height=192;const x=c.getContext('2d')!,d=x.createImageData(192,192);let g=4;
  for(let i=0;i<d.data.length;i+=4){g=(g*16807)%2147483647;const r=g/2147483647,[R,V,B]=r>.62?clair:sombre,A=r>.62?(r-.62)*330:r<.38?(.38-r)*300:0;d.data[i]=R;d.data[i+1]=V;d.data[i+2]=B;d.data[i+3]=A;}
  x.putImageData(d,0,0);grain=`url(${c.toDataURL()}) 0 0/96px 96px,`;}catch{/* sans grain : le fond uni suffit */}
 const m=(x:number,y:number)=>`<g transform="translate(0 1.2)" opacity=".5">${logo(x,y,40,'#fffdf2',false)}</g><g opacity=".22">${logo(x,y,40,modele==='royal'?'#5a3b08':'#2a3038',false)}</g>`;
 const motif='<svg xmlns="http://www.w3.org/2000/svg" width="120" height="92">'+m(30,23)+m(90,69)+'</svg>';
 return sables[modele]=`url("data:image/svg+xml,${encodeURIComponent(motif)}") 0 0/120px 92px,${grain}linear-gradient(${base},${base})`;
}
export function teinter(e:HTMLElement,modele:ModeleCoffre){
 for(const [k,v] of Object.entries(MATIERES[modele]))if(k!=='grain')e.style.setProperty('--'+k,v);
 e.style.setProperty('--sable',fondSable(modele));
 e.style.setProperty('--filigrane',`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 778 507" width="778" height="507"><g opacity=".07">'+logo(389,253,778,'#f6f5f1',false)+'</g></svg>')}")`);
}
const roue=(r:number,n:number,creux:number)=>{let d='';for(let i=0;i<n;i++){const a=i*2*Math.PI/n,p=(da:number,q:number)=>(q*Math.cos(a+da/n*6.283)).toFixed(1)+' '+(q*Math.sin(a+da/n*6.283)).toFixed(1);d+=(i?'L':'M')+p(0,creux)+'L'+p(.17,r)+'L'+p(.45,r)+'L'+p(.62,creux);}return d+'Z';};
const engrenage=()=>`<svg viewBox="-40 -40 80 80" aria-hidden="true"><defs><linearGradient id="f4c-laiton" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--m1)"/><stop offset=".45" style="stop-color:var(--m2)"/><stop offset="1" style="stop-color:var(--m3)"/></linearGradient></defs><g class="g1"><path d="${roue(34,14,28)}" fill="url(#f4c-laiton)" style="stroke:var(--m3)" stroke-width="1.2"/><circle r="22" style="fill:var(--o2);stroke:var(--m2)" stroke-width="2"/>${[0,60,120,180,240,300].map(a=>`<path d="M-3 0L-2-21H2L3 0Z" fill="url(#f4c-laiton)" transform="rotate(${a})"/>`).join('')}<circle r="9" fill="url(#f4c-laiton)" style="stroke:var(--m3)"/><circle r="3.5" style="fill:var(--o2)"/></g><g transform="translate(29 27)"><g class="g2"><path d="${roue(13,8,9.5)}" fill="url(#f4c-laiton)" style="stroke:var(--m3)"/><circle r="4" style="fill:var(--o2);stroke:var(--m2)"/></g></g></svg>`;
/** Le cadran des jours : une graduation par jour sur un tour de trente. */
const cadran=()=>{let t='';for(let i=0;i<30;i++)t+=`<path d="M64 14v7" data-cran="${i}" transform="rotate(${i*12} 64 64)" stroke-width="2" style="stroke:var(--k3)"/>`;
 return `<svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="61" style="fill:var(--m2)"/><circle cx="64" cy="64" r="53" style="fill:var(--o2);stroke:var(--m3)" stroke-width="3"/>${t}<g class="aig"><path d="M64 13l5 13h-10z" style="fill:var(--m1)"/></g></svg>`;};
/** Les chiffres montent jusqu'à leur valeur. */
function monter(e:HTMLElement,de:number,a:number,duree=900,ecrire:(n:number)=>string=F){
 const signe=e.dataset.s||'';if(de===a){e.textContent=signe+ecrire(a);return;}
 const t0=performance.now();(function f(t:number){const q=Math.min(1,Math.max(0,(t-t0)/duree));e.textContent=signe+ecrire(q<1?Math.round(de+(a-de)*(1-Math.pow(1-q,3))):a);if(q<1)requestAnimationFrame(f);})(t0);
}
export interface Contexte{
 ecran:HTMLElement;props:{current:PorteProps};dedans:()=>HTMLElement;maj:()=>void;bruit:(f:number,d:number,v:number,forme?:OscillatorType)=>void;
 executer:(w:ReturnType<typeof feuille>,commande:Record<string,unknown>,apres?:()=>void)=>void;
 mouvement:(entre:boolean)=>void;partager:()=>void;ouverture:(permis?:OuvertureCoffre[])=>void;fermer:()=>void;
 modele:()=>void;
}
export function monterInterieur(ctx:Contexte){
 const {ecran,props}=ctx;
 const coches=new Map<string,number>(),ouverts=new Set<string>(),vus=new Set<string>();let minuteries:any[]=[],defile=0;
 // Ce qui était affiché avant : les chiffres repartent de là, et de zéro à l'ouverture.
 let avant={total:0,jours:0,jauge:0},neuf=true;
 const nettoyer=()=>{minuteries.forEach(clearTimeout);minuteries=[];};
 const apresCommande=(commande:Record<string,unknown>,puis?:()=>void,dire?:(m:string)=>void)=>{const e=props.current.onCommande(commande);if(e){dire?.(e);return false;}setTimeout(()=>{ctx.maj();puis?.();},60);return true;};
 /** Une fenêtre qui monte du bas. À l'ouverture ses chiffres montent ; lors d'un simple rafraîchissement elle ne bouge pas. */
 const fenetre=(titre:string,html:string,fixe=false)=>{const w=feuille(ecran,titre,html);if(fixe)w.f.classList.add('fixe');else w.tous('[data-v]').forEach(e=>monter(e,0,Number(e.dataset.v)));return w;};
 const valeur=(n:number,classe:string,balise='span',signe='')=>`<${balise} class="${classe}" data-v="${n}"${signe?` data-s="${signe}"`:''}>${signe}${F(n)}</${balise}>`;

 function rendre(){
  const p=props.current,d=ctx.dedans(),haut=d.scrollTop,invite=!!p.invite;
  nettoyer();
  const reste=p.liste.reduce((n,x)=>n+(x.reste??(x.paye?0:x.montant)),0),manque=Math.max(0,reste-p.montantBrut);
  const fait=p.objectif?p.montantBrut+p.paye:0,part=p.objectif?Math.min(100,fait*100/p.objectif.montant):0,lit=Math.min(30,p.preservation);
  let h=`<div class="plaque or"><i class="reflet"></i><h2>${esc(p.nom)}</h2><div class="montant" data-total>${esc(p.montant)}</div><div class="cree">FCFA${p.creeLe?' · créé le '+esc(p.creeLe):''}</div></div>`;
  if(p.objectif)h+=`<div class="jauge grave"><b>${F(fait)} sur ${F(p.objectif.montant)}</b><span>${esc(p.objectif.libelle)}${p.paye?' · dont '+F(p.paye)+' déjà payés':''}</span><div class="barre"><i style="width:${avant.jauge}%"></i></div>${manque?`<span class="manque">Il manque ${F(manque)} pour toute la liste</span>`:''}</div>`;
  h+=`<div class="suivi"><div class="cad">${cadran()}<div class="grave rond"><strong data-jours>${p.preservation}</strong><small>${p.preservation>1?'JOURS':'JOUR'}</small></div></div><div class="grave"><b>Sans mouvement</b>${p.depuis?`<span>depuis le ${esc(p.depuis)}</span>`:''}<span>Niveau ${esc(p.palier||p.niveau)}</span>${p.suivant?`<span>${esc(p.suivant)}</span>`:''}${p.record>p.preservation?`<span>record ${p.record} j</span>`:''}</div></div>`;
  if(p.alerte)h+=`<div class="alerte">⚠ ${esc(p.alerte)}</div>`;
  h+=`<div class="lingots-l${neuf?' neuf':''}">`+[1,2,3].map((n,r)=>'<div>'+Array.from({length:n},(_,i)=>`<span class="lingot" style="animation-delay:${(.5+(3-r)*.2+i*.07).toFixed(2)}s">F4</span>`).join('')+'</div>').join('')+'</div><div class="planche"></div>';
  if(p.emplacements.length){
   h+='<div class="cases">'+p.emplacements.map(e=>`<div class="case-c" data-case="${esc(e.compteId)}"><button class="mini${ouverts.has(e.compteId)?' on':''}" data-mini="${esc(e.compteId)}" aria-label="Mini coffre ${esc(e.nom)}"><span class="creux"><span>${esc(e.nom)}</span><strong>${montantPetit(e.valeur)}</strong>${e.depuis?`<small>depuis le ${esc(e.depuis)}</small>`:''}</span><span class="volet"><s style="top:20px"></s><s style="top:52px"></s><s style="top:84px"></s>${engrenage()}<em>${esc(e.nom)}</em></span></button>${invite?'':`<button class="info" data-info="${esc(e.compteId)}" aria-label="Où se trouve cet argent : ${esc(e.nom)}">i</button>`}</div>`).join('')+'</div>';
   if(p.emplacements.length>2)h+='<div class="points-c">'+p.emplacements.map(()=>'<i></i>').join('')+'</div>';
   h+='<div class="planche bas-p"></div>';
  }
  h+='<div class="objets-c">'+(p.objectif&&(!invite||p.liste.length)?'<button class="liste-b" data-a="liste">Ma<br>liste</button>':'');
  if(!invite){
   h+='<button class="livre-c" data-a="carnet" aria-label="Carnet"><span class="pages-c">'+p.carnet.slice(0,3).map(x=>`<span><span>${esc(x.libelle.split(' · ').slice(0,2).join(' · '))}</span><b>${esc(x.valeur)}</b></span>`).join('')+'</span><span class="couv">CARNET</span></button>';
   h+='<div class="molette"><button data-a="mouvement" aria-label="Alimenter ou retirer" aria-expanded="false"><svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 33V11m-7 7l7-7 7 7M29 11v22m-7-7l7 7 7-7"/></svg></button><button class="or tiroir" data-a="alimenter" style="bottom:'+(p.vide?'96':'150')+'px">↓ Alimenter</button>'+(p.vide?'':'<button class="or tiroir" data-a="retirer" style="bottom:96px">↑ Retirer</button>')+'</div>';
  }
  h+='</div>';
  if(invite)h+='<p class="note">Vous pouvez regarder, pas retirer.</p>';
  h+='<button class="or refermer" data-a="refermer">Refermer le coffre</button>';
  // Le filigrane F4 est peint sur le fond du coffre : il reste en place quand le contenu défile.
  d.innerHTML=h;d.scrollTop=haut;
  // Le grand total, les jours, la jauge et l'aiguille montent ensemble.
  const total=d.querySelector('[data-total]') as HTMLElement,jours=d.querySelector('[data-jours]') as HTMLElement,aig=d.querySelector('.aig') as SVGElement&{style:CSSStyleDeclaration};
  if(neuf){total.textContent=F(0);jours.textContent='0';}else{total.textContent=F(avant.total);}
  aig.style.transform=`rotate(${Math.min(30,avant.jours)*12}deg)`;
  const depart=avant;
  minuteries.push(setTimeout(()=>{monter(total,depart.total,p.montantBrut,neuf?1600:900);monter(jours,depart.jours,p.preservation,1600);aig.style.transform=`rotate(${lit*12}deg)`;const j=d.querySelector('.barre i') as HTMLElement|null;if(j)j.style.width=part+'%';(Array.from(d.querySelectorAll('[data-cran]')) as SVGElement[]).forEach(c=>{if(Number(c.getAttribute('data-cran'))<lit)(c as any).style.stroke='var(--or)';});avant={total:p.montantBrut,jours:p.preservation,jauge:part};neuf=false;},neuf?500:30));
  const actions:Record<string,(b:HTMLElement)=>void>={liste:()=>voirListe(),carnet:b=>{b.classList.add('lu');ctx.bruit(1200,.05,.1);setTimeout(()=>{if(!b.isConnected)return;voirCarnet();setTimeout(()=>b.classList.remove('lu'),900);},750);},refermer:()=>{ctx.fermer();},
   mouvement:b=>{const on=b.parentElement!.classList.toggle('act');b.setAttribute('aria-expanded',String(on));ctx.bruit(700,.08,.1);},
   alimenter:()=>ctx.mouvement(true),retirer:()=>ctx.mouvement(false)};
  (Array.from(d.querySelectorAll('[data-a]')) as HTMLElement[]).forEach(b=>b.onclick=()=>actions[b.dataset.a!](b));
  (Array.from(d.querySelectorAll('[data-info]')) as HTMLElement[]).forEach(b=>b.onclick=()=>ou(b.dataset.info!));
  interroger(d);
  cases(d,invite);
 }
 /** Toute valeur et tout cadre répondent : qu’est-ce que c’est, à quoi ça sert, depuis quand. */
 const reponses=(x:[string,string,string])=>['Qu’est-ce que c’est ?','À quoi ça sert ?','Depuis quand ?'].map((t,i)=>`<div class="qr"><b>${t}</b><span>${esc(x[i])}</span></div>`).join('');
 const detail=(a:string,b:string)=>`<div class="det"><span>${esc(a)}</span><b>${b}</b></div>`;
 const question=(titre:string,x:[string,string,string],plus='')=>fenetre(titre,reponses(x)+plus);
 const cree=()=>props.current.creeLe?'Coffre créé le '+props.current.creeLe+'.':'Depuis la création du coffre.';
 const questions:Record<string,()=>void>={
  reserve:()=>{const p=props.current;question(p.nom,['L’argent mis de côté dans ce coffre : '+F(p.montantBrut)+' FCFA.','Il reste sur vos comptes, mais il sort de votre disponible.',cree()],p.emplacements.map(e=>detail(e.nom,F(e.valeur))).join(''));},
  objectif:()=>{const p=props.current,o=p.objectif!,fait=p.montantBrut+p.paye;question(o.libelle||'Mon objectif',['Votre objectif : '+F(o.montant)+' FCFA.','Voir ce que vous avez réuni, payé compris, et ce qui manque.',o.depuis?'Objectif fixé le '+jour(o.depuis)+'.':'Date non enregistrée.'],detail('Au coffre',F(p.montantBrut))+detail('Déjà payé',F(p.paye))+detail('Reste à réunir',F(Math.max(0,o.montant-fait))));},
  jours:()=>{const p=props.current;question(p.preservation+(p.preservation>1?' jours':' jour'),['Le nombre de jours sans retrait pour autre chose.','Payer une ligne de votre objectif ne remet pas ce compte à zéro. Retirer pour autre chose, oui.',p.depuis?'Depuis le '+p.depuis+'.':'Il commencera avec le premier dépôt.']);},
  niveau:()=>{const p=props.current;question('Sans mouvement',['Votre niveau : '+(p.palier||p.niveau)+'.','Il monte quand la réserve reste en place.'+(p.suivant?' Prochain niveau : '+p.suivant+'.':''),p.depuis?'Depuis le '+p.depuis+'.':'Il commencera avec le premier dépôt.']);},
  lingots:()=>{question('Les lingots F4',['La marque de votre réserve.','Ils ne représentent pas un montant.',cree()]);},
  liste:()=>{question('Ma liste',['Ce que l’objectif doit payer, ligne par ligne.','Pointer chaque paiement, en entier ou en partie, et le retrouver dans « À planifier ».',cree()]);},
  carnet:()=>{question('Le carnet',['Tous les mouvements de ce coffre.','Retrouver ce qui est entré, sorti ou payé.',cree()]);},
  molette:()=>{question('Alimenter ou retirer',['La commande des mouvements du coffre.','Mettre de l’argent au coffre ou en reprendre.',cree()]);},
 };
 function interroger(d:HTMLElement){
  for(const [s,cle] of [['.plaque.or','reserve'],['.jauge','objectif'],['.cad','jours'],['.suivi>.grave','niveau'],['.lingots-l','lingots']]){const e=d.querySelector(s) as HTMLElement|null;if(e){e.style.cursor='pointer';e.onclick=()=>questions[cle]();}}
  // Les objets gardent leur toucher ; un appui long les interroge.
  for(const [s,cle] of [['.liste-b','liste'],['.livre-c','carnet'],['[data-a="mouvement"]','molette']]){const e=d.querySelector(s) as HTMLElement|null;if(!e)continue;const agir=e.onclick;let t:any,long=false;
   e.onpointerdown=()=>{long=false;t=setTimeout(()=>{long=true;navigator.vibrate?.(25);questions[cle]();},550);};e.onpointerup=e.onpointerleave=e.onpointercancel=()=>clearTimeout(t);e.oncontextmenu=v=>v.preventDefault();
   e.onclick=v=>{if(!long)agir?.call(e,v);};}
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
   // À l’ouverture du coffre, les mini coffres sont fermés : un toucher les ouvre.
   let attente:any,x0=0,pris=false,bouge=false;
   m.onpointerdown=e=>{x0=e.clientX;pris=false;bouge=false;if(invite)return;attente=setTimeout(()=>{pris=true;boite.classList.add('leve');rang.style.touchAction='none';try{m.setPointerCapture(e.pointerId);}catch{/* pointeur déjà relâché */}navigator.vibrate?.(25);},450);};
   m.onpointermove=e=>{if(pris)boite.style.transform=`translateX(${e.clientX-x0}px) scale(1.08) rotate(-2deg)`;else if(Math.abs(e.clientX-x0)>10){bouge=true;clearTimeout(attente);}};
   m.onpointercancel=()=>{clearTimeout(attente);boite.classList.remove('leve');boite.style.transform='';rang.style.touchAction='';pris=false;};
   m.onpointerup=e=>{clearTimeout(attente);if(!pris)return;const pas=Math.round((e.clientX-x0)/160),ordre=props.current.emplacements.map(x=>x.compteId),vers=Math.max(0,Math.min(ordre.length-1,k+pas));rang.style.touchAction='';boite.classList.remove('leve');boite.style.transform='';if(vers!==k){ordre.splice(vers,0,ordre.splice(k,1)[0]);apresCommande({type:'coffre_ordre',ordre});}};
   m.onclick=()=>{if(pris||bouge){pris=false;return;}const o=m.classList.toggle('on');if(!o)m.classList.remove('tourne');o?ouverts.add(id):ouverts.delete(id);if(o)monter(chiffre,0,valeur,900,montantPetit);ctx.bruit(o?700:240,.06,.15);navigator.vibrate?.(15);};
   m.oncontextmenu=e=>e.preventDefault();
  });
 }
 function ou(id:string){
  const e=props.current.emplacements.find(x=>x.compteId===id);if(!e)return;
  const w=fenetre(e.nom,reponses(['Un mini coffre : '+F(e.valeur)+' FCFA du compte « '+e.nom+' ».','Savoir d’où vient l’argent du coffre et où il se trouve.',e.depuis?'Depuis le '+e.depuis.replace(/\.$/,'')+'.':'Date non enregistrée.'])+`<p class="note">Où se trouve-t-il ?</p><input class="champ" data-l aria-label="Où se trouve cet argent" placeholder="Orange Money, tiroir du bureau…" maxlength="80" value="${esc(e.lieu||'')}"><div class="erreur" role="alert"></div><button class="plein" data-ok>Garder</button>`);
  const garder=()=>ctx.executer(w,{type:'coffre_lieu',compteId:id,lieu:w.q('[data-l]').value});
  w.q('[data-ok]').onclick=garder;w.q('[data-l]').onkeydown=(k:KeyboardEvent)=>{if(k.key==='Enter')garder();};
 }
 /* La liste, comme les pointages de F4 : cocher, payer une partie, enregistrer ou valider, puis le rapport. */
 const resteDe=(x:LigneVue)=>x.reste??(x.paye?0:x.montant);
 const enCours=(x:LigneVue)=>(x.paiements||[]).filter(p=>p.enCours).reduce((n,p)=>n+p.montant,0);
 function voirListe(fixe=false){
  const p=props.current,invite=!!p.invite,defilement=(ecran.querySelector('.voile .feuille') as HTMLElement|null)?.scrollTop||0;
  for(const id of Array.from(coches.keys()))if(!p.liste.some(x=>x.id===id&&resteDe(x)>0))coches.delete(id);
  const total=p.liste.reduce((n,x)=>n+x.montant,0),reste=p.liste.reduce((n,x)=>n+resteDe(x),0),aReg=p.liste.reduce((n,x)=>n+(x.avance||0),0),manque=Math.max(0,reste+aReg-p.montantBrut),somme=Array.from(coches.values()).reduce((n,m)=>n+m,0),ouvert=p.liste.some(x=>enCours(x)>0);
  const lignes=p.liste.map((x,k)=>{
   const r=resteDe(x),sel=coches.has(x.id),ec=enCours(x),mention=NATURES[x.nature||'besoin']+(r&&x.dateISO?' · le '+jour(x.dateISO):'')+(x.total?' · '+F(x.montant)+' sur '+F(x.total):'');
   const faits=(x.paiements||[]).reduce((t,q)=>{const m=t.find(y=>y.dateISO===q.dateISO&&!y.enCours===!q.enCours&&y.mode===q.mode);if(m)m.montant+=q.montant;else t.push({...q});return t;},[] as NonNullable<LigneVue['paiements']>).map((q,_,t)=>`<small>${r||t.length>1?F(q.montant)+' · ':''}${q.mode==='courant'?'Avancé par le courant':q.mode==='hors'?'Payé par le courant':'Payé par le coffre'} le ${jour(q.dateISO)}${q.enCours?' · en cours':''}</small>`).join('');
   return `<div class="lg${r?sel?' sel':'':x.avance?'':' fait'}" data-l="${esc(x.id)}" style="--k:${k}"><button class="coche" data-c aria-pressed="${sel||!r||ec>0}" aria-label="${esc((r?'Payer ':'Payé : ')+x.libelle)}">${sel||!r?'✓':ec?'◐':''}</button><div class="nomc"><span data-n>${esc(x.libelle)}</span>${mention?`<small>${mention}</small>`:''}${faits}${r&&r<x.montant?`<small>reste ${F(r)}</small>`:''}${sel&&coches.get(x.id)!<r?`<small>cette fois : ${F(coches.get(x.id)!)}</small>`:''}${x.avance?`<button class="nat reg" data-reg ${invite?'disabled':''}>à régulariser · ${F(x.avance)} ›</button>`:''}</div><button class="mt" data-m aria-label="Ligne ${esc(x.libelle)} : payer une partie ou modifier" data-v="${x.montant}">${F(x.montant)}</button></div>`;}).join('');
  const boutons=coches.size||ouvert?`<div class="deux-b">${coches.size?'<button class="plein" data-ok="garder">Enregistrer · '+F(somme)+'</button>':''}<button class="plein" data-ok="valider">Valider${somme?' · '+F(somme):''}</button></div>`:'';
  const w=fenetre('Ma liste',lignes+(p.liste.length?`<div class="total"><span>Total<small>payé ${F(total-reste)} · reste ${F(reste)}</small>${aReg?`<small>à régulariser ${F(aReg)}</small>`:''}${manque?`<small>il manque ${F(manque)} au coffre</small>`:''}</span>${valeur(total,'','b')}</div>`:'')
   +(invite?'':'<button class="plus-liste" data-plus aria-label="Ajouter une ligne à la liste">+</button>'+'<div class="erreur" role="alert"></div>'+boutons+(p.executions?.length?'<button class="plein" data-rapports>Rapports</button>':'')),true);
  w.f.scrollTop=defilement;
  if(invite)return;
  const dire=(m:string)=>{w.q('.erreur').textContent=m;};
  const refaire=()=>voirListe(true);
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
   const reg=boite.querySelector('[data-reg]') as HTMLElement|null;if(reg)reg.onclick=()=>regulariser(ligne());
   (boite.querySelector('[data-m]') as HTMLElement).onclick=()=>fiche(ligne());
  });
  (w.q('[data-plus]') as HTMLElement).onclick=()=>ajouter();
  w.tous('[data-ok]').forEach(b=>b.onclick=()=>payer(b.dataset.ok==='valider',dire));
  const r=w.q('[data-rapports]') as HTMLElement|null;if(r)r.onclick=()=>rapports();
 }
 /** « + » : prendre une ligne déjà dans le plan, ou en écrire une, créée dans les investissements. */
 function ajouter(garder=false){
  const p=props.current,plan=p.planDisponible||[];
  const w=fenetre('Ajouter',(plan.length?'<p class="note">Une ligne déjà dans le plan :</p>'+plan.map((x,i)=>`<button class="ligne" data-p="${i}"><span>${esc(x.libelle)}<small>${NATURES[x.type]}${x.dateISO?' · le '+jour(x.dateISO):''}</small></span><b>${F(x.montant)}</b></button>`).join(''):'')+`<p class="note">${plan.length?'Ou une':'Une'} nouvelle ligne, créée dans les investissements :</p><input class="champ" data-aj placeholder="Boissons 15000, puis Entrée" aria-label="Ajouter à la liste" enterkeyhint="enter"><div class="erreur" role="alert"></div><button class="plein" data-retour>Retour à la liste</button>`,true);
  const dire=(m:string)=>{w.q('.erreur').textContent=m;},champ=w.q('[data-aj]') as HTMLInputElement;
  (w.q('[data-retour]') as HTMLElement).onclick=()=>voirListe(true);
  if(garder||!plan.length)champ.focus();
  champ.onkeydown=(e:KeyboardEvent)=>{
   if(e.key!=='Enter')return;const m=champ.value.trim().match(/^(.*?)[\s:]+(\d[\d\s.]*)$/);
   if(!m){dire('Écrivez le nom puis le montant.');return;}
   apresCommande({type:'coffre_ligne',libelle:m[1],montant:Number(m[2].replace(/[\s.]/g,''))},()=>voirListe(true),dire);
  };
  w.tous('[data-p]').forEach(b=>b.onclick=()=>prendre(plan[Number(b.dataset.p)]));
 }
 function prendre(x:NonNullable<typeof props.current.planDisponible>[number]){
  const w=fenetre(x.libelle,`<p class="note">Montant de la ligne : ${F(x.montant)}. Combien le coffre prend-il en charge ?</p><input class="champ" data-pc aria-label="Montant pris par le coffre" inputmode="numeric" value="${x.montant}"><p class="note">La ligne reste dans le Mast-Plan. Cette part ne pèse plus sur le compte courant.</p><div class="erreur" role="alert"></div><button class="plein" data-ok>Mettre dans la liste</button>`,true);
  w.q('[data-ok]').onclick=()=>apresCommande({type:'coffre_prendre',sourceType:x.type,sourceId:x.id,montant:Number(String(w.q('[data-pc]').value).replace(/\s/g,''))},()=>voirListe(true),m=>{w.q('.erreur').textContent=m;});
 }
 function regulariser(x:LigneVue){
  const w=fenetre('Régulariser',`<p class="note">${esc(x.libelle)} : le compte courant a avancé ${F(x.avance||0)}.</p><button class="ligne" data-r="oui"><span>Rembourser le compte courant<small>Faites le transfert hors de F4, puis confirmez. Les jours sans mouvement continuent.</small></span></button><button class="ligne" data-r="non"><span>Laisser payé par le courant<small>Rien à rembourser. L’argent reste au coffre.</small></span></button><div class="erreur" role="alert"></div>`,true);
  w.tous('[data-r]').forEach(b=>b.onclick=()=>apresCommande({type:'coffre_regulariser',ligneId:x.id,rembourser:b.dataset.r==='oui'},()=>voirListe(true),m=>{w.q('.erreur').textContent=m;}));
 }
 function retirer(x:LigneVue){
  const r=resteDe(x);
  const w=fenetre('Retirer ?',`<p class="note">« ${esc(x.libelle)} » quitte la liste du coffre.${r?' Les '+F(r)+' non payés restent dans le plan et y comptent de nouveau.':''}${x.paiements?.length?' Les paiements faits restent dans l’historique.':''}</p>${x.avance?'<p class="note">Régularisez d’abord la somme avancée.</p>':'<button class="plein" data-oui>Retirer de la liste</button>'}<div class="erreur" role="alert"></div><button class="plein" data-non>Garder</button>`,true);
  (w.q('[data-non]') as HTMLElement).onclick=()=>voirListe(true);
  const oui=w.q('[data-oui]') as HTMLElement|null;if(oui)oui.onclick=()=>apresCommande({type:'coffre_ligne_retirer',ligneId:x.id},()=>{coches.delete(x.id);voirListe(true);},m=>{w.q('.erreur').textContent=m;});
 }
 /** Payer une partie, dater ou corriger une ligne. */
 function fiche(x:LigneVue){
  const r=resteDe(x);
  const w=fenetre(x.libelle,(r?`<p class="note">Reste ${F(r)}. Montant réglé cette fois :</p><input class="champ" data-part aria-label="Montant réglé cette fois" inputmode="numeric" value="${coches.get(x.id)??r}"><button class="plein" data-avec>Payer avec le coffre</button><button class="plein" data-mode="courant">Payé avec le compte courant</button>`:'')+(x.avance?'<button class="plein" data-reg>Régulariser</button>':'')+'<button class="plein" data-oter>Retirer de la liste</button>'
   +`<p class="note">Ligne</p><input class="champ" data-nom aria-label="Nom de la ligne" value="${esc(x.libelle)}"><input class="champ" data-montant aria-label="Montant de la ligne" inputmode="numeric" value="${x.montant}"><p class="note">Date prévue (facultative)</p><input class="champ" data-date type="date" aria-label="Date prévue" value="${x.dateISO||''}"><div class="erreur" role="alert"></div><button class="plein" data-ok>Garder</button>`);
  const partDite=()=>{const v=Number(String(w.q('[data-part]').value).replace(/\s/g,'').replace(',','.'));if(v>0&&v<=r)return v;w.q('.erreur').textContent='Écrivez un montant jusqu’à '+F(r)+'.';return 0;};
  const avec=w.q('[data-avec]') as HTMLElement|null;if(avec)avec.onclick=()=>{const v=partDite();if(v){coches.set(x.id,v);voirListe(true);}};
  w.tous('[data-mode]').forEach(b=>b.onclick=()=>{const v=partDite();if(v)apresCommande({type:'coffre_ligne_payee',ligneId:x.id,montant:v,mode:b.dataset.mode},()=>{coches.delete(x.id);voirListe(true);},m=>{w.q('.erreur').textContent=m;});});
  const reg=w.q('[data-reg]') as HTMLElement|null;if(reg)reg.onclick=()=>regulariser(x);
  (w.q('[data-oter]') as HTMLElement).onclick=()=>retirer(x);
  w.q('[data-ok]').onclick=()=>{
   const n=(t:string)=>Number(String(t).replace(/\s/g,'').replace(',','.')),montant=n(w.q('[data-montant]').value),libelle=String(w.q('[data-nom]').value),dateISO=String(w.q('[data-date]').value);
   const part=r?n(w.q('[data-part]').value):0,nouveau=Math.max(0,montant-(x.montant-r));
   if(r&&(!(part>=0)||part>nouveau)){w.q('.erreur').textContent='Le paiement dépasse ce qui reste.';return;}
   const change=montant!==x.montant||libelle!==x.libelle||dateISO!==(x.dateISO||'');
   const fini=()=>{if(part&&(part<r||coches.has(x.id)))coches.set(x.id,Math.min(part,nouveau));else coches.delete(x.id);voirListe(true);};
   if(change)apresCommande({type:'coffre_ligne_modifier',ligneId:x.id,libelle,montant,dateISO},fini,m=>{w.q('.erreur').textContent=m;});else fini();
  };
 }
 function payer(valider:boolean,dire:(m:string)=>void){
  const l=props.current.emplacements,lignes=Array.from(coches.keys()),montants=Object.fromEntries(coches),somme=Array.from(coches.values()).reduce((n,m)=>n+m,0);
  const faire=(compteId:string,err:(m:string)=>void)=>{
   const avant=new Set((props.current.executions||[]).map(e=>e.id));
   apresCommande({type:'coffre_payer',compteId,lignes,montants,valider},()=>{coches.clear();if(somme)ctx.bruit(1200,.1,.12,'sine');const e=(props.current.executions||[]).find(e=>!avant.has(e.id));if(valider&&e)rapport(e.id);else voirListe(true);},err);
  };
  if(!somme){faire(l[0]?.compteId||'',dire);return;}
  if(!l.length){dire('Le coffre est vide.');return;}
  if(l.length===1){faire(l[0].compteId,dire);return;}
  const c=fenetre('Depuis quel mini coffre ?',`<p class="note">${F(somme)} réglés hors de F4 pour l’objectif. Les jours continuent.</p>`+l.map(x=>`<button class="ligne" data-c="${esc(x.compteId)}"><span>${esc(x.nom)}<small>${F(x.valeur)}</small></span><em>›</em></button>`).join('')+'<div class="erreur" role="alert"></div>');
  c.tous('[data-c]').forEach(b=>b.onclick=()=>faire(b.dataset.c!,m=>{c.q('.erreur').textContent=m;}));
 }
 function rapport(id:string){
  const e=(props.current.executions||[]).find(e=>e.id===id);if(!e)return;
  const reste=props.current.liste.reduce((n,x)=>n+resteDe(x),0);
  const w=fenetre('Rapport du '+jour(e.dateISO),e.lignes.map((l,k)=>`<div class="lg" style="--k:${k}"><div class="nomc"><span>${esc(l.libelle)}</span><small>${l.reste?'payé en partie le ':'payé en entier le '}${jour(l.dateISO)}${l.reste?' · reste '+F(l.reste):''}</small></div>${valeur(l.paye,'mt')}</div>`).join('')
   +`<div class="total"><span>Payé cette fois<small>reste sur la liste ${F(reste)} · au coffre ${F(props.current.montantBrut)}</small></span>${valeur(e.total,'','b')}</div><button class="plein" data-retour>Retour à la liste</button>`);
  w.q('[data-retour]').onclick=()=>voirListe();
 }
 function rapports(){
  const w=fenetre('Rapports',(props.current.executions||[]).map(e=>`<button class="ligne" data-e="${esc(e.id)}"><span>${jour(e.dateISO)}<small>${e.lignes.length} ligne${e.lignes.length>1?'s':''}</small></span><em>${F(e.total)} ›</em></button>`).join(''));
  w.tous('[data-e]').forEach(b=>b.onclick=()=>rapport(b.dataset.e!));
 }
 /* Mini coffres ouverts : le carnet ne montre que leurs comptes. « Tout voir » montre tout. */
 function voirCarnet(tout=false){
  const p=props.current,choisis=tout?[]:p.emplacements.filter(e=>ouverts.has(e.compteId)),seul=choisis.length===1?choisis[0]:undefined;
  const c=choisis.length?p.carnet.filter(x=>choisis.some(e=>e.compteId===x.compteId)).map(x=>seul?{...x,libelle:x.libelle.replace(' · '+seul.nom,'')}:x):p.carnet;
  const montant=(t:string)=>{const signe=t.match(/^[+−] /)?.[0]||'';return `<b data-v="${Number(t.replace(/\D/g,''))}" data-s="${signe}">${esc(t)}</b>`;};
  const w=fenetre(seul?seul.nom:'Carnet',(choisis.length?`<p class="note">Au coffre sur ${seul?'ce compte':'ces comptes'} : ${F(choisis.reduce((n,e)=>n+e.valeur,0))} FCFA</p>`:'')+(c.length?c.map((x,k)=>x.execution?`<button class="mvt" data-e="${esc(x.execution)}"><span>${esc(x.libelle)} ›</span>${montant(x.valeur)}</button>`:`<div class="mvt"><span>${esc(x.libelle)}</span>${montant(x.valeur)}</div>`).join(''):'<p class="note">Rien pour l’instant</p>')+(choisis.length?'<button class="plein" data-tout>Tout voir</button>':''));
  const t=w.q('[data-tout]');if(t)t.onclick=()=>{w.fermer();voirCarnet(true);};
  w.tous('[data-e]').forEach(b=>b.onclick=()=>rapport(b.dataset.e!));
 }
 /** Modifier ou partager : seulement par un appui long sur l'icône du coffre. */
 function menu(){
  const p=props.current;if(p.invite)return;
  const w=fenetre(p.nom,'<button class="plein" data-m="modifier">Modifier le coffre</button><p class="note">Nom, objectif, modèle, ouverture</p><button class="plein" data-m="partager">Partager le coffre</button><button class="plein" data-m="supprimer">Supprimer le coffre</button>');
  w.q('[data-m=supprimer]').onclick=()=>supprimer();
  w.q('[data-m=partager]').onclick=()=>{w.fermer();ctx.partager();};
  w.q('[data-m=modifier]').onclick=()=>modifier();
 }
 function modifier(){
  const p=props.current,o=p.objectif;let modele=p.modele,ouverture=p.ouverture;
  const tuiles=(attr:string,l:[string,string,string?][],actuel:string)=>'<div class="deux">'+l.map(([v,t,d])=>`<button class="ligne${v===actuel?' sel':''}" data-${attr}="${v}">${t}${d?`<small>${d}</small>`:''}</button>`).join('')+'</div>';
  const w=fenetre('Modifier le coffre',`<input class="champ" data-nom aria-label="Nom du coffre" maxlength="40" value="${esc(p.nom)}"><input class="champ" data-o aria-label="Objectif" placeholder="Objectif : 300000 pour mon projet" maxlength="80" value="${o?esc(o.montant+(o.libelle?' pour '+o.libelle:'')):''}"><p class="note">Modèle et couleur</p>${tuiles('mo',[['royal','Royal','Bleu et or'],['titan','Titan','Gris et argent']],modele)}<p class="note">Ouverture et code</p>${tuiles('ou',(Object.keys(OUVERTURES) as OuvertureCoffre[]).map(k=>[k,OUVERTURES[k][0],OUVERTURES[k][1]] as [string,string,string]),ouverture)}<div data-ancien></div><div class="erreur" role="alert"></div><button class="plein" data-ok>Garder</button>`);
  const dire=(m:string)=>{w.q('.erreur').textContent=m;};
  const un=(attr:string,f:(v:string)=>void)=>{const l=w.tous('[data-'+attr+']');l.forEach(b=>b.onclick=()=>{l.forEach(x=>x.classList.toggle('sel',x===b));f(b.getAttribute('data-'+attr)!);});};
  const changeCode=()=>ouverture!==p.ouverture||w.q('[data-refaire]')?.classList.contains('sel');
  // Changer un code demande d’abord l’ancien.
  const lieux=new Set<string>();
  const ancien=()=>{const z=w.q('[data-ancien]') as HTMLElement,code=p.ouverture==='combinaison'||p.ouverture==='secrets';lieux.clear();
   z.innerHTML=(code&&ouverture===p.ouverture?'<button class="ligne" data-refaire><span>Choisir un nouveau code</span></button>':'');
   const demander=()=>{if(z.querySelector('[data-code],[data-lieu]'))return;if(p.ouverture==='combinaison')z.insertAdjacentHTML('beforeend','<input class="champ" data-code inputmode="numeric" maxlength="3" placeholder="Ancien code à 3 chiffres" aria-label="Ancien code">');
    else{z.insertAdjacentHTML('beforeend','<p class="note">Vos 3 anciens endroits</p><div class="deux">'+Object.entries(LIEUX).map(([k,t])=>`<button class="ligne" data-lieu="${k}">${t}</button>`).join('')+'</div>');(Array.from(z.querySelectorAll('[data-lieu]')) as HTMLElement[]).forEach(b=>b.onclick=()=>{const k=b.dataset.lieu!;lieux.has(k)?lieux.delete(k):lieux.add(k);b.classList.toggle('sel',lieux.has(k));});}};
   const r=z.querySelector('[data-refaire]') as HTMLElement|null;if(r)r.onclick=()=>{r.classList.add('sel');demander();};else if(code&&ouverture!==p.ouverture)demander();};
  un('mo',v=>{modele=v as typeof modele;});un('ou',v=>{ouverture=v as OuvertureCoffre;ancien();});ancien();
  w.q('[data-ok]').onclick=()=>{
   const nom=String(w.q('[data-nom]').value),texte=String(w.q('[data-o]').value).trim(),objectif=texte?lireObjectif(texte):undefined,code=changeCode();
   if(texte&&!objectif){dire('Écrivez le montant, puis ce qu’il vise.');return;}
   if(code&&p.ouverture==='combinaison'&&String(w.q('[data-code]')?.value)!==(p.code||[]).join('')){dire('L’ancien code ne correspond pas.');return;}
   if(code&&p.ouverture==='secrets'&&!(lieux.size===3&&(p.lieux||[]).every(k=>lieux.has(k)))){dire('Ce ne sont pas vos anciens endroits.');return;}
   const nouvelle=ouverture,refaire=code;
   let e=props.current.onCommande({type:'coffre_renommer',nom});if(e){dire(e);return;}
   setTimeout(()=>{
    if(objectif)e=props.current.onCommande({type:'coffre_objectif',objectif});
    if(!e&&modele!==p.modele)setTimeout(()=>{props.current.onCommande({type:'coffre_modele',modele});setTimeout(ctx.maj,60);},60);
    if(e){dire(e);return;}
    w.fermer();setTimeout(()=>{ctx.maj();if(refaire)ctx.ouverture([nouvelle]);},200);
   },60);
  };
 }
 /** Supprimer : vide, une confirmation ; sinon on dit où verser le reliquat. */
 function supprimer(){
  const p=props.current,restent=p.liste.filter(x=>resteDe(x)>0).length,note=restent?`<p class="note">${restent} ligne${restent>1?'s':''} non payée${restent>1?'s':''} de la liste rester${restent>1?'ont':'a'} dans le plan.</p>`:'';
  const autres=p.autresCoffres||[],comptes=p.comptes||[];let vers='libre',cible='';
  const w=fenetre('Supprimer ?',(p.montantBrut?`<p class="note">Il reste ${F(p.montantBrut)} au coffre. Où le verser ?</p><button class="ligne sel" data-verser="libre"><span>Laisser sur ses comptes<small>Chaque somme redevient disponible où elle est</small></span></button>${comptes.length?'<button class="ligne" data-verser="compte"><span>Vers un compte<small>Faites le transfert hors de F4, puis confirmez</small></span></button>':''}${autres.length?'<button class="ligne" data-verser="coffre"><span>Vers un autre coffre</span></button>':''}<div data-cibles></div>`:'<p class="note">Ce coffre est vide. Son carnet reste dans votre historique.</p>')+note+'<div class="erreur" role="alert"></div><button class="plein" data-ok>Supprimer le coffre</button>');
  const choix=w.tous('[data-verser]');choix.forEach(b=>b.onclick=()=>{vers=b.dataset.verser!;cible='';choix.forEach(x=>x.classList.toggle('sel',x===b));
   const z=w.q('[data-cibles]') as HTMLElement,l=vers==='compte'?comptes:vers==='coffre'?autres:[];
   z.innerHTML=l.length?'<div class="deux">'+l.map(x=>`<button class="ligne" data-ci="${esc(x.id)}">${esc(x.nom)}</button>`).join('')+'</div>':'';
   (Array.from(z.querySelectorAll('[data-ci]')) as HTMLElement[]).forEach(b=>b.onclick=()=>{cible=b.dataset.ci!;z.querySelectorAll('[data-ci]').forEach(x=>x.classList.toggle('sel',x===b));});
   w.q('[data-ok]').textContent=vers==='compte'?'J’ai fait le transfert, supprimer':'Supprimer le coffre';});
  w.q('[data-ok]').onclick=()=>{
   if(vers!=='libre'&&!cible){w.q('.erreur').textContent=vers==='compte'?'Choisissez le compte.':'Choisissez le coffre.';return;}
   const e=props.current.onSupprimer?.(vers==='compte'?{compte:cible}:vers==='coffre'?{coffre:cible}:{});
   if(e){w.q('.erreur').textContent=e;return;}props.current.onQuitter();
  };
 }
 return{rendre,menu,oublier:()=>{nettoyer();coches.clear();ouverts.clear();vus.clear();defile=0;neuf=true;avant={total:0,jours:0,jauge:0};}};
}
