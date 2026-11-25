import type {PlanAjustement} from '../domain/ajustements';
/** Génération et téléchargement locaux : aucune donnée financière envoyée à un service. */
export async function exporterAjustement(p:PlanAjustement){
 const {creerRapportAjustementPdf}=await import('./rapportAjustementPdf');
 const bytes=await creerRapportAjustementPdf(p),blob=new Blob([bytes.slice().buffer as ArrayBuffer],{type:'application/pdf'}),url=URL.createObjectURL(blob);
 const lien=document.createElement('a');lien.href=url;lien.download='F4-'+p.titre.replace(/[^\p{L}\p{N} -]/gu,'').slice(0,60)+'-'+p.finISO+'.pdf';document.body.appendChild(lien);lien.click();lien.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
