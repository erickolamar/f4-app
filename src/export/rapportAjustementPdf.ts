// Entrée CommonJS : Metro doit résoudre tslib par require, sans son ancien wrapper ESM.
import {detecterJoursDifficiles} from '../domain/diagnostic';
import {dateLocale} from '../programmes/finance';
import {PDFDocument,StandardFonts,rgb,type PDFPage,type PDFFont} from 'pdf-lib/cjs';
import type {PlanAjustement} from '../domain/ajustements';
import {lireArchiveFlux} from '../domain/exploration';

const montant=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:2})+' FCFA';
const date=(iso:string)=>new Date(iso.slice(0,10)+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
/** Exporter uniquement le contexte du rapport : l'empreinte interne contient d'autres comptes. */
export function donneesRapportExportables(p:PlanAjustement){
 if(p.phase==='brouillon'||!p.rapport)throw Error('Terminez le plan pour exporter son rapport conservé.');
 return {version:1,id:p.id,contexte:p.contexte,titre:p.titre,mode:p.mode,phase:p.phase,debutISO:p.debutISO,finISO:p.finISO,commenceLe:p.commenceLe,actualiseLe:p.actualiseLe,objectif:p.objectif,avant:p.avant,composition:p.composition,modifications:p.modifications,acceptations:p.acceptations,rapport:p.rapport,referencesPrecedentes:p.referencesPrecedentes?.map(r=>({date:r.date,avant:r.avant,composition:r.composition,acceptations:r.acceptations,rapport:r.rapport}))};
}

/** Document figé : aucune consultation du store, aucun recalcul des finances et aucune écriture. */
export async function creerRapportAjustementPdf(p:PlanAjustement,signal?:AbortSignal){
 const archive=donneesRapportExportables(p),r=archive.rapport!,pdf=await PDFDocument.create();
 const regular=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold),caracteres=new Set(regular.getCharacterSet());
 const navy=rgb(.047,.125,.188),gold=rgb(.957,.792,.471),muted=rgb(.30,.37,.42),line=rgb(.83,.87,.89),white=rgb(1,1,1);
 // Les libellés originaux UTF-8 sont aussi joints, sans les empreintes privées du store.
 const texte=(v:unknown)=>Array.from(String(v??'').normalize('NFC').replace(/[\u00a0\u202f]/g,' ').replace(/[\u2010-\u2015]/g,'-').replace(/→/g,' vers ').replace(/\s+/g,' ')).map(c=>caracteres.has(c.codePointAt(0)!)?c:'[U+'+c.codePointAt(0)!.toString(16).toUpperCase()+']').join('');
 const largeur=595.28,hauteur=841.89,marge=44,colonne=largeur-2*marge;
 let page!:PDFPage,y=0;
 const nouvellePage=()=>{page=pdf.addPage([largeur,hauteur]);page.drawRectangle({x:0,y:hauteur-66,width:largeur,height:66,color:navy});page.drawText('F4',{x:marge,y:hauteur-44,size:25,font:bold,color:gold});page.drawText('Dessinons le futur de vos finances.',{x:marge+58,y:hauteur-39,size:11,font:regular,color:white});y=hauteur-94;};
 const place=(h:number)=>{if(y-h<55)nouvellePage();};
 const lignes=(v:unknown,size:number,font:PDFFont,max=colonne)=>{const words=texte(v).split(' '),result:string[]=[];let current='';for(const word of words){if(font.widthOfTextAtSize(word,size)>max){if(current){result.push(current);current='';}let fragment='';for(const c of word){if(font.widthOfTextAtSize(fragment+c,size)>max){result.push(fragment);fragment='';}fragment+=c;}current=fragment;continue;}if(current&&font.widthOfTextAtSize(current+' '+word,size)>max){result.push(current);current=word;}else current+=(current?' ':'')+word;}if(current)result.push(current);return result;};
 const paragraphe=(v:unknown,size=11,font=regular,color=navy)=>{for(const l of lignes(v,size,font)){place(size*1.5);page.drawText(l,{x:marge,y:y-size,size,font,color});y-=size*1.5;}y-=6;};
 const titre=(v:string)=>{place(58);y-=12;paragraphe(v,16,bold);page.drawLine({start:{x:marge,y},end:{x:largeur-marge,y},thickness:1,color:line});y-=12;};
 const comparaison=(label:string,avant:string,apres:string)=>{place(47);paragraphe(label,10,regular,muted);paragraphe(avant+'   vers   '+apres,14,bold);};
 const verifier=async(i:number)=>{if(signal?.aborted)throw Error('Export annulé.');if(i%40===0)await new Promise(resolve=>setTimeout(resolve,0));};
 nouvellePage();
 paragraphe(p.phase==='applique'?'Ma feuille de route':'Rapport du scénario non appliqué',25,bold);
 paragraphe(p.titre,17,bold);
 paragraphe('Du '+date(p.debutISO)+' au '+date(p.finISO),11,regular,muted);
 place(42);page.drawRectangle({x:marge,y:y-33,width:colonne,height:31,color:gold});page.drawText(p.phase==='applique'?'PREVISIONS CONFIRMEES - aucun paiement créé':'SCENARIO CONSERVE - aucune modification appliquée',{x:marge+10,y:y-22,size:10,font:bold,color:navy});y-=49;
 paragraphe(r.conclusion,13,bold);
 comparaison('Manque maximal sur la même période',montant(r.avant.manque),montant(r.apres.manque));
 comparaison('Indice de sécurité financière',r.avant.isf===null?'Non calculable':r.avant.isf.toFixed(1)+' %',r.apres.isf===null?'Non calculable':r.apres.isf.toFixed(1)+' %');
 comparaison('Jours avec solde négatif',String(r.avant.joursDifficiles),String(r.apres.joursDifficiles));
 paragraphe('Première difficulté après : '+(r.apres.premierRisque?date(r.apres.premierRisque):'aucune sur les données datées.'),11);
 if(r.apres.soldesJournaliers.length>1){
  place(140);const a=r.avant.soldesJournaliers,b=r.apres.soldesJournaliers,values=[0,...a.map(x=>x[1]),...b.map(x=>x[1])],min=Math.min(...values),max=Math.max(...values),amplitude=Math.max(1,max-min),base=y-100;
  page.drawLine({start:{x:marge,y:base+(0-min)/amplitude*82},end:{x:largeur-marge,y:base+(0-min)/amplitude*82},thickness:.5,color:line});
  for(const [serie,couleur]of [[a,muted],[b,navy]] as const)for(let i=1;i<serie.length;i++)page.drawLine({start:{x:marge+(i-1)/Math.max(1,serie.length-1)*colonne,y:base+(serie[i-1][1]-min)/amplitude*82},end:{x:marge+i/Math.max(1,serie.length-1)*colonne,y:base+(serie[i][1]-min)/amplitude*82},color:couleur,thickness:serie===b?1.8:.7});
  y=base-8;paragraphe('Trajectoire calculée : gris = avant ; bleu F4 = après. Même horizon.',9,regular,muted);
 }
 titre('Ce que les essais changent');
 comparaison('Dépenses prévues',montant(r.avant.depenses),montant(r.apres.depenses));
 comparaison('Entrées certaines prévues',montant(r.avant.entrees),montant(r.apres.entrees));
 comparaison('Épargne prévue',montant(r.avant.epargne),montant(r.apres.epargne));
 comparaison('Placements prévus',montant(r.avant.placements),montant(r.apres.placements));
 comparaison('Solde de départ',montant(r.avant.soldeInitial),montant(r.apres.soldeInitial));
 comparaison('Hypothèse prudente - solde minimum',r.avant.minimumPrudent===null?'Historique insuffisant':montant(r.avant.minimumPrudent),r.apres.minimumPrudent===null?'Historique insuffisant':montant(r.apres.minimumPrudent));
 comparaison('Solde minimum',montant(r.avant.minimum),montant(r.apres.minimum));
 comparaison('Solde en fin de période',montant(r.avant.soldeFinal),montant(r.apres.soldeFinal));
 paragraphe('Une réduction prévue n’est pas une économie réalisée. Un report ou un fractionnement conserve le montant dû. Réduire l’épargne libère de la trésorerie et diminue la réserve future.',11,regular,muted);
 if(r.habitudes){comparaison('Charges / revenus réguliers à la fin du plan',r.habitudes.avant.ratio===null?'Non calculable':r.habitudes.avant.ratio.toFixed(1)+' %',r.habitudes.apres.ratio===null?'Non calculable':r.habitudes.apres.ratio.toFixed(1)+' %');paragraphe('Les frais ponctuels restent dans la projection et ne deviennent pas des habitudes récurrentes.',10,regular,muted);}
 titre('Mes décisions');
 if(!p.modifications.length)paragraphe('Aucune mesure préparée.');
 const noms={reduction:'Réduction prévue',report:'Report',fractionnement:'Fractionnement',suspension:'Suspension autorisée',epargne:'Révision de l’épargne',placement:'Révision des placements',ressource:'Révision d’une ressource attendue'};
 for(const [i,m]of p.modifications.entries()){
  await verifier(i);place(85);paragraphe((i+1)+'. '+m.libelle,13,bold);
  paragraphe(noms[m.qualification|| (m.fractions?'fractionnement':m.nouvelleDateISO?'report':'reduction')]+' - '+m.motif);
  paragraphe('Montant envisagé : '+montant(m.montant)+(m.cible.dateISO?' ; occurrence du '+date(m.cible.dateISO):''));
  const cfg=m.parametresAvant as any;
  if(cfg)paragraphe('Référence conservée : '+montant(cfg.montant??cfg.montantPeriodique??0)+(cfg.periode?' ; '+cfg.periode:'')+(cfg.jourDuMois?' ; jour '+cfg.jourDuMois:'')+(cfg.dateSpecifique?' ; '+date(cfg.dateSpecifique):''),10,regular,muted);
  else if(!m.ressource)paragraphe('Paramètres source détaillés non disponibles dans ce rapport ancien.',10,regular,muted);
  if(m.ressource){paragraphe('Ressource prévue : '+(m.ressource.source||m.libelle)+' ; disponibilité le '+date(m.ressource.dateISO)+' ; '+(m.ressource.certain?'confirmée comme prévision':'encore incertaine')+'. Aucun encaissement créé.');if(m.ressource.remboursementISO)paragraphe('Remboursement prévu : '+montant(m.montant)+' le '+date(m.ressource.remboursementISO));if(m.ressource.alerteISO)paragraphe('Rappel dans F4 : '+date(m.ressource.alerteISO));}
  if(m.durable)paragraphe('Nouvelle règle à partir du '+date(m.durable.dateEffet)+(m.durable.periode?' ; '+m.durable.periode:'')+(m.durable.jourDuMois?' ; jour '+m.durable.jourDuMois:''));
  if(m.nouvelleDateISO)paragraphe('Nouvelle date : '+date(m.nouvelleDateISO)+'. Le report ne crée aucune économie.');
  if(m.regle)paragraphe('Période du '+date(m.regle.debutISO)+' au '+date(m.regle.finISO)+(m.regle.jours?' ; '+m.regle.jours:'')+(m.regle.conserverPlanning?' ; calendrier d’origine conservé.':'.')+(m.regle.sansObligation?' Absence d’obligation confirmée.':''));
  for(const [k,f]of(m.fractions||[]).entries())paragraphe('Fraction '+(k+1)+' : '+montant(f.montant)+' le '+date(f.dateISO));
 }
 titre('Risques conservés et limites');
 const risques=detecterJoursDifficiles(r.apres.soldesJournaliers.map(([iso,solde])=>({iso,solde,date:dateLocale(iso),entrees:0,sorties:0,epargne:0,placements:0,details:[]})));
 for(const risque of risques)paragraphe('Difficulté restante du '+date(risque.debutISO)+' au '+date(risque.finISO)+' ; '+risque.jours+' jour(s) ; manque maximal '+montant(risque.montantNecessaire)+'.');
 for(const accord of p.acceptations||[]){const x=accord.split(':');paragraphe(x[0]==='tenir'?'Manque de '+montant(Number(x[2]))+' accepté jusqu’au '+date(x[1]):'Risque du '+date(x[1])+' au '+date(x[2])+' ; '+montant(Number(x[3]))+' restant à couvrir.');}
 for(const limite of r.limites||[])paragraphe(limite);
 if(!(p.acceptations?.length||r.limites?.length))paragraphe('Aucune limite supplémentaire enregistrée ; le résultat dépend des informations déclarées.');
 place(140);titre('Calendrier conservé');
 paragraphe('Mouvements prévus après les essais, incluant les entrées et sorties. Ces lignes ne sont pas des opérations réalisées.',10,regular,muted);
 const flux=lireArchiveFlux(r.composition).slice().sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
 if(!flux.length)paragraphe('Aucun mouvement daté dans ce scénario.');
 for(const [i,f]of flux.entries()){await verifier(i);place(49);paragraphe(date(f.dateISO)+' - '+f.libelle,11,bold);paragraphe(({depenses:'Dépenses prévues',entrees:'Entrées prévues',epargne:'Épargne programmée',placements:'Placements programmés'}[f.compartiment])+' ; '+montant(f.montant),10,regular,muted);}
 titre('Traçabilité');
 paragraphe('Programme commencé le '+new Date(p.commenceLe).toLocaleString('fr-FR')+'. Rapport conservé le '+new Date(r.date).toLocaleString('fr-FR')+'. Scénario calculé le '+new Date(r.calculeLe||r.date).toLocaleString('fr-FR')+'.');
 paragraphe('Référence du plan : '+p.id,9,regular,muted);
 for(const ancienne of p.referencesPrecedentes||[])paragraphe('Départ antérieur conservé le '+new Date(ancienne.date).toLocaleString('fr-FR')+' ; manque maximal '+montant(ancienne.avant.manque)+'.',10,regular,muted);
 paragraphe('Les données UTF-8 du rapport, les flux avant/après et les configurations source disponibles sont joints au PDF dans rapport-f4.json. Les empreintes internes et les autres comptes ne sont pas exportés.',10,regular,muted);
 const pages=pdf.getPages();for(const [i,pdfPage]of pages.entries()){pdfPage.drawLine({start:{x:marge,y:42},end:{x:largeur-marge,y:42},color:line,thickness:.5});pdfPage.drawText('F4 - '+(p.phase==='applique'?'Prévisions confirmées':'Scénario non appliqué'),{x:marge,y:27,font:regular,size:9,color:muted});pdfPage.drawText((i+1)+' / '+pages.length,{x:largeur-marge-35,y:27,font:regular,size:9,color:muted});}
 pdf.setTitle('F4 - '+p.titre+' - '+(p.phase==='applique'?'Feuille de route':'Scénario non appliqué'));pdf.setAuthor('F4');pdf.setLanguage('fr-FR');pdf.setCreationDate(new Date(r.date));pdf.setModificationDate(new Date(r.date));
 await pdf.attach(new TextEncoder().encode(JSON.stringify(archive,null,2)),'rapport-f4.json',{mimeType:'application/json',description:'Données figées de ce rapport uniquement'});
 if(signal?.aborted)throw Error('Export annulé.');
 return pdf.save();
}
