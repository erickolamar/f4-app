import {dateLocale,dateValide,jourISO,arrondi} from '../programmes/finance';
const mois=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function dateNaturelle(texte:string,reference:string){
 const fin=norm(texte).match(/\bfin du mois\b/);if(fin){const date=jourISO(new Date(Number(reference.slice(0,4)),Number(reference.slice(5,7)),0));return{texte:texte.slice(0,fin.index)+texte.slice(fin.index!+fin[0].length),dateISO:date};}
 const m=norm(texte).match(/\b(\d{1,2})\s*(janv?(?:ier)?|fevr?(?:ier)?|mars|avr(?:il)?|mai|juin|juil(?:let)?|aout|sept?(?:embre)?|oct(?:obre)?|nov(?:embre)?|dec(?:embre)?)\.?(?:\s+(\d{4}))?\b/);
 if(m){const index=mois.findIndex(v=>v.startsWith(m[2])),an=Number(reference.slice(0,4)),candidats=(m[3]?[Number(m[3])]:Array.from({length:9},(_,i)=>an+i-4)).map(y=>y+'-'+String(index+1).padStart(2,'0')+'-'+m[1].padStart(2,'0')).filter(dateValide);
  const distance=(d:string)=>Math.abs(Date.parse(d)-Date.parse(reference));candidats.sort((a,b)=>distance(a)-distance(b)||(a>=reference?-1:1));
  return{texte:texte.slice(0,m.index)+texte.slice(m.index!+m[0].length),dateISO:candidats[0],erreur:candidats.length?undefined:'Cette date n’existe pas. Choisissez une date valide.'};
 }
 const j=norm(texte).match(/\b(?:prochain\s+)?(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?:\s+prochain)?\b/);
 if(j){const n=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'].indexOf(j[1]),d=dateLocale(reference),delta=(n-d.getDay()+7)%7;d.setDate(d.getDate()+(delta||7));return{texte:texte.slice(0,j.index)+texte.slice(j.index!+j[0].length),dateISO:jourISO(d)};}
 return{texte};
}
/** Petit interpréteur arithmétique : aucune exécution de code ni montant deviné. */
export function lireCalcul(expression:string){
 const source=expression.replace(/[×x]/gi,'*').replace(/÷/g,'/'),tokens=source.match(/\d+(?:[,.]\d{1,2})?[kKmM]?|[()+*/%−-]/g)||[];let i=0;
 if(tokens.join('')!==source.replace(/\s/g,''))throw Error('Vérifiez le montant et les signes du calcul.');
 const facteur=():number=>{const t=tokens[i++];if(t==='('){const n=somme();if(tokens[i++]!==')')throw Error('Fermez la parenthèse du calcul.');return n;}if(!t||!/^\d/.test(t))throw Error('Complétez le calcul.');const suffixe=t.slice(-1).toLowerCase(),multiplicateur=suffixe==='k'?1000:suffixe==='m'?1000000:1;return Number((multiplicateur===1?t:t.slice(0,-1)).replace(',','.'))*multiplicateur;};
 const produit=():number=>{let n=facteur();while(tokens[i]==='*'||tokens[i]==='/'){const op=tokens[i++],v=facteur();if(op==='/'&&v===0)throw Error('La division par zéro est impossible.');n=op==='*'?n*v:n/v;}return n;};
 const somme=():number=>{let n=produit();while(['+','-','−'].includes(tokens[i])){const op=tokens[i++];let v=produit();if(tokens[i]==='%'){i++;v=n*v/100;}n=op==='+'?n+v:n-v;}return n;};
 const montant=somme();if(i!==tokens.length)throw Error('Vérifiez les signes et les nombres du calcul.');if(!Number.isFinite(montant)||montant<=0||montant>1e12)throw Error('Le total doit être positif et rester dans la limite autorisée.');return arrondi(montant);
}
export function montantNaturel(texte:string){
 const normal=texte.replace(/(\d[kKmM]?)\s+[àa]\s+(?=\d)/gi,'$1 × '),n=normal.match(/\d+(?:[ \u00a0\u202f.]\d{3})*(?:[,.]\d{1,2})?(?:[kKmM](?![a-zà-ÿ]))?/);
 if(!n)return{texte};let debut=n.index!,fin=debut+n[0].length;
 if(/[−-]\s*$/.test(normal.slice(0,debut)))return{texte:normal,erreur:'Un montant négatif ne devient pas une dépense positive. Choisissez une entrée ou corrigez le calcul.'};
 if(debut>0&&normal[debut-1]==='(')debut--;
 const suite=normal.slice(fin).match(/^(?:\s*[+*×x÷/−-]\s*\(*\s*\d+(?:[ \u00a0\u202f.]\d{3})*(?:[,.]\d{1,2})?(?:[kKmM](?![a-zà-ÿ]))?\s*\)*%?)+/i);if(suite)fin+=suite[0].length;
 let expression=normal.slice(debut,fin).replace(/(\d)[ \u00a0\u202f.](?=\d{3}(?:\D|$))/g,'$1');
 const operateurs=/[+*×x÷/−-]/i.test(expression),reste=normal.slice(fin);
 if(/^(?:[,.]\d|\d|[kKmM]\b)/.test(reste))return{texte:normal,erreur:'Vérifiez le montant : utilisez au plus deux décimales avant k ou M.'};
 if(/^\s*[%^=]/.test(reste))return{texte:normal,erreur:'Précisez la base du pourcentage ou utilisez les opérations +, −, × et ÷.'};
 if(/^\s*[+*×x÷/−-]/i.test(reste))return{texte:normal,montant:undefined,erreur:'Complétez le calcul avant de valider.'};
 if(/^\s+\d/.test(reste))return{texte:normal,erreur:'Précisez le calcul entre ces montants, par exemple 3 × 400.'};
 try{return{texte:(normal.slice(0,debut)+reste).replace(/\s+/g,' ').trim(),montant:lireCalcul(expression),calcul:operateurs?expression.replace(/[x*]/gi,'×').replace(/\//g,'÷'):undefined};}catch(e){return{texte:normal,erreur:(e as Error).message};}
}
