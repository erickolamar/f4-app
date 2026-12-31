export const jourCourt=(iso:string)=>new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
/** Du constat précédent du même compte jusqu’à celui où l’écart est apparu. */
export function periodeEcart(b:any,r:{id:string;compteId:string;dateISO:string}){
 const avant=(b?.rapprochements||[]).filter((x:any)=>x.compteId===r.compteId&&x.id!==r.id&&x.dateISO<=r.dateISO).map((x:any)=>x.dateISO).sort().pop();
 return avant&&avant!==r.dateISO?'Du '+jourCourt(avant)+' au '+jourCourt(r.dateISO):'Jusqu’au '+jourCourt(r.dateISO);
}
