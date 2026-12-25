/** Ajuster : la semaine couverte, trois gestes, et « Passer en budget » (maquette 5 validée). */
import React,{useMemo,useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import FeuilleGuidee from './FeuilleGuidee';
import {Champ,Choix,Action,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import DateProgramme from '../programmes/DateProgramme';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import {calculerResultats} from '../domain/resultats';
import {depensesEligiblesBudget,habituelSurPeriode,preparerBudgetTemporaire,type DemandeBudget} from '../domain/passerEnBudget';
import {dateLocale,jourISO} from '../programmes/finance';

const plus=(iso:string,n:number)=>{const d=dateLocale(iso);d.setDate(d.getDate()+n);return jourISO(d);};
const f=(n:number)=>(n<0?'− ':'')+Math.round(Math.abs(n)).toLocaleString('fr-FR');
const court=(iso:string)=>dateLocale(iso).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const bref=(n:number)=>Math.abs(n)<10000?f(n):(n<0?'−':'')+(Math.abs(n)/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' k';
const nombre=(s:string)=>Number(s.replace(/\D/g,''))||0;
type Periode='semaine'|'mois'|'suivant'|'autre';

/** Semaine en cours ; à partir du vendredi, la semaine qui vient. */
function semaineUtile(auj:string){const j=(dateLocale(auj).getDay()+6)%7,lundi=j>=4?plus(auj,7-j):auj;return {debut:lundi,fin:plus(lundi,6-((dateLocale(lundi).getDay()+6)%7))};}

export default function AjusterChoix({onClose,onComme,vueInitiale='liste'}:{onClose:()=>void;onComme:()=>void;vueInitiale?:'liste'|'budget'}){
 const s=useAppStore(),auj=jourISO(),sem=useMemo(()=>semaineUtile(auj),[auj]);
 const eligibles=useMemo(()=>depensesEligiblesBudget(s,auj),[s.charges,s.journal,auj]);
 const [vue,setVue]=useState<'liste'|'budget'>(vueInitiale),[id,setId]=useState(''),[per,setPer]=useState<Periode>('semaine');
 const [du,setDu]=useState(sem.debut),[au,setAu]=useState(sem.fin),[saisi,setSaisi]=useState<number>(),[suivi,setSuivi]=useState<DemandeBudget['suivi']>('libre');
 const [fait,setFait]=useState<DemandeBudget&{libelle:string;habituel:number}>(),[erreur,setErreur]=useState('');
 const charge=eligibles.find(c=>c.id===id)||eligibles[0];
 const finMois=(iso:string)=>{const d=dateLocale(iso);return jourISO(new Date(d.getFullYear(),d.getMonth()+1,0));};
 const moisSuivant=plus(finMois(auj),1);
 const nomMois=(iso:string)=>{const m=dateLocale(iso).toLocaleDateString('fr-FR',{month:'long'});return m[0].toUpperCase()+m.slice(1);};
 const bornes:[string,string]=per==='semaine'?[sem.debut,sem.fin]:per==='mois'?[sem.debut<=finMois(auj)?sem.debut:auj,finMois(auj)]:per==='suivant'?[moisSuivant,finMois(moisSuivant)]:[du,au];
 const hab=charge?habituelSurPeriode(charge,bornes[0],bornes[1]):{total:0,jours:0};
 const budget=saisi??Math.floor(hab.total*.8/500)*500,gain=hab.total-budget,valide=!!charge&&hab.jours>0&&budget>0&&gain>0;
 const demande:DemandeBudget={chargeId:charge?.id||'',debutISO:bornes[0],finISO:bornes[1],montant:budget,suivi};
 const serie=(racine:typeof s)=>{try{return calculerResultats(racine,sem.fin,auj).diagnostic.serie.map(j=>({iso:jourISO(j.date),v:j.solde})).filter(j=>j.iso>=sem.debut&&j.iso<=sem.fin);}catch{return [];}};
 const avant=useMemo(()=>serie(s),[s.charges,s.journal,s.soldeActuel,s.validations]);
 const apres=useMemo(()=>{if(vue!=='budget'||!valide)return avant;try{return serie(preparerBudgetTemporaire(s,demande,auj));}catch{return avant;}},[vue,valide,demande.chargeId,demande.debutISO,demande.finISO,demande.montant,suivi,avant]);
 const difficiles=(l:typeof avant)=>l.filter(j=>j.v<0).length,bas=avant.length?Math.min(...avant.map(j=>j.v)):0;
 const confirmer=()=>{try{s.passerEnBudget(demande);setFait({...demande,libelle:charge!.libelle,habituel:charge!.montant});setVue('liste');setSaisi(undefined);setErreur('');}catch(e){setErreur((e as Error).message);}};
 const annuler=()=>{try{s.annulerPassageEnBudget(fait!.chargeId,fait!.debutISO);setFait(undefined);setErreur('');}catch(e){setErreur((e as Error).message);}};
 const carte={borderWidth:1,borderColor:Colors.hairline,borderRadius:16,backgroundColor:Colors.card,padding:14,gap:8} as const;
 const jours=(l:typeof avant)=><View style={{flexDirection:'row',gap:4}}>{l.map(j=><View key={j.iso} style={{flex:1,alignItems:'center',borderWidth:1,borderColor:j.v<0?Colors.danger:Colors.hairline,borderRadius:9,paddingVertical:6}}><Text style={{fontSize:10,color:Colors.inkMuted}}>{court(j.iso).slice(0,3)} {dateLocale(j.iso).getDate()}</Text><Text numberOfLines={1} style={{fontSize:10,fontWeight:'600',color:j.v<0?Colors.danger:Colors.ink}}>{bref(j.v)}</Text></View>)}</View>;
 const ligne=(a:string,b:string,couleur:string=Colors.ink)=><View style={{flexDirection:'row',justifyContent:'space-between',borderWidth:1,borderColor:Colors.hairline,borderRadius:10,padding:10}}><Text style={u.meta}>{a}</Text><Text style={{color:couleur,fontWeight:'600'}}>{b}</Text></View>;
 const carteChoix=(titre:string,detail:string,onPress:()=>void,or=false)=><TouchableOpacity accessibilityRole="button" onPress={onPress} style={[carte,or&&{borderColor:Colors.accent}]}><Text style={{fontSize:16,fontWeight:'600',color:or?Colors.accent:Colors.ink}}>{titre}</Text><Text style={u.meta}>{detail}</Text></TouchableOpacity>;
 return <FeuilleGuidee visible onClose={onClose} onRetour={vue==='budget'?()=>setVue('liste'):undefined} titre={vue==='budget'?'Passer en budget':'Ajuster'} icone="ajustement" valeur="" unite="" explication="" cleContenu={'ajuster-choix|'+vue} contenuApres={<View style={{gap:12}}>
  {erreur?<Message erreur texte={erreur}/>:null}
  {vue==='liste'?<>
   {avant.length?<View style={carte}><Text style={u.meta}>SEMAINE DU {court(sem.debut).toUpperCase()} AU {court(sem.fin).toUpperCase()}</Text><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline'}}><Text style={{fontSize:26,fontWeight:'700',color:bas<0?Colors.danger:Colors.success}}>{bas<0?'Manque '+f(-bas):'Couverte'}</Text><Text style={u.meta}>{difficiles(avant)?difficiles(avant)+(difficiles(avant)>1?' jours difficiles':' jour difficile'):'aucun jour difficile'}</Text></View>{jours(avant)}<Text style={u.meta}>Solde prévu chaque soir.</Text></View>:null}
   {fait?<View style={[carte,{borderColor:Colors.success}]}><Text style={u.texte}>✓ {fait.libelle} en budget {f(fait.montant)}</Text><Text style={u.meta}>Du {court(fait.debutISO)} au {court(fait.finISO)} · suivi {fait.suivi}. Retour aux {f(fait.habituel)} le {court(plus(fait.finISO,1)).replace(/\.$/,'')}.</Text><LienFiche label="Annuler cet ajustement" onPress={annuler}/></View>:null}
   <Text style={u.meta}>QUE VOULEZ-VOUS FAIRE ?</Text>
   {carteChoix('Réduire une dépense','Choisir le poste et le montant',onComme)}
   {carteChoix('Décaler une dépense','Choisir une autre date',onComme)}
   {charge?carteChoix('Passer en budget','Fixer une enveloppe pour une période, comme « '+charge.libelle+' »',()=>{setFait(undefined);setVue('budget');},true):null}
  </>:charge?<>
   {eligibles.length>1?<View style={u.wrap}>{eligibles.map(c=><Choix key={c.id} label={c.libelle} actif={c.id===charge.id} onPress={()=>{setId(c.id);setSaisi(undefined);}}/>)}</View>:<Text style={u.section}>{charge.libelle}</Text>}
   <Text style={u.meta}>Période</Text>
   <View style={u.wrap}>{([['semaine','Cette semaine'],['mois','Jusqu’au '+dateLocale(finMois(auj)).getDate()],['suivant',nomMois(moisSuivant)],['autre','Autre']] as const).map(([v,l])=><Choix key={v} label={l} actif={per===v} onPress={()=>{setPer(v);setSaisi(undefined);}}/>)}</View>
   {per==='autre'?<><DateProgramme label="Du" value={du} minISO={auj} onChange={v=>{setDu(v);setSaisi(undefined);}}/><DateProgramme label="Au" value={au} minISO={du} onChange={v=>{setAu(v);setSaisi(undefined);}}/></>:null}
   {ligne('Habituel · '+hab.jours+' jours',f(hab.total))}
   <Champ label="Budget (FCFA)" value={String(budget||'')} onChange={v=>setSaisi(nombre(v))} clavier="number-pad"/>
   <View style={{flexDirection:'row',gap:8}}><View style={{flex:1}}><Action secondaire label="− 500" onPress={()=>setSaisi(Math.max(0,budget-500))}/></View><View style={{flex:1}}><Action secondaire label="+ 500" onPress={()=>setSaisi(budget+500)}/></View></View>
   {ligne('Soit par jour, environ',f(hab.jours?budget/hab.jours:0))}
   {ligne('Gain',(gain>0?'+ ':'')+f(gain),gain>0?Colors.success:Colors.danger)}
   <Text style={u.meta}>Suivi</Text>
   <View style={u.wrap}><Choix label="Libre" actif={suivi==='libre'} onPress={()=>setSuivi('libre')}/><Choix label="Rigoureux" actif={suivi==='rigoureux'} onPress={()=>setSuivi('rigoureux')}/></View>
   {apres.length?<><Text style={u.meta}>Cette semaine, après</Text>{jours(apres)}<Text style={u.meta}>Jours difficiles : {difficiles(avant)} → {difficiles(apres)}</Text></>:null}
   {valide?<Action label="Confirmer" onPress={confirmer}/>:<Text style={u.meta}>Choisissez un montant inférieur à l’habituel.</Text>}
   <LienFiche label="Abandonner" onPress={()=>setVue('liste')}/>
  </>:null}
 </View>}/>;
}
