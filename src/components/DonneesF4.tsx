import React,{useState} from 'react';
import {Platform,Text,View} from 'react-native';
import {createStore} from 'zustand/vanilla';
import {initialiserF4,useAppStore,type AppStore} from '../store/useAppStore';
import {creerSauvegarde,lireSauvegarde,donneesRestaurees} from '../domain/sauvegarde';
import {exporterDonnees} from '../programmes/export';
import {jourISO} from '../programmes/finance';
import {PARTIES_F4,contenuPartie,reinitialiserPartie,type PartieF4} from '../domain/reinitialisation';
import ModaleCorrection,{ActionCorrection,OptionCorrection,mc} from './ModaleCorrection';
import {Choix,Message,u} from '../programmes/ui';

/** Le téléchargement et la lecture de contrôle précèdent toute remise à zéro. */
export default function DonneesF4({onClose}:{onClose:()=>void}){
 const [etape,setEtape]=useState<'accueil'|'sauvegarde'|'restaurer'|'zero'|'parties'|'partie'>('accueil'),[partie,setPartie]=useState<PartieF4>('depenses'),[copie,setCopie]=useState(false),[importe,setImporte]=useState<Record<string,any>>(),[preuve,setPreuve]=useState<string>(),[erreur,setErreur]=useState(''),[occupe,setOccupe]=useState(false),[accord,setAccord]=useState(false);
 const courant=()=>useAppStore.getState(),empreinte=()=>JSON.stringify(courant());
 const lireFichier=()=>new Promise<string>((resolve,reject)=>{if(Platform.OS!=='web'){reject(Error('Ouvrez F4 dans votre navigateur pour sélectionner un fichier de sauvegarde.'));return;}const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const f=input.files?.[0];if(!f){resolve('');return;}if(f.size>50*1024*1024)throw Error('Le fichier dépasse 50 Mo.');resolve(await f.text());}catch(e){reject(e);}};input.oncancel=()=>resolve('');input.click();});
 const exporter=async()=>{setOccupe(true);setErreur('');try{await exporterDonnees(creerSauvegarde(courant()),'sauvegarde-f4-'+jourISO());setEtape('sauvegarde');setPreuve(undefined);}catch(e){setErreur((e as Error).message);}finally{setOccupe(false);}};
 const verifier=async(restauration=false)=>{setOccupe(true);setErreur('');try{const texte=await lireFichier();if(!texte)return;const v=lireSauvegarde(texte);if(restauration){setImporte(v);setAccord(false);setEtape('restaurer');}else{if(JSON.stringify(v)!==empreinte())throw Error('Ce fichier ne correspond pas aux données actuelles. Exportez une nouvelle sauvegarde.');setPreuve(empreinte());setAccord(false);setEtape('zero');}}catch(e){setErreur((e as Error).message);}finally{setOccupe(false);}};
 const garderCopie=async()=>{setOccupe(true);setErreur('');try{await exporterDonnees(creerSauvegarde(courant()),'sauvegarde-f4-'+jourISO());setCopie(true);}catch(e){setErreur((e as Error).message);}finally{setOccupe(false);}};
 const appliquer=async(zero=false,partielle?:PartieF4)=>{setOccupe(true);setErreur('');const avant=empreinte();let remplace=false;try{
  if(!accord)throw Error('Confirmez le remplacement des données actives.');
  if(zero&&preuve!==avant)throw Error('Les données ont changé. Recommencez la sauvegarde de contrôle.');
  const defaut=createStore<AppStore>()(initialiserF4).getState();
  const actuel=JSON.parse(avant);
  const donnees=donneesRestaurees(defaut,partielle?lireSauvegarde(JSON.stringify({...actuel,...reinitialiserPartie(actuel,partielle)})):zero?{}:lireSauvegarde(JSON.stringify(importe)));
  // Une copie locale de secours est conservée avant le remplacement, indépendamment du fichier exporté.
  await useAppStore.persist.getOptions().storage!.setItem('miniF4-before-user-restart-v1',{state:JSON.parse(avant),version:0});
  if(empreinte()!==avant)throw Error('Une opération vient de changer vos données. Reprenez la vérification.');
  remplace=true;await useAppStore.setState(donnees);
  await useAppStore.persist.getOptions().storage!.setItem('miniF4-storage-v2',{state:courant(),version:0});
  // Relire le stockage garantit que le prochain lancement retrouve bien le nouvel état.
  const lu=await useAppStore.persist.getOptions().storage!.getItem('miniF4-storage-v2');
  if(JSON.stringify(lu?.state)!==JSON.stringify(courant()))throw Error('L’enregistrement n’a pas pu être confirmé. Les données précédentes ont été remises en place.');
  if(Platform.OS==='web')window.location.reload();else onClose();
 }catch(e){if(remplace){try{await useAppStore.setState(JSON.parse(avant));}catch{/* La copie en mémoire et le fichier vérifié restent disponibles même si le stockage refuse l’écriture. */}}
  setErreur((e as Error).message);setOccupe(false);}};
 return <ModaleCorrection visible compact titre={etape==='parties'?'Réinitialiser mon F4':etape==='partie'?PARTIES_F4.find(p=>p.id===partie)!.label:etape==='zero'?'Recommencer un nouveau F4':etape==='restaurer'?'Restaurer ma sauvegarde':etape==='sauvegarde'?'Conserver ma sauvegarde':'Mes données F4'} sousTitre="Sur cet appareil" icone="fiche" etape={'donnees-'+etape} onClose={onClose} onRetour={etape!=='accueil'?()=>{setEtape(etape==='partie'?'parties':'accueil');setErreur('');}:undefined} pied={etape==='zero'||etape==='restaurer'?<ActionCorrection label={etape==='zero'?'Confirmer mon nouveau départ':'Restaurer ces données'} icone="valider" disabled={!accord||occupe} onPress={()=>appliquer(etape==='zero')}/>:etape==='partie'?<ActionCorrection label="Effacer" icone="valider" disabled={!accord||occupe} onPress={()=>appliquer(false,partie)}/>:null}>
 {erreur?<Message erreur texte={erreur}/>:null}
 {etape==='accueil'?<>
  <OptionCorrection label="Sauvegarder mon F4" detail="Données, Mini F4, opérations et rapports" icone="fiche" onPress={exporter}/>
  <OptionCorrection label="Restaurer une sauvegarde" detail="Vérifier le fichier avant de remplacer les données" icone="historique" onPress={()=>verifier(true)}/>
  <OptionCorrection label="Réinitialiser mon F4" detail="Les entrées, les dépenses, le plan ou tout" icone="ajustement" onPress={()=>setEtape('parties')}/>
 </>:etape==='parties'?<>
  {PARTIES_F4.map(p=><OptionCorrection key={p.id} label={p.label} detail={p.detail} icone="ajustement" onPress={()=>{setPartie(p.id);setAccord(false);setCopie(false);setErreur('');setEtape('partie');}}/>)}
  <OptionCorrection label="Tout" detail="Comme au premier jour, après une sauvegarde vérifiée" icone="ajustement" onPress={exporter}/>
 </>:etape==='partie'?<>
  <View style={mc.carte}><Text style={mc.section}>Ce qui disparaît</Text><Text style={u.texte}>{contenuPartie(courant(),partie).join(' · ')}</Text></View>
  <Text style={u.meta}>Les soldes de vos comptes ne changent pas. Vos Mini F4 ne sont pas touchés.</Text>
  <OptionCorrection label={copie?'Copie proposée au téléchargement':'Sauvegarder une copie d’abord'} detail="Pour pouvoir restaurer ensuite" icone="fiche" onPress={garderCopie}/>
  <Choix label="Je confirme cet effacement" actif={accord} onPress={()=>setAccord(!accord)}/>
 </>:etape==='sauvegarde'?<>
  <View style={mc.carte}><Text style={u.texte}>Le fichier a été proposé au téléchargement. Conservez-le dans un dossier que vous pourrez retrouver.</Text></View>
  <OptionCorrection label="J’ai conservé ma sauvegarde" detail="Revenir à mon F4 sans changement" icone="valider" onPress={onClose}/>
  <OptionCorrection label="Vérifier le fichier et repartir à zéro" detail="Sélectionner la sauvegarde qui vient d’être enregistrée" icone="fiche" onPress={()=>verifier()}/>
 </>:<>
  <View style={mc.carte}><Text style={mc.section}>{etape==='zero'?'Un F4 entièrement vide':'Contenu de la sauvegarde'}</Text><Text style={u.texte}>{etape==='zero'?'Solde, opérations, projets et réglages repartent de zéro. Votre fichier permet de retrouver le F4 précédent.':`${importe?.charges.length} charges · ${importe?.entrees.length} entrées · ${importe?.validations.length} paiements`}</Text></View>
  {etape==='restaurer'?<Text style={u.meta}>Les données du fichier remplaceront les données actuelles, sans fusion. Une copie locale de l’état précédent sera conservée.</Text>:null}
  <Choix label={etape==='zero'?'Je confirme avoir vérifié ma sauvegarde et vouloir recommencer':'Je confirme le remplacement par cette sauvegarde'} actif={accord} onPress={()=>setAccord(!accord)}/>
 </>}
 {occupe?<Text accessibilityLiveRegion="polite" style={u.meta}>Vérification en cours…</Text>:null}
 </ModaleCorrection>;
}
