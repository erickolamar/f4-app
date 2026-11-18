import {Platform,Share} from 'react-native';
const ech=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export async function exporterDonnees(value:unknown,nom:string){
 const text=JSON.stringify(value,null,2);
 if(Platform.OS==='web'){const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=nom+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 else await Share.share({title:nom,message:text});
}
export async function imprimerRapport(r:Record<string,any>){
 const mont=(n:number)=>Number(n||0).toLocaleString('fr-FR')+' FCFA';
 const lignes=[['Prévu',mont(r.prevu)],['Réalisé',mont(r.reel)],['Écart réel − prévu',mont(r.ecart)],['Imprévus à l’origine',mont(r.imprevus)],['Fonds détenus',mont(r.fonds)],['Réserve dans F4',mont(r.reserve)],['Solde minimum projeté',mont(r.soldeMinimum)],['Couverture',r.verdict]];
 if(Platform.OS!=='web'){await Share.share({title:r.programme.titre,message:r.programme.titre+'\n'+r.debutISO+' — '+r.finISO+'\n'+lignes.map(([a,b])=>a+' : '+b).join('\n')});return;}
 const w=window.open('','_blank');if(!w)throw Error('Autorisez l’ouverture de la fenêtre pour imprimer le rapport.');
 w.document.write('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Rapport F4 — '+ech(r.programme.titre)+'</title><style>body{font:16px/1.6 Arial;color:#152431;max-width:850px;margin:40px auto;padding:20px}h1{font-size:28px}td{padding:10px;border-bottom:1px solid #ddd}table{width:100%;border-collapse:collapse}button{padding:12px}@media print{button{display:none}}</style><h1>'+ech(r.programme.titre)+'</h1><p>F4 — Rapport figé · '+ech(r.debutISO)+' au '+ech(r.finISO)+'</p><table>'+lignes.map(([a,b])=>'<tr><td>'+ech(a)+'</td><td>'+ech(b)+'</td></tr>').join('')+'</table><p>'+ech(r.projectionComplete?'Projection complète sur l’horizon indiqué.':'Projection partielle : certaines données sont encore à préciser.')+'</p><h2>Opérations</h2><table>'+r.operations.map((o:any)=>'<tr><td>'+ech(o.dateISO)+'</td><td>'+ech(o.libelle)+(o.annulationDe?' (contre-écriture)':'')+'</td><td>'+ech(o.nature)+'</td><td>'+ech(mont(o.montant))+'</td></tr>').join('')+'</table><p>Dessinons le futur de vos finances.</p><button onclick="window.print()">Imprimer / Enregistrer en PDF</button></html>');w.document.close();
}
