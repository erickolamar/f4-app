import React,{useState} from 'react';
import {Text,TextInput,TouchableOpacity,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {jourISO} from '../programmes/finance';
import {pretsEnCours} from '../domain/motifPret';
import ModaleCorrection,{mc,OptionCorrection} from './ModaleCorrection';
import {ExpenseSurface} from '../shared/ExpenseList';
import FeuilleSuivi from './FeuilleSuivi';

import {courseOuverte,estMonnaie,SUITE_MONNAIE} from '../domain/course';
const lire=(t:string)=>{const v=t.replace(/[\s\u202f]/g,'').replace(',','.');return v&&Number.isFinite(Number(v))?Number(v):0;};

/** Tout ce que d’autres doivent vous rendre, au même endroit. */
export default function OnMeDoit({onClose}:{onClose:()=>void}){
 const s:any=useAppStore(),[choisi,setChoisi]=useState<string>(),[partie,setPartie]=useState(''),[cout,setCout]=useState(''),[vue,setVue]=useState<'choix'|'partie'|'cout'>('choix'),[message,setMessage]=useState('');
 const source=(id:string)=>s.validations.find((v:any)=>v.id===id.replace(SUITE_MONNAIE,'')),objet=(id:string)=>source(id)?.libelle||'Course',remisLe=(id:string)=>{const d=source(id)?.date;return d?'Remis le '+formaterDate(d):'Sans date';};
 const liste=pretsEnCours(s).map(p=>({...p}));
 const total=liste.reduce((n,p)=>n+p.reste,0),x=liste.find(p=>p.entree.id===choisi),noms=new Set(liste.map(p=>p.nom)).size;
 const fermer=()=>{setChoisi(undefined);setVue('choix');setPartie('');setCout('');};
 const rendu=(montant:number)=>{if(!x||!(montant>0)||montant>x.reste)return;try{s.executerFinanciers([{id:'retour-'+Date.now(),type:'encaisser',libelle:'Remboursement de '+x.nom,montant,dateISO:jourISO(),entreeId:x.entree.id,occurrenceISO:x.dateISO||jourISO(),soldeOccurrence:false}]);setMessage(formatMontant(montant)+' reçus de '+x.nom+'. Votre solde est à jour.');fermer();}catch(e:any){setMessage(e.message);fermer();}};
 const c=x?courseOuverte(s,x.nom):undefined,course=!!x&&!!c&&c.pret.entree.id===x.entree.id;
 const agir=(f:()=>void,texte:string)=>{try{f();setMessage(texte);}catch(e:any){setMessage(e.message);}fermer();};
 const champ=(label:string,v:string,f:(t:string)=>void)=><View style={{gap:6}}><Text style={{color:Colors.inkSoft,fontSize:14}}>{label}</Text><View style={{flexDirection:'row',alignItems:'center',minHeight:66,borderRadius:19,borderWidth:1.5,borderColor:Colors.accent,boxShadow:'0 0 0 4px rgba(241,199,119,0.16)',backgroundColor:Colors.darkSoft,paddingHorizontal:15} as any}><TextInput autoFocus accessibilityLabel={label} value={v} onChangeText={f} keyboardType="decimal-pad" style={{flex:1,minWidth:0,height:62,fontSize:22,fontWeight:'700',color:Colors.ink,outlineStyle:'none'} as any}/><Text style={{color:Colors.inkSoft}}>FCFA</Text></View></View>;
 return <><ModaleCorrection visible titre="On me doit" sousTitre={liste.length?noms+(noms>1?' personnes':' personne'):''} icone="revenu" etape="doit" onClose={onClose} pied={null}>
  <View style={[mc.carte,{overflow:'hidden',paddingVertical:16}]}><ExpenseSurface/><Text style={{color:Colors.inkSoft,fontSize:14}}>À récupérer</Text><Text style={{color:Colors.ink,fontSize:38,lineHeight:48,fontWeight:'700'}}>{formatMontant(total).replace(/\s*FCFA$/,'')} <Text style={{fontSize:15,color:Colors.inkSoft}}>FCFA</Text></Text></View>
  {message?<Text accessibilityRole="alert" style={{color:Colors.positive,fontSize:14}}>{message}</Text>:null}
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:9}}>{liste.map(p=><TouchableOpacity key={p.entree.id} accessibilityRole="button" accessibilityLabel={p.nom+', '+formatMontant(p.reste)} onPress={()=>{setMessage('');setChoisi(p.entree.id);}} style={{width:'47%',flexGrow:1,padding:13,borderRadius:17,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,gap:5}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}><View style={{width:30,height:30,borderRadius:15,backgroundColor:'#f1c77722',alignItems:'center',justifyContent:'center'}}><Text style={{color:Colors.accent,fontWeight:'700'}}>{p.nom[0].toUpperCase()}</Text></View><Text numberOfLines={1} style={{flex:1,color:Colors.ink,fontSize:15,fontWeight:'700'}}>{p.nom}</Text></View>
    <Text style={{color:Colors.accent,fontSize:21,fontWeight:'700'}}>{formatMontant(p.reste).replace(/\s*FCFA$/,'')}</Text>
    <Text numberOfLines={1} style={{color:Colors.inkSoft,fontSize:12.5}}>{estMonnaie(p.entree.pret!.operationId)?'Monnaie · '+objet(p.entree.pret!.operationId):'Prêt'}</Text>
    <Text numberOfLines={1} style={{color:Colors.inkMuted,fontSize:12.5}}>{p.entree.periode==='Ponctuel'&&p.dateISO?'Prévu le '+formaterDate(p.dateISO):remisLe(p.entree.pret!.operationId)}</Text>
   </TouchableOpacity>)}</View>
  {!liste.length?<Text style={{color:Colors.inkSoft,fontSize:15,textAlign:'center'}}>Personne ne vous doit d’argent.</Text>:null}
 </ModaleCorrection>
 {x?<FeuilleSuivi titre={x.nom+' · '+formatMontant(x.reste)} testID="f4-doit-actions" onClose={fermer}><View style={{gap:10,marginBottom:10}}>
  {vue==='choix'?<><OptionCorrection label={'Tout reçu : '+formatMontant(x.reste)} detail="La ligne est soldée." icone="valider" onPress={()=>rendu(x.reste)}/>
   <OptionCorrection label="Une partie seulement" detail="Le reste demeure dû." icone="revenu" onPress={()=>setVue('partie')}/>
   {course?<OptionCorrection label="Le coût a changé" detail="F4 recalcule le reste à rendre." icone="calcul" onPress={()=>setVue('cout')}/>:null}
   <OptionCorrection label="Je ne le reverrai pas" detail="Compté comme une dépense." icone="depense" onPress={()=>agir(()=>s.abandonnerPret({id:'abandon-'+Date.now(),entreeId:x.entree.id}),'Compté comme dépense.')}/></>
  :vue==='partie'?<>{champ('Montant reçu',partie,setPartie)}<OptionCorrection label="Valider" detail={lire(partie)>x.reste?'Plus que ce qui est dû.':lire(partie)>0?'Reste ensuite '+formatMontant(x.reste-lire(partie)):'Saisissez le montant.'} icone="valider" onPress={()=>rendu(lire(partie))}/></>
  :<>{champ('Coût réel',cout,setCout)}<OptionCorrection label="Valider" detail={!c?'':!lire(cout)?'Vous aviez remis '+formatMontant(c.remis)+'.':lire(cout)<=c.remis?'Reste à rendre : '+formatMontant(c.remis-lire(cout)):'C’est vous qui devez '+formatMontant(lire(cout)-c.remis)+'.'} icone="valider" onPress={()=>{if(c&&lire(cout))agir(()=>s.reglerCourse({id:'course-'+Date.now(),nom:c.nom,cout:lire(cout),rendu:0}),'Coût de la course corrigé.');}}/></>}
 </View></FeuilleSuivi>:null}</>;
}
