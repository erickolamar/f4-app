// Lecture d'une phrase de dépense habituelle (portée depuis la maquette validée).
import {montantNaturel} from './langageSaisie';
import {analyserSaisie} from './saisieAvancee';
import {deplier} from './tournures';
let AUJ='2000-01-01';
const D=s=>new Date(s+'T12:00:00Z'), iso=d=>d.toISOString().slice(0,10), plus=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const JN=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MN=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const sansAccent=s=>Array.from(s.normalize('NFC'),c=>(c.normalize('NFD')[0]||c).toLowerCase()[0]).join('').replace(/’/g,"'");
const MS=MN.map(sansAccent);
const court=(s,m)=>JN[D(s).getUTCDay()]+' '+D(s).getUTCDate()+(m||s.slice(5,7)!=='12'?' '+MN[D(s).getUTCMonth()]:'')+(s.slice(0,4)!==AUJ.slice(0,4)?' '+s.slice(0,4):'');
const ecart=(a,b)=>{const t=[...Array(a.length+1)].map((_,i)=>[i,...Array(b.length).fill(0)]);for(let j=0;j<=b.length;j++)t[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){t[i][j]=Math.min(t[i-1][j]+1,t[i][j-1]+1,t[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])t[i][j]=Math.min(t[i][j],t[i-2][j-2]+1)}return t[a.length][b.length]};
// Mois : nom exact, abréviation, ou une faute de frappe sur un mot assez long.
function moisDe(w){if(!w)return -1;let i=MS.indexOf(w);if(i>=0)return i;
 const ab={janv:0,jan:0,fev:1,fevr:1,avr:3,juil:6,sept:8,sep:8,oct:9,nov:10,dec:11};if(w in ab)return ab[w];
 if(w.length<5||['moins','mixte','matin','maison'].includes(w))return -1;return MS.findIndex(m=>m.length>=5&&ecart(w,m)<=1)}
const idx=w=>['dim','lun','mar','mer','jeu','ven','sam'].indexOf(w.slice(0,3));
const R='(?:lundis?|mardis?|mercredis?|jeudis?|vendredis?|samedis?|dimanches?|lun|mar|mer|jeu|ven|sam|dim)';
const plage=(a,b)=>{const r=[];for(let i=a;;i=(i+1)%7){r.push(i);if(i===b)break}return r};
const prochain=(j,passe)=>{for(let n=0;n<7;n++){const s=plus(AUJ,passe?-n:n);if(D(s).getUTCDay()===j)return s}};
const mk=(y,m,j)=>{const d=new Date(Date.UTC(y,m,j,12));return d.getUTCMonth()===((m%12)+12)%12&&d.getUTCDate()===j?iso(d):null};
function dateDe(j,m,an,passe){const y=+AUJ.slice(0,4);if(an)return mk(an,m,j);
 const c=[y-1,y,y+1].map(a=>mk(a,m,j)).filter(Boolean);
 return passe?c.sort((a,b)=>Math.abs(D(a)-D(AUJ))-Math.abs(D(b)-D(AUJ)))[0]||null:c.find(s=>s>=AUJ)||null}
const finMois=s=>iso(new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7),0,12)));
// Dernier jour du prochain mois « k » (le mois en cours compte tant qu'il n'est pas fini).
const finDuMois=k=>{const y=+AUJ.slice(0,4),f=finMois(mk(y,k,1));return f<AUJ?finMois(mk(y+1,k,1)):f};

export function lirePhrase(texte,reference){
 AUJ=reference;const zone='habitude';
 const orig=deplier(texte.normalize('NFC').replace(/\s+/g,' ').trim()), t=sansAccent(orig);
 const masque=Array(t.length).fill(false), passe=zone==='saisir';
 const r={excl:[],lignes:[],freq:null,jours:null,date:null,dates:null,periode:null,hors:null,fin:null,fois:null,budget:null,corrige:[],q:null,pas:1,we:null,erreur:null};
 const vue=()=>Array.from(t,(c,i)=>masque[i]?'·':c).join('');
 const cacher=(a,n)=>{for(let i=a;i<a+n;i++)masque[i]=true};
 // applique fn à chaque occurrence ; fn renvoie le nombre de caractères compris (false = rien)
 const prendre=(re,fn)=>{const v=vue(),g=new RegExp(re.source,'g');let m;while((m=g.exec(v))){const n=fn(m);if(n!==false)cacher(m.index,n===undefined?m[0].length:n);if(!m[0].length)g.lastIndex++}};
 const mois=w=>{const i=moisDe(w);if(i>=0&&MS[i]!==w&&!MS[i].startsWith(w))r.corrige.push([orig.substr(t.indexOf(w),w.length),MN[i]]);return i};
 const annee='(?: (20\\d\\d))?';
 // 1. périodes « du 15 au 27 janvier »
 prendre(new RegExp("(?<![\\d\\w])(sauf |hors )?(a partir du |du |entre le |entre |de )?(\\d{1,2})(?:er)?(?:\\/(\\d{1,2})| ([a-z]+))?( au | a | et le | ?- ?| jusqu'au )(\\d{1,2})(?:er)?(?:\\/(\\d{1,2})| ([a-z]+))?"+annee+"(?![\\d\\w])"),m=>{
  const [tout,sauf,pre,j1,n1,w1,,j2,n2,w2,an]=m;
  let m2=n2?n2-1:moisDe(w2||''), longueur=tout.length;
  if(w2&&m2<0)longueur=tout.lastIndexOf(' '+w2);           // « au 27 budget » : le mot suivant n'est pas un mois
  let m1=n1?n1-1:moisDe(w1||'');if(w1&&m1<0)return false;
  if(!pre&&m1<0&&m2<0)return false;
  if(w2&&m2>=0)mois(w2);if(w1&&m1>=0)mois(w1);
  const sansMois=m1<0&&m2<0;
  if(m2<0)m2=m1>=0?m1:+AUJ.slice(5,7)-1;
  if(m1<0)m1=+j1<=+j2?m2:(m2+11)%12;
  let fin=dateDe(+j2,m2,an&&+an,passe), y=fin&&+fin.slice(0,4), debut=fin&&mk(m1>m2?y-1:y,m1,+j1);
  if(sansMois&&!passe&&debut&&debut<AUJ){const s=(x)=>iso(new Date(Date.UTC(+x.slice(0,4),+x.slice(5,7),+x.slice(8),12)));debut=s(debut);fin=s(fin)}
  if(!debut||!fin||debut>fin){r.erreur='Cette période n\u2019existe pas. Vérifiez les dates.';return longueur}
  r[sauf?'hors':'periode']={debut,fin};return longueur});
 // 2. « à partir du », « jusqu'au », « en janvier », « la semaine prochaine »…
 prendre(/(?:chaque annee|tous les ans|par an|annuel(?:lement)?)(?![a-z])/,()=>{r.annuel=true});
 prendre(/(?:a partir d(?:e |')|des |depuis )(apres[- ]demain|demain|aujourd'hui|(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?: prochain)?)(?![a-z])/,m=>{const w=m[1];r.debut=w==='demain'?plus(AUJ,1):w==="aujourd'hui"?AUJ:w.startsWith('apres')?plus(AUJ,2):prochain(JN.indexOf(w.split(' ')[0]),false)});
 // « fin janvier » : une fin si la phrase a un début, un rythme ou « jusqu'à » ; sinon une date.
 prendre(/(jusqu'?(?:au| ?en| ?a)? ?(?:la )?|(?<![a-z])(?:en|a|au) )?(?<![a-z])(?:la )?fin (?:du |de |d')?(?:mois de |mois d')?([a-z]+)/,m=>{const k=moisDe(m[2]);if(k<0)return false;mois(m[2]);r.finLue={date:finDuMois(k),jusque:!!m[1]&&m[1].startsWith('jusqu')}});
 prendre(/(jusqu'?(?:au| ?en| ?a)? ?(?:la )?)?(?<![a-z])(?:la )?fin (?:du |de ce |de )?mois(?![a-z])/,m=>{r.finLue={date:finMois(AUJ),jusque:!!m[1]}});
 prendre(/(?:a partir du |des le |depuis le )(\d{1,2})(?:er)?(?: ([a-z]+))?/,m=>{const k=m[2]?moisDe(m[2]):-1;r.debut=k>=0?dateDe(+m[1],mois(m[2]),0,passe):dateDe(+m[1],+AUJ.slice(5,7)-1,0,passe)||plus(AUJ,0);return k>=0||!m[2]?undefined:m[0].lastIndexOf(' ')});
 prendre(/jusqu'?(?:au| ?en| ?a)? ?(?:(\d{1,2})(?:er)? )?([a-z]+)/,m=>{const k=moisDe(m[2]);if(k<0)return false;mois(m[2]);const d=m[1]?dateDe(+m[1],k,0,false):finDuMois(k);r.fin=d});
 prendre(/(?:tout le mois de |le mois de |tout le mois d'|en |tout )([a-z]+)/,m=>{const k=moisDe(m[1]);if(k<0)return false;mois(m[1]);const y=k<+AUJ.slice(5,7)-1&&!passe?+AUJ.slice(0,4)+1:+AUJ.slice(0,4),d=mk(y,k,1);r.periode={debut:!passe&&d<AUJ?AUJ:d,fin:finMois(d)}});
 prendre(/(?:le |tout le )?mois prochain/,()=>{const d=D(AUJ),a=iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1,12)));r.periode={debut:a,fin:finMois(a)}});
 prendre(/(?:la |toute la )?semaine prochaine/,()=>{const l=plus(AUJ,((8-D(AUJ).getUTCDay())%7)||7);r.periode={debut:l,fin:plus(l,6)}});
 prendre(/toute (?:la |cette )?(?:semaine|sem)(?![a-z])/,()=>{r.periode={debut:AUJ,fin:plus(AUJ,(7-D(AUJ).getUTCDay())%7)}});
 prendre(/pendant (\d+) (mois|semaines?|jours?)/,m=>{const n=+m[1];if(m[2].startsWith('j'))r.periode={debut:AUJ,fin:plus(AUJ,n-1)};else{r.fois=n;r.freq=m[2]==='mois'?'mois':'semaine'}});
 // 3. exclusions, budget, deux montants
 prendre(new RegExp('(?:sauf|hors) (?:le |les )?(weekends?|'+R+'(?:(?:,| et| ) ?'+R+')*)(?![a-z])'),m=>{r.excl=m[1].startsWith('weekend')?[6,0]:m[1].split(/[ ,]+/).filter(w=>w!=='et').map(idx)});
 prendre(/budget (?:de )?(\d[\d ]*?)(?![\d k])(k(?![a-z]))?/,m=>{r.budget=+m[1].replace(/ /g,'')*(m[2]?1000:1)});
 prendre(/(\d[\d ]*?) (?:en )?semaine et (\d[\d ]*?) (?:le |les )?week-?ends?/,m=>{r.lignes=[{j:[1,2,3,4,5],m:+m[1].replace(/ /g,'')},{j:[6,0],m:+m[2].replace(/ /g,'')}];r.freq='jours'});
 // 4. fréquences
 prendre(/le (\d{1,2})(?:er)? (?:de )?(?:chaque |tous les |par )?mois(?![a-z])/,m=>{r.freq='mois';r.q=+m[1]});
 prendre(/(?:tous les |toutes les |chaque )?(?<!\d)(\d{1,2}) (mois|semaines|jours)(?![a-z])/,m=>{r.freq=m[2]==='mois'?'mois':m[2][0]==='s'?'semaine':'jour';r.pas=+m[1]});
 prendre(new RegExp('(?:du |de )?(?<![a-z])('+R+')(?: ?- ?| au | a )('+R+')(?![a-z])'),m=>{r.jours=plage(idx(m[1]),idx(m[2]));r.freq='jours'});
 prendre(/(?<![a-z])(?:tous les jours|chaque jour|par jour|quotidien(?:nement)?|\/j(?:our)?|jours?)(?![a-z])/,()=>{r.freq='jour'});
 prendre(/(?<![a-z])(?:chaque semaine|toutes les semaines|par semaine|hebdo(?:madaire)?|semaine|sem)(?![a-z])/,()=>{r.freq='semaine'});
 prendre(/(?<![a-z])(?:chaque mois|tous les mois|par mois|mensuel(?:lement)?|mois)(?![a-z])/,()=>{r.freq='mois'});
 prendre(/(?:tous les |chaque |les |ce |le )?week-?ends?/,m=>{r.we=/ends|chaque|tous/.test(m[0])?'pluriel':'un'});
 // 5. dates simples
 prendre(/apres[- ]demain/,()=>{r.date=plus(AUJ,2)});
 prendre(/(?<![a-z])(hier|demain|aujourd'hui|ce soir|ce matin)(?![a-z])/,m=>{r.date=plus(AUJ,m[1]==='hier'?-1:m[1]==='demain'?1:0)});
 prendre(/avant[- ]·+/,m=>{r.date=plus(AUJ,-2)});
 prendre(/dans (\d+) (jours?|semaines?)/,m=>{r.date=plus(AUJ,+m[1]*(m[2][0]==='s'?7:1))});
 prendre(new RegExp("(?:le )?(?<!\\d)(\\d{1,2})(?:er)?(?:\\/(\\d{1,2})| ([a-z]+))"+annee+"(?![\\d\\w])"),m=>{const k=m[2]?m[2]-1:moisDe(m[3]);if(k<0||k>11)return false;if(m[3])mois(m[3]);r.date=dateDe(+m[1],k,m[4]&&+m[4],passe);if(!r.date)r.erreur='Cette date n\u2019existe pas.'});
 const js=[];let plur=false;
 prendre(new RegExp('(?:chaque |tous les )?(?<![a-z])('+R+')(?![a-z])'),m=>{js.push(idx(m[1]));if(/chaque|tous/.test(m[0])||/(dis|ches)$/.test(m[1]))plur=true});
 prendre(/le (\d{1,2})(?:er)?(?![\d\w ]?\d)/,m=>{if(+m[1]>31||!+m[1])return false;r.q=+m[1]});
 // 6. montant : règles de F4 (calculs, k, milliers)
 if(!r.lignes.length){const reste=vue().replace(/·/g,' ').replace(/\s+/g,' ').trim(),a=montantNaturel(reste);
  if(a.erreur)r.erreur=a.erreur;r.montant=a.montant;r.calcul=a.calcul;
  if(a.montant!==undefined)prendre(/\d+(?:[ .,]\d+)*(?:[km](?![a-z]))?(?:\s*[+*x×÷\/-]\s*\d+(?:[ .,]\d+)*(?:[km](?![a-z]))?)*/,()=>undefined);
  if(r.montant===undefined&&r.budget)r.montant=r.budget}
 // 7. nom et catégorie
 const reste=Array.from(orig,(c,i)=>masque[i]?' ':c).join('');
 const vides=/^(de|d'|chaque|tous|toutes|les|le|la|l'|et|en|par|pendant|du|au|des|a|à|pour|entre|f|fcfa|frs|francs?|·)$/i;
 const nom=reste.split(/[\s,;.]+/).filter(w=>w&&!vides.test(w)&&!/^[-+/×]$/.test(w)).join(' ');
 r.nom=nom?nom[0].toUpperCase()+nom.slice(1):'';
 r.categorie=r.nom?analyserSaisie(r.nom,AUJ).categorie:undefined;
 // 8. lecture selon l'endroit
 const hab=zone==='habitude';
 if(r.we){if(r.we==='pluriel'||hab&&!/ce week/.test(t))r.freq='weekend';else{const s=plus(AUJ,(6-D(AUJ).getUTCDay()+7)%7);r.dates=[s,plus(s,1)]}}
 if(js.length){if(plur||js.length>1||r.periode){r.freq='jours';r.jours=js}else r.dates=js.map(j=>prochain(j,passe)).sort()}
 if(r.q&&!r.freq&&!r.periode){r.date=dateDe(r.q,+AUJ.slice(5,7)-1,0,false)&&(()=>{let y=+AUJ.slice(0,4),m=+AUJ.slice(5,7)-1,s=mk(y,m,r.q);if(passe&&s>AUJ)s=mk(y,m-1,r.q);if(!passe&&s<AUJ)s=mk(y,m+1,r.q);return s})()}
 if(r.finLue){if(r.finLue.jusque||r.debut||r.freq)r.fin=r.finLue.date;else r.date=r.finLue.date}
 if(r.debut&&r.fin){r.periode={debut:r.debut,fin:r.fin};r.fin=null}
 if(r.periode){ // une période : montant par jour, sauf autre rythme
  if(r.freq==='jour')r.freq=null;
  r.occurrences=[];for(let s=r.periode.debut,n=0;s<=r.periode.fin&&n<800;s=plus(s,1),n++){const j=D(s).getUTCDay();if(r.excl.includes(j))continue;if(r.jours&&!r.jours.includes(j))continue;if(r.freq==='weekend'&&j!==6&&j!==0)continue;if(r.freq==='semaine'&&n%(7*r.pas))continue;if(r.freq==='mois'&&+s.slice(8)!==(r.q||+r.periode.debut.slice(8)))continue;r.occurrences.push(s)}
  r.total=r.lignes.length?r.occurrences.reduce((a,s)=>a+r.lignes[[6,0].includes(D(s).getUTCDay())?1:0].m,0):(r.montant||0)*r.occurrences.length}
 r.repete=!!r.freq&&!r.periode;
 return r;
}
