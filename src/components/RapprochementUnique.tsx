import React,{useRef,useState} from 'react';
import {Text,TextInput,TouchableOpacity,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {jourISO} from '../programmes/finance';
import Modal from '../jyo/FinancialModal';
import ModaleCorrection,{mc,ActionCorrection,OptionCorrection} from './ModaleCorrection';
import {ExpenseSurface} from '../shared/ExpenseList';
import FeuilleSuivi from './FeuilleSuivi';
import {CadreListe,NouvelleListe} from './ListeDepenses';
import {lignesJustificatives} from '../domain/rapprochementSimple';
import {etatRapprochement} from '../domain/rapprochementComptes';

type Ligne=any;
const lire=(t:string)=>{const v=t.replace(/[\s\u202f]/g,'').replace(',','.');return v&&Number.isFinite(Number(v))?Number(v):undefined;};
const nombre=(n:number)=>formatMontant(n).replace(/\s*FCFA$/,'');
const signe=(n:number)=>(n>0?'+':n<0?'−':'')+nombre(Math.abs(n));
const rien=()=>{};

const uid=()=>'rapprochement-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);

/** Une seule fenêtre de rapprochement, avec ou sans comptes. Rien n’est écrit avant la confirmation.
 * « rapprochementId » : reprendre un écart resté à justifier. */
export default function RapprochementUnique({compteInitial,rapprochementId,onClose}:{compteInitial?:string;rapprochementId?:string;onClose:()=>void}){
 const s=useAppStore(),comptes:any[]=s.comptabilite?.comptes||[];
 const ancien=s.comptabilite?.rapprochements?.find(r=>r.id===rapprochementId),resteAncien=ancien?etatRapprochement(s,ancien).reste:0;
 const [compteId,setCompteId]=useState(compteInitial||ancien?.compteId||s.comptabilite?.gestionDefaut||comptes[0]?.id),compte=comptes.find(c=>c.id===compteId),[fige]=useState(()=>({enregistre:undefined as number|undefined,reste:resteAncien})),enregistre:number=fige.enregistre??(compte?compte.solde:s.soldeActuel);
 const [erreur,setErreur]=useState(''),numero=useRef(uid());
 const [vue,setVue]=useState<'constat'|'liste'|'bilan'|'fait'>(ancien?'liste':'constat'),[mode,setMode]=useState<'solde'|'ecart'>('solde'),[moins,setMoins]=useState(true),[texte,setTexte]=useState(''),[lignes,setLignes]=useState<Ligne[]>([]),[choix,setChoix]=useState(false),[trop,setTrop]=useState(0),[actif,setActif]=useState(false);
 const saisi=lire(texte),valide=saisi!==undefined&&(mode==='solde'||saisi>0),ecart=ancien?fige.reste:!valide?0:mode==='solde'?saisi!-enregistre:(moins?-saisi!:saisi!),nouveau=ancien?enregistre:enregistre+ecart,entrees=ecart>0;
 const justifie=lignes.reduce((n,l)=>n+l.montant,0),reste=Math.max(0,Math.abs(ecart)-justifie);
 const changer=(f:()=>void)=>{f();setLignes([]);};
 const vrai=enregistre+(entrees?trop:-trop);
 const corriger=()=>{setTexte(String(mode==='solde'?vrai:trop));setTrop(0);setVue('bilan');};
 const confirmer=()=>{try{
  setErreur('');const root=useAppStore.getState(),aujourdhui=jourISO(),preuves=lignesJustificatives(root,lignes,entrees,aujourdhui);
  if(ancien)root.executerCompte({id:numero.current,type:'justifier_rapprochement',rapprochementId:ancien.id,motif:'Opérations retrouvées',lignes:preuves});
  else if(compte)root.executerCompte({id:numero.current,type:'rapprocher',compteId:compte.id,solde:nouveau,dateISO:aujourdhui,motif:'Solde constaté et vérifié',lignes:preuves});
  else{
   if(preuves.some(l=>l.type==='depense'&&l.source&&root.charges.find(c=>c.id===l.source!.id)?.budget))throw Error('Une dépense utilise une enveloppe. Enregistrez-la dans Saisir avant de rapprocher le solde.');
   root.ajusterSolde(nouveau,'Rapprochement — '+lignes.map(l=>l.libelle).join(', '));
   for(const l of preuves){
    if(l.type==='entree')root.addEntree({libelle:l.libelle,montant:l.montant,periode:'N/A',dejaRecue:true,dateSpecifique:aujourdhui,certain:true});
    else if(l.type==='depense'&&l.source){root.addValidation({date:aujourdhui,chargeId:l.source.id,libelle:l.libelle,montantPrevu:l.montant,montantReel:l.montant,imprévu:false});root.crediterEcheance(l.source.id,aujourdhui,l.montant);}
    else root.addImprevu({date:aujourdhui,libelle:l.libelle,montant:l.montant,converti:false});
   }
   if(reste>0)root.ajouterEcartNonJustifie(reste,ecart>0?'entree':'sortie');
  }
  setVue('fait');
 }catch(e){setErreur((e as Error).message);}};
 const retourConstat=()=>ancien?onClose():setVue('constat');
 const commencer=()=>{fige.enregistre=compte?compte.solde:s.soldeActuel;if(ecart!==0){setVue('liste');return;}
  // Solde conforme : la vérification est tout de même conservée sur le compte.
  if(compte)confirmer();else setVue('fait');};
 if(vue==='liste')return <Modal visible animationType="slide" onRequestClose={retourConstat}><CadreListe><NouvelleListe contexte="personnel" propre={{lignes,action:''}} objectif={Math.abs(ecart)} entrees={entrees} onLignes={setLignes} dateISO={jourISO()} prevue={false} onDate={rien} onEtat={rien} onClose={retourConstat} onValider={b=>{setLignes(b.lignes);setVue('bilan');}} onIndependantes={rien} onDepasse={(_,t)=>setTrop(t)}/>
  {trop?<FeuilleSuivi titre="C’est la vraie dépense ?" testID="f4-rappro-trop" onClose={()=>setTrop(0)}><View style={{gap:10,marginBottom:10}}>
   <Text style={{color:Colors.inkSoft,fontSize:15,lineHeight:22}}>La liste fait {nombre(trop)}, l’écart saisi était de {nombre(Math.abs(ecart))}.</Text>
   {ancien?null:<OptionCorrection label="Corriger mon solde" detail={'Écart '+nombre(trop)+' · nouveau solde '+nombre(vrai)+' au lieu de '+nombre(nouveau)} icone="valider" onPress={corriger}/>}
   <OptionCorrection label="Revoir la liste" detail="Modifier ou supprimer une ligne." icone="calcul" onPress={()=>setTrop(0)}/>
  </View></FeuilleSuivi>:null}
 </CadreListe></Modal>;
 const n=vue==='constat'?1:3;
 const barre=<View style={{flexDirection:'row',gap:6}}>{[1,2,3].map(i=><View key={i} style={{flex:1,height:3,borderRadius:2,backgroundColor:i<=n?Colors.accent:Colors.gray300}}/>)}</View>;
 const carte=(titre:string,montant:number,pastille?:React.ReactNode)=><View style={[mc.carte,{overflow:'hidden',paddingVertical:16}]}><ExpenseSurface/><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:30}}><Text style={{color:Colors.inkSoft,fontSize:14}}>{titre}</Text>{pastille}</View><Text style={{color:Colors.ink,fontSize:38,lineHeight:48,fontWeight:'700',marginTop:6}}>{nombre(montant)} <Text style={{fontSize:15,color:Colors.inkSoft}}>FCFA</Text></Text></View>;
 const radio=(k:'solde'|'ecart',titre:string,aide:string)=>{const oui=mode===k;return <TouchableOpacity accessibilityRole="radio" accessibilityState={{checked:oui}} aria-checked={oui} accessibilityLabel={titre} onPress={()=>changer(()=>{setMode(k);setTexte('');})} style={{flexDirection:'row',gap:12,alignItems:'center',padding:13,borderRadius:15,borderWidth:1,borderColor:oui?Colors.accent:Colors.hairline,backgroundColor:oui?'#f1c77718':Colors.darkSoft}}><View style={{width:19,height:19,borderRadius:10,borderWidth:1.5,borderColor:oui?Colors.accent:Colors.inkMuted,alignItems:'center',justifyContent:'center'}}>{oui?<View style={{width:9,height:9,borderRadius:5,backgroundColor:Colors.accent}}/>:null}</View><View style={{flex:1}}><Text style={{color:Colors.ink,fontSize:15.5,fontWeight:'700'}}>{titre}</Text><Text style={{color:Colors.inkSoft,fontSize:13,marginTop:2}}>{aide}</Text></View></TouchableOpacity>;};
 const rang=(label:string,valeur:string,ton?:string)=><View style={{flexDirection:'row',justifyContent:'space-between',gap:10,paddingHorizontal:2}}><Text style={{color:Colors.inkSoft,fontSize:15}}>{label}</Text><Text style={{color:ton||Colors.ink,fontSize:18,fontWeight:'700'}}>{valeur}</Text></View>;
 const segment=(v:boolean,label:string)=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} aria-pressed={moins===v} onPress={()=>changer(()=>setMoins(v))} style={{flex:1,minHeight:40,borderRadius:11,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:moins===v?Colors.accent:Colors.hairline,backgroundColor:moins===v?'#f1c77718':'transparent'}}><Text style={{color:moins===v?Colors.accent:Colors.inkSoft,fontWeight:'600'}}>{label}</Text></TouchableOpacity>;
 const pied=vue==='constat'?<ActionCorrection label={valide&&ecart===0?'Terminer la vérification':'Commencer la justification'} icone="fleche" disabled={!valide} onPress={commencer}/>
  :vue==='bilan'?<ActionCorrection label={ancien?'Confirmer la justification':'Confirmer le nouveau solde'} icone="valider" onPress={confirmer}/>:<ActionCorrection label="Terminer" icone="valider" onPress={onClose}/>;
 return <><ModaleCorrection visible titre={vue==='fait'?'C’est vérifié':'Rapprochement du solde'} sousTitre={vue==='constat'?'Étape 1 sur 3 · Actualiser':vue==='bilan'?'Étape 3 sur 3 · Bilan':''} icone="calcul" etape={'unique-'+vue} onClose={onClose} onRetour={vue==='bilan'?()=>setVue('liste'):undefined} pied={pied}>
  {vue!=='fait'?barre:null}
  {erreur?<Text style={{color:Colors.negative,fontSize:15,lineHeight:22}}>{erreur}</Text>:null}
  {vue==='constat'?<>
   {carte(compte&&comptes.length>1?compte.nom:'Solde enregistré',enregistre,comptes.length>1?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Changer de compte" onPress={()=>setChoix(true)} style={{paddingHorizontal:13,minHeight:32,borderRadius:16,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,justifyContent:'center'}}><Text style={{color:Colors.accent,fontWeight:'700',fontSize:13}}>Changer ⌄</Text></TouchableOpacity>:undefined)}
   <Text style={{color:Colors.ink,fontSize:17,fontWeight:'700'}}>Que connaissez-vous ?</Text>
   {radio('solde','Je connais mon nouveau solde','F4 calcule la différence.')}
   {radio('ecart','Je connais l’écart à expliquer','Je saisis le montant en moins ou en plus.')}
   {mode==='ecart'?<View style={{flexDirection:'row',gap:8}}>{segment(true,'Il manque')}{segment(false,'Un excédent')}</View>:null}
   <View><Text style={{color:Colors.inkSoft,fontSize:14,marginBottom:6}}>{mode==='solde'?'Nouveau solde constaté':'Montant de l’écart'}</Text><View style={[{flexDirection:'row',alignItems:'center',borderWidth:1.5,borderColor:Colors.hairline,borderRadius:19,backgroundColor:Colors.darkSoft,paddingHorizontal:15,minHeight:66},actif&&{borderColor:Colors.accent,boxShadow:'0 0 0 4px rgba(241,199,119,0.16)'} as any]}><TextInput onFocus={()=>setActif(true)} onBlur={()=>setActif(false)} accessibilityLabel={mode==='solde'?'Nouveau solde constaté':'Montant de l’écart'} value={texte} onChangeText={t=>changer(()=>setTexte(t))} keyboardType="decimal-pad" placeholder="Saisir le montant" placeholderTextColor={Colors.gray400} style={{flex:1,minWidth:0,minHeight:62,color:Colors.ink,fontSize:22,fontWeight:'700'}}/><Text style={{color:Colors.inkSoft}}>FCFA</Text></View></View>
   {!valide?null:ecart===0?<Text style={{color:Colors.positive,fontSize:15}}>Solde conforme. Aucun écart.</Text>:mode==='solde'?rang('Écart à justifier',signe(ecart)+' FCFA',ecart<0?Colors.negative:Colors.positive):rang('Nouveau solde',nombre(nouveau)+' FCFA')}
  </>:vue==='bilan'?<>
   {carte(ancien?compte?.nom||'Solde':'Nouveau solde',nouveau)}
   {rang(entrees?'Excédent constaté':'Manque constaté',signe(ecart)+' FCFA',ecart<0?Colors.negative:Colors.positive)}
   {rang('Justifié',nombre(justifie)+' FCFA',Colors.positive)}
   {reste?rang('À justifier plus tard',nombre(reste)+' FCFA',Colors.caution):null}
   {lignes.length?<OptionCorrection label={lignes.length+(lignes.length>1?' lignes':' ligne')+' dans la liste'} detail={lignes.map(l=>l.libelle).join(' · ')} icone="calcul" onPress={()=>setVue('liste')}/>:null}
  </>:<>{carte(compte&&comptes.length>1?compte.nom:'Solde',ecart?nouveau:enregistre)}<Text style={{color:Colors.inkSoft,fontSize:14}}>{ecart===0?'Le solde de F4 correspond au vôtre.':reste?nombre(reste)+' FCFA restent à justifier. F4 les garde en mémoire.':'Tout l’écart est expliqué.'}</Text></>}
 </ModaleCorrection>
 {choix?<FeuilleSuivi titre="Quel compte ?" testID="f4-rappro-comptes" onClose={()=>setChoix(false)}><View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:10}}>{comptes.map(c=>{const oui=c.id===compteId;return <TouchableOpacity key={c.id} accessibilityRole="button" accessibilityLabel={c.nom} aria-pressed={oui} onPress={()=>{setChoix(false);changer(()=>{setCompteId(c.id);setTexte('');});}} style={{width:'48%',flexGrow:1,padding:12,borderRadius:14,borderWidth:1,borderColor:oui?Colors.accent:Colors.hairline,backgroundColor:Colors.darkSoft}}><Text numberOfLines={1} style={{color:Colors.ink,fontWeight:'700'}}>{c.nom}</Text><Text style={{color:Colors.inkSoft,fontSize:13,marginTop:3}}>{formatMontant(c.solde)}</Text></TouchableOpacity>;})}</View></FeuilleSuivi>:null}
 </>;
}
