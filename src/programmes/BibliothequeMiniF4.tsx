import React,{useState} from 'react';
import {View,Text,ScrollView,TouchableOpacity} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import JyoHeader from '../jyo/JyoHeader';
import {formatMontant} from '../utils/finance';
import {Action,Carte,Champ,Choix,Message,u} from './ui';
import DateProgramme from './DateProgramme';
import {diagnosticProgramme} from './projection';
import {exporterDonnees} from './export';
import {dateValide,jourISO} from './finance';
import type {BrouillonProgramme} from './navigation';
import type {SourceProgramme} from './types';
const uid=()=> 'projet-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
export default function BibliothequeMiniF4({onClose,onOuvrir,initial,onCree}:{onClose:()=>void;onOuvrir:(id:string)=>void;initial?:BrouillonProgramme;onCree:(id:string)=>void}) {
 const root=useAppStore(),[creation,setCreation]=useState(!!initial),[filtre,setFiltre]=useState<'tous'|'lie'|'independant'|'termines'>('tous'),[erreur,setErreur]=useState('');
 const [nom,setNom]=useState(initial?.titre||''),[budget,setBudget]=useState(String(initial?.budget||'')),[debut,setDebut]=useState(jourISO()),[fin,setFin]=useState(initial?.dateISO&&initial.dateISO>=jourISO()?initial.dateISO:''),[source,setSource]=useState<SourceProgramme|undefined>(initial?.source),[lie,setLie]=useState(!!initial?.source);
 const commencer=()=>{const id=uid();try{root.executerProgramme({id:id+'-creation',programmeId:id,type:'creer',titre:nom,budget:Number(budget.replace(/\s/g,'')),debutISO:debut,finISO:fin,mode:'transfert',interfaceF4:true,source:lie&&source?{...source,dateISO:source.dateISO||fin}:undefined});onCree(id);}catch(e){setErreur((e as Error).message);}};
 const choisir=(type:SourceProgramme['type'],item:any)=>{setSource({type,id:item.id,dateISO:(item.dateSpecifique||item.datePrevue||item.datePrevueRemb||jourISO()).slice(0,10)});setNom(item.libelle);setBudget(String(item.montant));};
 const projets=root.programmes.items.filter(p=>filtre==='termines'?p.statut==='termine':p.statut!=='termine'&&(filtre==='tous'||(filtre==='lie'?!!p.source:!p.source)));
 return <View style={u.racine} nativeID="f4-programmes"><JyoHeader onLogo={onClose} onSettings={onClose}/><View style={u.entete}><TouchableOpacity accessibilityRole="button" onPress={creation?()=>setCreation(false):onClose} style={u.retour}><Text style={u.meta}>{creation?'‹ Mes programmes':'‹ Mon F4'}</Text></TouchableOpacity><Text style={u.titre}>{creation?'Créer une Mini-F4':'Mes programmes'}</Text></View>
  <ScrollView contentContainerStyle={[u.contenu,u.large]} keyboardShouldPersistTaps="handled">
   {creation?<><View style={u.wrap}><Choix label="Indépendant" actif={!lie} onPress={()=>{setLie(false);setSource(undefined);}}/><Choix label="Lié à mon F4" actif={lie} onPress={()=>setLie(true)}/></View><Text style={u.meta}>{lie?'Une ligne de F4 finance ce projet. Les sommes déjà payées seront reprises dans son solde.':'Un espace de suivi autonome. Ses dépenses et entrées restent séparées de votre F4 personnel.'}</Text>
    {lie&&!source&&<Carte><Text style={u.section}>Choisir la ligne dans F4</Text>{(['charge','engagement','besoin'] as const).map(type=><View key={type}>{(type==='charge'?root.charges:type==='engagement'?root.engagements:root.besoins).filter(x=>!root.programmes.items.some(p=>p.source?.id===x.id&&p.source.type===type)).map(x=><Choix key={x.id} label={x.libelle+' · '+formatMontant(x.montant)} actif={false} onPress={()=>choisir(type,x)}/>)}</View>)}<Text style={u.petit}>Vous pouvez aussi partir directement d’une ligne dans la consultation F4.</Text></Carte>}
    {source&&<Carte><Text style={u.meta}>Ligne liée · {nom}</Text></Carte>}
    <Champ label="Nom du projet" value={nom} onChange={setNom} placeholder="Mission"/><Champ label="Enveloppe du projet (FCFA)" value={budget} onChange={setBudget} clavier="decimal-pad" placeholder="50000"/><DateProgramme label="Début du projet" value={debut} onChange={setDebut}/><DateProgramme label="Fin du projet" value={fin} onChange={setFin}/><Action label="Commencer la consultation" disabled={lie&&!source} onPress={commencer}/><Text style={u.petit}>Vous retrouverez les charges, engagements et besoins, puis les entrées financières, le diagnostic et les ajustements de F4.</Text>
   </>:<><View style={u.wrap}>{([['tous','Tous'],['lie','Liés à mon F4'],['independant','Indépendants'],['termines','Terminés']] as const).map(([cle,label])=><Choix key={cle} label={label} actif={filtre===cle} onPress={()=>setFiltre(cle)}/>)}</View>
    {projets.length===0?<Carte><Text style={u.section}>Un projet, votre suivi F4</Text><Text style={u.meta}>Créez une Mini-F4 indépendante ou ouvrez un besoin de votre F4 pour le suivre en détail.</Text></Carte>:projets.map(p=>{const d=diagnosticProgramme(root.programmes,p,root.soldeActuel,undefined,root),ratio=p.budget>0?d.depense/p.budget:0,couleur=d.dateRisque||d.depassement?Colors.negative:d.complet?Colors.positive:Colors.caution;return <TouchableOpacity key={p.id} accessibilityRole="button" accessibilityLabel={'Ouvrir '+p.titre} onPress={()=>onOuvrir(p.id)}><Carte><View style={u.ligne}><View style={{flex:1}}><Text style={u.section}>{p.titre}</Text><Text style={u.petit}>{p.source?'Lié à mon F4':'Indépendant'} · {p.statut==='termine'?'Terminé':p.finISO}</Text></View><Text style={{color:couleur,fontSize:24}}>›</Text></View><Text style={[u.texte,{color:couleur}]}>{p.statut==='termine'?'Projet clôturé':d.verdict}</Text><View style={u.ligne}><Text style={u.meta}>Dépensé {formatMontant(d.depense)}</Text><Text style={u.meta}>{Math.round(ratio*100)} % de l’enveloppe</Text></View><View accessibilityLabel={'Enveloppe consommée à '+Math.round(ratio*100)+' pour cent'} style={{height:6,borderRadius:3,backgroundColor:Colors.hairline,overflow:'hidden'}}><View style={{height:6,width:(Math.min(1,ratio)*100)+'%' as any,backgroundColor:couleur}}/></View><View style={u.wrap}><View style={{flex:1}}><Text style={u.petit}>Disponible</Text><Text style={u.texte}>{formatMontant(d.fonds)}</Text></View><View style={{flex:1}}><Text style={u.petit}>ISF</Text><Text style={u.texte}>{d.isf===null?'À financer':d.isf.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %'}</Text></View></View>{d.dateRisque&&<Text style={[u.meta,{color:Colors.negative}]}>Difficulté prévue : {d.dateRisque}</Text>}</Carte></TouchableOpacity>;})}
    <Action secondaire label="Exporter ma sauvegarde F4" onPress={()=>exporterDonnees(useAppStore.getState(),'sauvegarde-f4-'+jourISO()).catch(e=>setErreur(e.message))}/>
    <Action label="Créer une Mini-F4" onPress={()=>{setCreation(true);setErreur('');}}/>
   </>}
   {erreur?<Message texte={erreur} erreur/>:null}
  </ScrollView>
 </View>;
}
