/** Tournures, raccourcis « / » et « @ » et repères : ce que la phrase ajoute au lecteur habituel.
 *  Rien de tout cela n'est affiché dans l'application : ce sont des raccourcis discrets. */
import type {Repere} from './reperes';

const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const J='(?:dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi|dim|lun|mar|mer|jeu|ven|sam)';
const M='(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre)';
const FIN='(?![\\p{L}\\d])',DEBUT='(?<![\\p{L}\\d])';
const re=(s:string,f='iu')=>new RegExp(DEBUT+'(?:'+s+')'+FIN,f);
const noJour=(s:string)=>['dim','lun','mar','mer','jeu','ven','sam'].indexOf(s.toLowerCase().slice(0,3));
const noMois=(s:string)=>MOIS.findIndex(m=>m.normalize('NFD').replace(/[\u0300-\u036f]/g,'')===s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
const nombre=(s:string)=>({un:1,deux:2,trois:3,quatre:4,six:6} as Record<string,number>)[s.toLowerCase()]??Number(s);
const valeur=(n:string,u?:string)=>Number(n.replace(/\s/g,'').replace(',','.'))*(u?.toLowerCase()==='k'?1e3:u?.toLowerCase()==='m'?1e6:1);

/** Les raccourcis deviennent des mots ; une date « 15/01 » ou un calcul « 5000/2 » restent tels quels. */
export function deplier(texte:string){
 const a='@\\s*';
 return texte
  .replace(new RegExp(a+'salaire\\s+(?:du\\s+|de\\s+)?('+J+')'+FIN,'giu'),(_,j)=>' au salaire de '+JOURS[noJour(j)]+' ')
  .replace(/@\s*salaire(?![\p{L}])/giu,' au prochain salaire ').replace(/@\s*cotisation(?![\p{L}])/giu,' à la cotisation ').replace(/@\s*possible(?![\p{L}])/giu,' quand possible ')
  .replace(/\/\s*salaire(?![\p{L}])/giu,' à chaque salaire ')
  .replace(new RegExp('\\/\\s*('+J+')\\s*-\\s*('+J+')'+FIN,'giu'),(_,x,y)=>' du '+JOURS[noJour(x)]+' au '+JOURS[noJour(y)]+' ')
  .replace(new RegExp('\\/\\s*('+J+'(?:\\s*,\\s*'+J+')*)'+FIN,'giu'),(_,l:string)=>' chaque '+l.split(',').map(x=>JOURS[noJour(x.trim())]).join(' et ')+' ')
  .replace(/\/\s*(\d+)\s*sem(?:aines?)?(?![\p{L}])/giu,' toutes les $1 semaines ').replace(/\/\s*(\d+)\s*j(?:ours?|rs?)?(?![\p{L}])/giu,' tous les $1 jours ')
  .replace(/\/\s*(\d+)\s*mois(?![\p{L}])/giu,' tous les $1 mois ').replace(/\/\s*trim(?:estre)?(?![\p{L}])/giu,' chaque trimestre ').replace(/\/\s*semestre(?![\p{L}])/giu,' chaque semestre ')
  .replace(/\/\s*sem(?:aine)?(?![\p{L}])/giu,' chaque semaine ').replace(/\/\s*mois(?![\p{L}])/giu,' chaque mois ').replace(/\/\s*an(?:n[ée]e)?(?:\s+en)?(?![\p{L}])/giu,' chaque année ')
  .replace(/\/\s*j(?:our|r)?(?![\p{L}])/giu,' chaque jour ')
  .replace(/(?<=\s)x\s*(\d{1,3})(?![\p{L}\d])/giu,'$1 fois')
  // « le vendredi », « les vendredi » : la même chose que « chaque vendredi ».
  .replace(new RegExp(DEBUT+'(?:les|le)\\s+(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)s?(?!\\s+(?:prochain|\\d|sur))'+FIN,'giu'),(m,j,i,t)=>/(salaire\s+(de|du)|sauf|hors|de|à)\s*$/i.test(t.slice(0,i))?m:'chaque '+j)
  .replace(/\s+/g,' ').trim();
}

export interface Tournure{
 texte:string;erreur?:string;
 cadence?:{semaines?:number;mois?:number;jours?:number};
 regle?:{type:'fin_mois'}|{type:'jour_classe';rang:1|2|3|'dernier';jour:0|1|2|3|4|5|6};
 joursMois?:number[];moisExclus:number[];
 /** « le 15 à 8000 » : ce jour du mois vaut un autre montant. */autres:{jour:number;montant:number}[];
 fois?:number;
 reperes:Repere[];
}

export function lireTournure(saisie:string,aujourdhui:string):Tournure{
 const t:Tournure={texte:deplier(saisie),moisExclus:[],autres:[],reperes:[]};
 const prendre=(s:string,par='')=>{const m=t.texte.match(re(s));if(m)t.texte=(t.texte.slice(0,m.index)+' '+par+' '+t.texte.slice(m.index!+m[0].length)).replace(/\s+/g,' ').trim();return m;};
 const an=Number(aujourdhui.slice(0,4)),moisAuj=Number(aujourdhui.slice(5,7))-1;
 const premier=(m:number)=>(m<=moisAuj?an+1:an)+'-'+String(m+1).padStart(2,'0')+'-01';
 let m:RegExpMatchArray|null;
 // ——— repères ———
 let limite:string|undefined;
 if(/(salaire|cotisation|possible|permet)/i.test(t.texte)&&(m=prendre('avant\\s+(?:le mois de\\s+)?('+M+')'))){const d=new Date(premier(noMois(m[1]))+'T12:00:00Z');d.setUTCDate(0);limite=d.toISOString().slice(0,10);}
 const trouves:{i:number;r:Repere}[]=[];
 const chercher=(s:string,creer:(x:RegExpMatchArray)=>Repere)=>{const x=t.texte.match(re(s));if(!x)return;trouves.push({i:x.index!,r:creer(x)});t.texte=t.texte.slice(0,x.index)+' '.repeat(x[0].length)+t.texte.slice(x.index!+x[0].length);};
 chercher('(?:à\\s+)?chaque salaire',()=>({type:'chaque_salaire'}));
 chercher('(?:au|le)\\s+salaire\\s+(?:de|du)\\s+('+J+')',x=>({type:'salaire',jour:noJour(x[1])}));
 chercher('(?:au|à mon|le)\\s+(?:prochain\\s+)?salaire(?:\\s+prochain)?',()=>({type:'salaire'}));
 chercher('(?:à|a)\\s+(?:la|ma)\\s+(?:cotisation|tontine)',()=>({type:'cotisation'}));
 chercher('(?:quand|lorsque|d[èe]s que)\\s+(?:la situation\\s+(?:le\\s+)?permet(?:tra)?|c[\'’]est possible|possible|je peux|je pourrai)',()=>({type:'possible',...(limite?{limite}:{})}));
 t.reperes=trouves.sort((a,b)=>a.i-b.i).map(x=>x.r);
 if(t.reperes.length){
  if(t.reperes.length>1&&prendre('moiti[ée]')){prendre('(?:le\\s+)?reste');t.reperes=t.reperes.map(r=>({...r,part:50}));}
  if((m=t.texte.match(/(?<![\d])(\d{1,2})\s*%/))){t.texte=t.texte.replace(m[0],' ');t.reperes=t.reperes.map(r=>({...r,pourcent:Number(m![1])}));}
  t.texte=t.texte.replace(/\s+/g,' ').replace(/(?:^|\s)(?:mais|et)(?=\s|$)/gi,' ').replace(/[,;](\s*[,;])+/g,',').replace(/[\s,;]+$/,'').trim();
  return t;
 }
 // ——— durée et exceptions ———
 if((m=prendre('(\\d{1,3})\\s+fois')))t.fois=Number(m[1]);
 while((m=prendre('sauf\\s+(?:en|au mois de)\\s+('+M+')')))t.moisExclus.push(noMois(m[1]));
 while((m=t.texte.match(/(?:^|[\s,;])(?:mais\s+)?le\s+(\d{1,2})\s+à\s+(\d+(?:[ .,]\d+)*)\s*([km])?(?![\p{L}\d])/iu))){t.autres.push({jour:Number(m[1]),montant:valeur(m[2],m[3])});t.texte=t.texte.replace(m[0],' ').trim();}
 if((m=prendre('(?:à partir de|dès|depuis)\\s+('+M+')')))t.texte+=' à partir du 1 '+MOIS[noMois(m[1])];
 // ——— rythmes ———
 if((m=prendre('chaque année\\s+(?:en\\s+|au mois de\\s+)?('+M+')')))t.texte+=' chaque année le 1 '+MOIS[noMois(m[1])];
 const jourDuMois=()=>{const x=prendre('(?:le|chaque)\\s+(\\d{1,2})(?:er)?(?!\\s*'+M+')');return x?Number(x[1]):undefined;};
 const auQ=(q?:number)=>q?'le '+q+' de chaque mois':'chaque mois';
 if((m=prendre('(?:un|chaque)\\s+('+J+')\\s+sur\\s+(?:deux|2)'))){t.cadence={semaines:2};t.texte+=' chaque '+JOURS[noJour(m[1])];}
 else if(prendre('tous les (?:15|quinze) jours|(?:toutes les|chaque) (?:2|deux) semaines|chaque quinzaine|par quinzaine')){const x=prendre('(?:chaque |le )?('+J+')');t.cadence={semaines:2};t.texte+=x?' chaque '+JOURS[noJour(x[1])]:' chaque semaine';}
 else if((m=prendre('(?:toutes les|chaque)\\s+(\\d{1,2}|trois|quatre)\\s+semaines'))){const x=prendre('(?:chaque |le )?('+J+')');t.cadence={semaines:nombre(m[1])};t.texte+=x?' chaque '+JOURS[noJour(x[1])]:' chaque semaine';}
 else if((m=prendre('tous les\\s+(\\d{1,3})\\s+jours'))){const n=Number(m[1]);if(n>1&&n%7===0)t.cadence={semaines:n/7};else if(n>1)t.cadence={jours:n};t.texte+=t.cadence?.semaines?' chaque semaine':' tous les jours';}
 else if((m=prendre('(?:le\\s+|chaque\\s+)?(premier|1er|deuxi[èe]me|2e|troisi[èe]me|3e|dernier)\\s+('+J+')(?:\\s+(?:du|de chaque)\\s+mois)?'))){const r=/^(premier|1er)/i.test(m[1])?1:/^(deux|2)/i.test(m[1])?2:/^(trois|3)/i.test(m[1])?3:'dernier' as const;t.regle={type:'jour_classe',rang:r,jour:noJour(m[2]) as 0};t.texte+=' chaque mois';}
 else if(prendre('(?:à la |chaque |en )?fin\\s+(?:du|de chaque)\\s+mois')){t.regle={type:'fin_mois'};t.texte+=' chaque mois';}
 else if(prendre('(?:au |chaque |en )?d[ée]but\\s+(?:du|de chaque|de)\\s+mois'))t.texte+=' le 1 de chaque mois';
 else if((m=prendre('tous les\\s+(\\d{1,2}|deux|trois|quatre|six)\\s+mois'))){const n=nombre(m[1]);if(n>1)t.cadence={mois:n};t.texte+=' '+auQ(jourDuMois());}
 else if((m=prendre('(?:chaque|par|tous les)\\s+(trimestre|semestre)s?'))){t.cadence={mois:m[1].toLowerCase()==='trimestre'?3:6};t.texte+=' '+auQ(jourDuMois());}
 else if((m=prendre('(?:chaque|les|tous les)\\s+(\\d{1,2})(?:er)?(?:\\s*(?:et|,)\\s*(?:le\\s+)?(\\d{1,2})(?:er)?)?(?:\\s+(?:du|de chaque)\\s+mois)?(?!\\s*(?:jours|semaines|mois(?!\\p{L})|fois|'+M+'))'))||(m=prendre('le\\s+(\\d{1,2})(?:er)?\\s*(?:et|,)\\s*le\\s+(\\d{1,2})(?:er)?(?:\\s+(?:du|de chaque)\\s+mois)?'))){
  const q=[Number(m[1]),...(m[2]?[Number(m[2])]:[])];
  if(q.some(x=>x<1||x>31))t.erreur='Ce jour du mois n’existe pas.';else if(q.length>1){t.joursMois=[...new Set(q)].sort((a,b)=>a-b);t.texte+=' chaque mois';}else t.texte+=' '+auQ(q[0]);}
 t.texte=t.texte.replace(/\s+/g,' ').trim();
 return t;
}
