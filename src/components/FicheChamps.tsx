import React,{useState} from 'react';
import {Text,TextInput,TouchableOpacity,View} from 'react-native';
import Modal from '../jyo/FinancialModal';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {CadreListe,ListeEnregistree,NouvelleListe} from './ListeDepenses';
import {FenetreCategories} from './ChercheCategorie';
import CompteSelecteur from './CompteSelecteur';
import useValidationFinanciere from './useValidationFinanciere';
import {useAppStore} from '../store/useAppStore';
import {categoriesConnues} from '../domain/categoriesSaisie';
import {trouverListe,type ListeDepense} from '../domain/listes';
import {dateEngagement,resteDuOperation} from '../domain/resteDu';
import type {DetailsOperation} from '../domain/saisieTypes';
import type {ActiviteF4} from '../domain/historiqueOperations';
import {formaterDate} from '../domain/diagnostic';
import DateProgramme from '../programmes/DateProgramme';
import {Message} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';

const noms={objet:'Objet',categorie:'Catégorie',tiers:'De / à',motif:'Motif',total:'Total',echeance:'Reste à régler le',compte:'Compte',date:'Date et heure',quantite:'Quantité',commentaire:'Commentaire'} as const;
type Cle=keyof typeof noms;
const ordre=Object.keys(noms) as Cle[],larges:Cle[]=['motif','commentaire'];
const nombre=(n:number)=>new Intl.NumberFormat('fr-FR').format(n);
const lire=(t:string)=>Number(t.replace(/[^\d,.]/g,'').replace(',','.'));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/** La fiche vaut pour une dépense personnelle payée, que ses champs peuvent encore corriger. */
export function paiementDeFiche(root:ReturnType<typeof useAppStore.getState>,ctx:string,a?:ActiviteF4){
 if(ctx!=='personnel'||!a?.operationId||a.statut!=='effectuee'||a.programmeId)return;
 const v=root.validations.find(v=>v.id===a.operationId&&!v.annulePar&&!v.annulationDe&&!v.programmeId);
 return v&&v.montantReel>0&&!v.rapprochementId&&!v.coffre&&!v.cotisation&&root.suiviFinancier.commandes.includes(v.id)?v:undefined;
}

/** Une fiche compacte : les mêmes champs partout, tous facultatifs, modifiables sur place. */
export default function FicheChamps({operationId,categorieProposee,onSuivre,onFerme,onPrevoir,onFiche,onHistorique,onSuivi,libelleSuivi}:{operationId:string;categorieProposee?:string;/** La correction remplace l’opération : la fiche suit la nouvelle. */onSuivre:(id:string)=>void;onFerme:()=>void;onPrevoir?:()=>void;onFiche?:()=>void;onHistorique:()=>void;onSuivi?:()=>void;libelleSuivi?:string}){
 const root=useAppStore(),ctx='personnel',{proposer,confirmation}=useValidationFinanciere();
 const [actif,setActif]=useState<Cle|'montant'>(),[texte,setTexte]=useState(''),[plus,setPlus]=useState(false),[menu,setMenu]=useState(false),[annuler,setAnnuler]=useState(false),[autres,setAutres]=useState(false),[erreur,setErreur]=useState('');
 const v=root.validations.find(v=>v.id===operationId);if(!v)return null;
 const meta=root.detailsOperations?.[ctx+'|'+operationId],base:DetailsOperation=meta||{contexte:ctx,operationId,details:[]};
 const reste=resteDuOperation(root,operationId),du=reste.du,paye=v.montantReel,compte=root.comptabilite?.comptes.find(c=>c.id===v.compteGestionId);
 const tiersLu=du?/^Dû à (.+?) · /.exec(du.libelle)?.[1]:v.pret,echeance=du&&du.montant>0?dateEngagement(root,du)?.slice(0,10):undefined;
 const valeurs:Partial<Record<Cle,string>>={objet:v.libelle===meta?.motif?undefined:v.libelle,categorie:meta?.categorie||categorieProposee,tiers:meta?.tiers||(tiersLu?'à '+tiersLu:undefined),motif:meta?.motif,total:du?nombre(reste.total):undefined,echeance:du?.datePrevueRemb&&echeance?formaterDate(echeance):undefined,compte:compte?.nom,date:formaterDate(v.date)+(meta?.heure?' · '+meta.heure:''),quantite:meta?.quantite?String(meta.quantite):undefined,commentaire:meta?.commentaire};
 const tenter=(f:()=>void)=>{try{f();setErreur('');}catch(e){setErreur((e as Error).message);}};
 const detailler=(x:Partial<DetailsOperation>,id=operationId)=>tenter(()=>{const s=useAppStore.getState(),m=s.detailsOperations?.[ctx+'|'+id]||{contexte:ctx,operationId:id,details:[]};s.sauverDetailsOperation({...m,...x});});
 /** Montant, date, compte et objet passent par la correction du paiement, comme depuis sa fiche. */
 const corriger=(x:{montant?:number;dateISO?:string;compteId?:string;libelle?:string},apres?:(id:string)=>void)=>{const id=uid(),nouveau=id+'-paiement',montant=x.montant??paye;
  if(du&&montant>reste.total-reste.dejaPaye){setErreur('Le montant dépasse le total. Modifiez d’abord le total.');return;}
  setErreur('');proposer([{id,type:'corriger_paiement',validationId:operationId,compteId:x.compteId||v.compteGestionId,montant,dateISO:x.dateISO||v.date,libelle:x.libelle||v.libelle,motif:'Correction depuis la fiche'}],()=>{
   if(du&&montant!==paye)tenter(()=>useAppStore.getState().definirResteDu(nouveau,reste.total-montant-reste.dejaPaye,du.libelle));
   apres?.(nouveau);onSuivre(nouveau);});};
 const ouvrir=(k:Cle|'montant')=>{setErreur('');setPlus(false);if(k==='categorie'){setMenu(true);return;}setTexte(k==='montant'?String(paye):k==='total'?(du?String(reste.total):''):k==='objet'?v.libelle:k==='quantite'?String(meta?.quantite||''):k==='tiers'?valeurs.tiers||'':k==='motif'?meta?.motif||'':k==='commentaire'?meta?.commentaire||'':'');setActif(k);};
 const garder=()=>{if(!actif)return;const k=actif,t=texte.trim();setActif(undefined);
  if(k==='montant'){const n=lire(t);if(n>0&&n!==paye)corriger({montant:n});}
  else if(k==='objet'){if(t&&t!==v.libelle)corriger({libelle:t},id=>{if(du&&tiersLu)tenter(()=>useAppStore.getState().updateEngagement('du-'+id,{libelle:'Dû à '+tiersLu+' · '+t}));});}
  else if(k==='total'){if(!t&&!du)return;const n=t?lire(t):paye+reste.dejaPaye;
   tenter(()=>{if(!(n>=paye+reste.dejaPaye))throw Error('Le total ne peut pas être inférieur à ce qui est déjà payé.');const nom=(valeurs.tiers||'').replace(/^(à|de)\s+/i,'');useAppStore.getState().definirResteDu(operationId,n-paye-reste.dejaPaye,du?.libelle||(nom?'Dû à '+nom:'Reste dû')+' · '+v.libelle);});}
  else if(k==='tiers'){if(t===(valeurs.tiers||''))return;detailler({tiers:t||undefined});const nom=t.replace(/^(à|de)\s+/i,'');if(du&&nom)tenter(()=>useAppStore.getState().updateEngagement(du.id,{libelle:'Dû à '+nom+' · '+v.libelle}));}
  else if(k==='motif'){if(t!==(meta?.motif||''))detailler({motif:t||undefined});}
  else if(k==='commentaire'){if(t!==(meta?.commentaire||''))detailler({commentaire:t||undefined});}
  else if(k==='categorie'){if(t)detailler({categorie:t});}
  else if(k==='quantite'){const n=lire(t);if(n!==(meta?.quantite||0))detailler({quantite:n>0?n:undefined});}
  };
 /** L’heure s’écrit à côté de la date, sans refermer le choix du jour. */
 const garderHeure=(t:string)=>{const h=t.trim().replace(/\s*[h.]\s*/i,':');if(h&&!/^([01]?\d|2[0-3]):[0-5]\d$/.test(h)){setErreur('Écrivez l’heure ainsi : 14:30.');return;}if(h!==(meta?.heure||'')){setErreur('');detailler({heure:h||undefined});}};
 const saisie=(k:Cle|'montant',placeholder='Écrire, puis Entrée')=><TextInput autoFocus accessibilityLabel={k==='montant'?'Montant':noms[k]} value={texte} onChangeText={setTexte} onSubmitEditing={garder} onBlur={garder} returnKeyType="done" keyboardType={k==='montant'||k==='total'||k==='quantite'?'decimal-pad':'default'} placeholder={placeholder} placeholderTextColor={Colors.inkMuted} style={(k==='montant'?{color:Colors.ink,fontSize:30,fontWeight:'800',padding:0,width:190,height:38,borderBottomWidth:2,borderColor:Colors.accent,outlineStyle:'none'}:{color:Colors.ink,fontSize:15,fontWeight:'700',padding:0,height:21,outlineStyle:'none'}) as any}/>;
 const possible=(k:Cle)=>k!=='echeance'||!!du&&du.montant>0;
 const cellules=ordre.filter(k=>k!=='total'&&(valeurs[k]||k===actif)),vides=ordre.filter(k=>!valeurs[k]&&k!==actif&&possible(k)),courtes=cellules.filter(k=>!larges.includes(k));
 const ligneDate=actif==='date'||actif==='echeance';
 return <View style={{gap:8}}>
  <View style={{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',gap:8}}>{actif==='montant'?saisie('montant'):<TouchableOpacity testID="f4-fiche-montant" accessibilityRole="button" accessibilityLabel="Modifier le montant" onPress={()=>ouvrir('montant')} style={{flexDirection:'row',alignItems:'baseline',gap:6}}><Text style={{color:Colors.ink,fontSize:30,fontWeight:'800'}}>{nombre(paye)} FCFA</Text><Text style={{color:Colors.inkMuted,fontSize:13}}>✎</Text></TouchableOpacity>}<Text style={{color:Colors.inkSoft,fontSize:12.5,flexShrink:1,textAlign:'right'}}>Effectuée · solde − {nombre(paye)}</Text></View>
  {du||actif==='total'?<TouchableOpacity testID="f4-fiche-total" accessibilityRole="button" accessibilityLabel="Modifier le total" onPress={()=>ouvrir('total')} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:46,paddingHorizontal:13,borderRadius:14,borderWidth:1,borderColor:Colors.accent,backgroundColor:'#f1c77718'}}>{actif==='total'?<View style={{flex:1}}>{saisie('total','Total, puis Entrée')}</View>:<><Text style={{color:Colors.accent,fontSize:16,fontWeight:'800'}}>{du!.montant>0?'Reste '+nombre(du!.montant)+' à payer':'Tout est payé'}</Text><Text style={{color:Colors.inkSoft,fontSize:12.5}}>{nombre(reste.total-du!.montant)} sur {nombre(reste.total)}</Text></>}</TouchableOpacity>:null}
  {cellules.length?<View style={{flexDirection:'row',flexWrap:'wrap',borderRadius:14,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,overflow:'hidden'}}>
   {cellules.map(k=>{const pleine=larges.includes(k)||courtes.length%2===1&&k===courtes[courtes.length-1];return <TouchableOpacity key={k} accessibilityRole="button" accessibilityLabel={'Modifier : '+noms[k]} onPress={()=>ouvrir(k)} style={{width:pleine?'100%':'50%',order:larges.includes(k)?1:0,paddingHorizontal:12,paddingVertical:7,borderTopWidth:1,marginTop:-1,borderColor:Colors.hairline,backgroundColor:k===actif?'#f1c77714':'transparent'} as any}><Text style={{color:Colors.inkMuted,fontSize:11,lineHeight:14}}>{noms[k]}</Text>{k===actif&&k!=='date'&&k!=='echeance'&&k!=='compte'?saisie(k):<Text numberOfLines={1} style={{color:Colors.ink,fontSize:15,lineHeight:21,fontWeight:'700'}}>{valeurs[k]||'…'}</Text>}</TouchableOpacity>;})}
  </View>:null}
  {ligneDate?<View style={{gap:6}}><DateProgramme label={actif==='date'?'Date':'Reste à régler le'} value={actif==='date'?v.date:du?.datePrevueRemb?.slice(0,10)||''} raccourcis={actif==='date'?'reel':'prevision'} onChange={d=>{if(actif==='date'){setActif(undefined);if(d&&d!==v.date)corriger({dateISO:d});}else{setActif(undefined);tenter(()=>useAppStore.getState().updateEngagement(du!.id,{datePrevueRemb:d||undefined}));}}}/>{actif==='date'?<View style={{flexDirection:'row',alignItems:'center',gap:8}}><Text style={{color:Colors.inkMuted,fontSize:13}}>Heure</Text><TextInput accessibilityLabel="Heure" defaultValue={meta?.heure||''} onSubmitEditing={e=>garderHeure(e.nativeEvent.text)} onBlur={e=>garderHeure(String((e.nativeEvent as any).text??(e.target as any)?.value??meta?.heure??''))} returnKeyType="done" placeholder="14:30, puis Entrée" placeholderTextColor={Colors.inkMuted} style={{flex:1,color:Colors.ink,fontSize:15,fontWeight:'700',padding:0,height:24,outlineStyle:'none'} as any}/></View>:null}</View>:null}
  <CompteSelecteur value={v.compteGestionId} onChange={c=>{setActif(undefined);if(c!==v.compteGestionId)corriger({compteId:c});}} fenetre={{visible:actif==='compte',fermer:()=>setActif(undefined)}}/>
  {menu?<FenetreCategories connues={categoriesConnues(root,ctx,'sortie',[],root.preferencesSaisie?.associations||[])} actuelle={valeurs.categorie} choisie={!!meta?.categorie} onChoisir={c=>{setMenu(false);detailler({categorie:c.trim()||undefined});}} onAutomatique={()=>{setMenu(false);detailler({categorie:undefined});}} onNouvelle={()=>{setMenu(false);setTexte('');setActif('categorie');}} onClose={()=>setMenu(false)}/>:null}
  {erreur?<Message erreur texte={erreur}/>:null}
  {du?<Pointage operationId={operationId} titre={v.libelle}/>:<Detail operationId={operationId} titre={v.libelle} montant={paye} corriger={corriger} detailler={detailler}/>}
  {vides.length?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6,alignItems:'center'}}>
   <TouchableOpacity testID="f4-champs-plus" accessibilityRole="button" accessibilityLabel={plus?'Masquer les champs':'Ajouter une information'} onPress={()=>setPlus(!plus)} style={[puce,{width:30,paddingHorizontal:0,alignItems:'center',borderColor:plus?Colors.accent:Colors.hairline}]}><Text style={{color:Colors.accent,fontSize:18,lineHeight:20}}>{plus?'−':'+'}</Text></TouchableOpacity>
   {plus?vides.map(k=><TouchableOpacity key={k} accessibilityRole="button" accessibilityLabel={'Ajouter : '+noms[k]} onPress={()=>ouvrir(k)} style={puce}><Text style={{color:Colors.inkSoft,fontSize:12.5}}>{noms[k]}</Text></TouchableOpacity>):null}
  </View>:null}
  <View style={{flexDirection:'row',gap:8}}>{onPrevoir?<Bouton l="Prévoir la suite" onPress={onPrevoir}/>:null}{onFiche?<Bouton l="Fiche de dépense" onPress={onFiche}/>:null}<Bouton l="Plus" onPress={()=>{setAutres(!autres);setAnnuler(false);}}/></View>
  {autres?<View style={{gap:8}}><LienFiche label="Historique des modifications" onPress={onHistorique}/>{onSuivi?<LienFiche label={libelleSuivi||'Créer un suivi (Mini F4)'} onPress={onSuivi}/>:null}<LienFiche label="Annuler l’opération" onPress={()=>setAnnuler(true)}/>
   {annuler?<View style={{gap:8}}><Text style={{color:Colors.ink,fontSize:15}}>Annuler cette opération de {nombre(paye)} FCFA ?</Text><View style={{flexDirection:'row',gap:8}}><Bouton l="Oui, annuler" onPress={()=>{setAnnuler(false);proposer([{id:uid(),type:'annuler_paiement',validationId:operationId,motif:'Annulation depuis la fiche'}],onFerme);}}/><Bouton l="Non" onPress={()=>setAnnuler(false)}/></View></View>:null}
  </View>:null}
  {confirmation}
 </View>;
}
const puce={height:30,justifyContent:'center' as const,paddingHorizontal:11,borderRadius:15,borderWidth:1,borderColor:Colors.hairline};
const Bouton=({l,onPress}:{l:string;onPress:()=>void})=><TouchableOpacity accessibilityRole="button" accessibilityLabel={l} onPress={onPress} style={{flexGrow:1,minHeight:42,paddingHorizontal:8,alignItems:'center',justifyContent:'center',borderRadius:13,borderWidth:1,borderColor:Colors.hairline}}><Text style={{color:Colors.ink,fontSize:13.5,fontWeight:'700'}}>{l}</Text></TouchableOpacity>;

const Invitation=({titre,detail,valeur,trop,onPress,ouvert}:{titre:string;detail?:string;valeur?:string;trop?:boolean;ouvert:boolean;onPress:()=>void})=><TouchableOpacity testID="f4-fiche-detail" accessibilityRole="button" accessibilityLabel={ouvert?'Ouvrir le détail':'Détailler ce montant'} onPress={onPress} style={{flexDirection:'row',alignItems:'center',gap:10,minHeight:44,paddingHorizontal:12,borderRadius:14,borderWidth:1,borderColor:Colors.hairline}}>
 <Ionicons name="sparkles-outline" size={19} color={Colors.accent}/>
 <View style={{flex:1,minWidth:0}}><Text style={{color:Colors.ink,fontSize:14.5,fontWeight:'700'}}>{titre}</Text>{detail?<Text numberOfLines={1} style={{color:Colors.inkMuted,fontSize:12}}>{detail}</Text>:null}</View>
 {valeur?<Text style={{color:trop?Colors.negative:Colors.inkSoft,fontSize:12.5,fontWeight:'700'}}>{valeur}</Text>:null}
 <Ionicons name="chevron-forward" size={16} color={Colors.inkMuted}/>
</TouchableOpacity>;
const compte=(n:number)=>'Détail · '+n+' ligne'+(n>1?'s':'');
const Fenetre=({fermer,children}:{fermer:()=>void;children:React.ReactNode})=><Modal visible animationType="slide" onRequestClose={fermer}><CadreListe>{children}</CadreListe></Modal>;

/** Une invitation : elle ouvre la liste calculée de Saisir, ou la liste déjà enregistrée. */
function Detail({operationId,titre,montant,corriger,detailler}:{operationId:string;titre:string;montant:number;corriger:(x:{montant:number},apres:(id:string)=>void)=>void;detailler:(x:Partial<DetailsOperation>,id?:string)=>void}){
 const root=useAppStore(),[ouverte,setOuverte]=useState(false),liste=trouverListe(root,'personnel',{operationId}),details=root.detailsOperations?.['personnel|'+operationId]?.details||[];
 const lignes=liste?.lignes||details,total=lignes.reduce((n,l)=>n+l.montant,0),reste=montant-total,rien=()=>{};
 return <><Invitation ouvert={!!lignes.length} onPress={()=>setOuverte(true)} titre={lignes.length?compte(lignes.length):'Détailler ce montant'} detail={lignes.map(l=>l.libelle).join(', ')||undefined} valeur={!lignes.length||liste?undefined:reste>0?'reste '+nombre(reste):reste<0?nombre(-reste)+' en trop':'complet ✓'} trop={reste<0}/>
  {!ouverte?null:<Fenetre fermer={()=>setOuverte(false)}>{liste?<ListeEnregistree contexte="personnel" cible={{operationId}} onClose={()=>setOuverte(false)}/>:<NouvelleListe contexte="personnel" initial={{titre,budget:montant}} propre={{lignes:details.map(d=>({id:d.id,libelle:d.libelle,quantite:1,prix:d.montant,montant:d.montant,categorie:d.categorie})),action:'Garder le détail'}} dateISO={jour()} prevue={false} onDate={rien} onEtat={rien} onIndependantes={rien} onClose={()=>setOuverte(false)} onValider={(b,n)=>{const ds=b.lignes.map(l=>({id:l.id,libelle:l.libelle,montant:l.montant,categorie:l.categorie}));setOuverte(false);if(n!==montant)corriger({montant:n},id=>detailler({details:ds},id));else detailler({details:ds});}}/>}</Fenetre>}</>;
}
const jour=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);};

/** Achat payé en partie : la liste de pointage, où la personne écrit puis coche ce qui est déjà payé. */
function Pointage({operationId,titre}:{operationId:string;titre:string}){
 const root=useAppStore(),[ouverte,setOuverte]=useState(false),{du,total}=resteDuOperation(root,operationId);
 if(!du)return null;
 const date=dateEngagement(root,du)?.slice(0,10)||jour(),source={type:'engagement' as const,id:du.id,dateISO:date},liste=trouverListe(root,'personnel',{operationId,source});
 const nouvelle:ListeDepense={id:'controle-'+operationId,contexte:'personnel',titre,dateISO:date,pointage:true,controle:{operationId,montant:total-du.montant,total},source,lignes:[]},n=liste?.lignes.length||0;
 return <><Invitation ouvert={!!n} onPress={()=>setOuverte(true)} titre={n?compte(n):'Détailler ce montant'} detail={liste?.lignes.map(l=>l.libelle).join(', ')} valeur={nombre(total-du.montant)+' / '+nombre(total)}/>
  {ouverte?<Fenetre fermer={()=>setOuverte(false)}><ListeEnregistree contexte="personnel" cible={{operationId,source}} nouvelle={liste?undefined:nouvelle} onClose={()=>setOuverte(false)}/></Fenetre>:null}</>;
}
