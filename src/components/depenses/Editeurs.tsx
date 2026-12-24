import React,{useState} from 'react';
import {Text,TextInput,View} from 'react-native';
import type {Charge,PeriodeException,TrancheHebdo} from '../../store/useAppStore';
import DateProgramme from '../../programmes/DateProgramme';
import * as P from '../../domain/parametrageDepense';
import {montantLisible as f} from '../../domain/montants';
import {Bouton,Entier,Lien,Montant,Puce,Puces,st} from './champs';

const SEMAINE=P.ORDRE_SEMAINE;
export const Jours=({choisis,onToggle}:{choisis:number[];onToggle:(j:number)=>void})=><View style={st.rang}>{SEMAINE.map(j=><Puce key={j} texte={P.JOURS_COURTS[j]} actif={choisis.includes(j)} onPress={()=>onToggle(j)}/>)}</View>;
export const DeuxDates=({du,au,onDu,onAu,min}:{du:string;au:string;onDu:(s:string)=>void;onAu:(s:string)=>void;min?:string})=><View style={{flexDirection:'row',gap:8,marginTop:6}}><View style={{flex:1,minWidth:0}}><DateProgramme label="Du" value={du} onChange={onDu} minISO={min}/></View><View style={{flex:1,minWidth:0}}><DateProgramme label="Au" value={au} onChange={onAu}/></View></View>;

/** Lignes d'une fréquence : montant, puis jours, jour du mois ou date. */
function Lignes({type,lignes,onChange,aujourdhui}:{type:P.TypeRythme;lignes:P.LigneFrequence[];onChange:(l:P.LigneFrequence[])=>void;aujourdhui:string}){
 const [note,setNote]=useState('');
 const changer=(i:number,p:Partial<P.LigneFrequence>)=>{setNote('');onChange(lignes.map((l,n)=>n===i?{...l,...p}:l));};
 const basculer=(i:number,j:number)=>{if(type==='semaine')return changer(i,{jours:[j]});const coche=lignes[i].jours.includes(j);onChange(lignes.map((l,n)=>({...l,jours:n===i?(coche?l.jours.filter(x=>x!==j):[...l.jours,j]):coche?l.jours:l.jours.filter(x=>x!==j)})));};
 const ajouter=()=>{const base={...lignes[0]};if(type==='jours')base.jours=P.TOUS_LES_JOURS.filter(j=>!lignes.some(l=>l.jours.includes(j)));else{let q=1;while(lignes.some(l=>l.jour===q))q++;base.jour=q;}onChange([...lignes,base]);};
 return <View>{lignes.map((l,i)=><View key={i} style={{borderBottomWidth:1,borderColor:'#f1c77733',paddingBottom:8}}>
   {lignes.length>1?<Text style={st.titre}>FRÉQUENCE {i+1}</Text>:null}
   <Montant label={type==='jours'?'Montant par jour':'Montant'} valeur={l.montant} onChange={montant=>changer(i,{montant})}/>
   {type==='jours'||type==='semaine'?<><Text style={st.note}>{type==='semaine'?'Quel jour de la semaine ?':'Quels jours ?'}</Text><Jours choisis={l.jours} onToggle={j=>basculer(i,j)}/></>:null}
   {type==='mois'?<Entier label="Le jour du mois" valeur={l.jour} onChange={jour=>{if(lignes.some((x,n)=>n!==i&&x.jour===jour))return setNote('Ce jour du mois a déjà sa fréquence.');changer(i,{jour});}}/>:null}
   {type==='une'?<DateProgramme label="Date" value={l.date} minISO={aujourdhui} onChange={date=>changer(i,{date})}/>:null}
   {lignes.length>1?<Lien texte="Retirer cette fréquence" onPress={()=>onChange(lignes.filter((_,n)=>n!==i))}/>:null}
  </View>)}
  {note?<Text accessibilityRole="alert" style={st.note}>{note}</Text>:null}
  {type==='mois'||type==='jours'&&P.TOUS_LES_JOURS.some(j=>!lignes.some(l=>l.jours.includes(j)))?<Lien texte="+ Ajouter une fréquence" onPress={ajouter}/>:null}
 </View>;
}

export const lignesValides=(type:P.TypeRythme,l:P.LigneFrequence[])=>l.every(x=>x.montant>0&&(type==='jours'||type==='semaine'?x.jours.length>0:type==='mois'?x.jour>=1:true));
export function EditeurFrequence({charge,onChange,aujourdhui}:{charge:Charge;onChange:(c:Charge,ok:boolean)=>void;aujourdhui:string}){
 // Les lignes en cours de saisie restent locales : un montant vide ne doit pas effacer la fréquence.
 const [type,setType]=useState<Exclude<P.TypeRythme,'autre'>>(P.rythme(charge) as Exclude<P.TypeRythme,'autre'>),[lignes,setLignes]=useState(()=>P.lignes(charge,aujourdhui));
 const appliquer=(t:Exclude<P.TypeRythme,'autre'>,l:P.LigneFrequence[])=>{setType(t);setLignes(l);const ok=lignesValides(t,l);onChange(ok?P.avecLignes(charge,t,l,aujourdhui):charge,ok);};
 return <View><Puces valeur={type} choix={[['jours','Jours de la semaine'],['semaine','Chaque semaine'],['mois','Chaque mois'],['une','Une fois']]} onChange={t=>{if(t===type)return;const l=lignes[0];appliquer(t,[{...l,jours:t==='semaine'?[l.jours[0]??1]:P.TOUS_LES_JOURS}]);}}/>
  <Lignes type={type} lignes={lignes} onChange={l=>appliquer(type,l)} aujourdhui={aujourdhui}/></View>;
}

export interface BrouillonRegle{id?:string;type:'exception'|'exclusion';rec:'non'|'semaine'|'mois'|'an';du:string;au:string;jours:number[];j1:number;j2:number;mode:'lignes'|'total';lignes:P.LigneFrequence[];total:number;marge:number;avecMarge:boolean}
export function brouillonRegle(type:'exception'|'exclusion',aujourdhui:string,charge:Charge,existante?:P.RegleDepense):BrouillonRegle{
 const vide:BrouillonRegle={type,rec:'non',du:P.plusJours(aujourdhui,1),au:P.plusJours(aujourdhui,7),jours:[5],j1:1,j2:3,mode:'total',lignes:[{montant:charge.montant,jours:P.TOUS_LES_JOURS,jour:1,date:aujourdhui}],total:0,marge:0,avecMarge:false};
 if(!existante)return vide;
 const r=existante.regle,p=r.recurrence,e=existante.type==='exception'?existante.regle:undefined,an=Number(aujourdhui.slice(0,4));
 const date=(s:string)=>s.length===5?an+'-'+s:s;
 const lignes=e?.tranches.length?P.lignes({id:'r',libelle:'',montant:0,type:'Variable',periode:'Tous les jours',tranchesHebdo:e.tranches},aujourdhui):vide.lignes;
 return{...vide,id:r.id,rec:p?p.type:r.recurrentAnnuel?'an':'non',du:date(r.dateDebut),au:date(r.dateFin),jours:p?.type==='semaine'?p.jours:[5],j1:p?.type==='mois'?p.du:1,j2:p?.type==='mois'?p.au:3,mode:e?.totalPeriode?'total':'lignes',lignes,total:e?.totalPeriode?.montant||0,marge:e?.totalPeriode?.marge||0,avecMarge:!!e?.totalPeriode?.marge};
}
const tranchesDe=(l:P.LigneFrequence[]):TrancheHebdo[]=>P.avecLignes({id:'r',libelle:'',montant:0,type:'Fixe',periode:'Tous les jours'},'jours',l,'2000-01-01').tranchesHebdo||[{id:'jours-0',jours:l[0].jours.length===7?'Tous les jours':l[0].jours.length===5?'Lun-Ven':'Sam-Dim',montant:l[0].montant}];
export function versRegle(b:BrouillonRegle,aujourdhui:string):P.RegleDepense{
 const repete=b.rec==='semaine'||b.rec==='mois';
 const commun={id:b.id||'regle-'+Date.now().toString(36),dateDebut:repete?aujourdhui:b.du,dateFin:repete?aujourdhui:b.au,recurrentAnnuel:b.rec==='an',...(b.rec==='semaine'?{recurrence:{type:'semaine' as const,jours:b.jours}}:b.rec==='mois'?{recurrence:{type:'mois' as const,du:b.j1,au:b.j2}}:{})};
 if(b.type==='exclusion')return{type:'exclusion',regle:commun};
 const regle:PeriodeException=b.mode==='total'?{...commun,tranches:[],totalPeriode:{montant:b.total,...(b.avecMarge&&b.marge?{marge:b.marge}:{})}}:{...commun,tranches:tranchesDe(b.lignes)};
 return{type:'exception',regle};
}
export function EditeurRegle({charge,brouillon:b,onChange,onGarder,onAnnuler,aujourdhui}:{charge:Charge;brouillon:BrouillonRegle;onChange:(b:BrouillonRegle)=>void;onGarder:()=>void;onAnnuler:()=>void;aujourdhui:string}){
 const poser=(p:Partial<BrouillonRegle>)=>onChange({...b,...p});
 const faux=(b.rec==='non'||b.rec==='an')&&b.au<b.du;
 const bon=!faux&&(b.rec!=='semaine'||b.jours.length>0)&&(b.rec!=='mois'||b.j1>=1&&b.j2>=1)&&(b.type==='exclusion'||(b.mode==='total'?b.total>0:lignesValides('jours',b.lignes)));
 const apercu=b.type==='exception'&&b.mode==='total'&&b.total>0&&bon?P.apercuPeriode(charge,versRegle({...b,id:'apercu'},aujourdhui).regle as PeriodeException,aujourdhui):undefined;
 return <View><Puces valeur={b.rec} choix={[['non','Une fois'],['semaine','Chaque semaine'],['mois','Chaque mois'],['an','Chaque année']]} onChange={rec=>poser({rec})}/>
  {b.rec==='semaine'?<Jours choisis={b.jours} onToggle={j=>poser({jours:b.jours.includes(j)?b.jours.filter(x=>x!==j):[...b.jours,j]})}/>:b.rec==='mois'?<><Entier label="Du jour" valeur={b.j1} onChange={j1=>poser({j1})}/><Entier label="Au jour" valeur={b.j2} onChange={j2=>poser({j2})}/></>:<DeuxDates du={b.du} au={b.au} onDu={du=>poser({du})} onAu={au=>poser({au})} min={b.rec==='non'&&!b.id?aujourdhui:undefined}/>}
  {b.type==='exception'?<><Text style={st.titre}>Comment la régler ?</Text><Puces valeur={b.mode} choix={[['lignes','Montants par jour'],['total','Montant de la période']]} onChange={mode=>poser({mode})}/>
   {b.mode==='lignes'?<Lignes type="jours" lignes={b.lignes} onChange={lignes=>poser({lignes})} aujourdhui={aujourdhui}/>:<>
    <Montant label="Montant de la période" valeur={b.total} onChange={total=>poser({total})}/>
    {b.avecMarge?<><Montant label="Marge à garder" valeur={b.marge} onChange={marge=>poser({marge})}/><Lien texte="Retirer la marge" onPress={()=>poser({avecMarge:false,marge:0})}/></>:<Lien texte="+ Garder une marge" onPress={()=>poser({avecMarge:true})}/>}
    {apercu?<Text style={st.note}>Vos montants habituels donneraient {f(apercu.habituel)}. Par jour, en proportion : {[...new Set(apercu.montants)].map(f).join(' ou ')}{apercu.marge>0?' · marge '+f(apercu.marge):''}.</Text>:null}
   </>}</>:null}
  {faux?<Text accessibilityRole="alert" style={st.note}>La fin est avant le début.</Text>:null}
  <Bouton texte={b.id?'Garder':'Ajouter'} inactif={!bon} onPress={onGarder}/><Lien texte="Annuler" onPress={onAnnuler}/>
 </View>;
}
export const Texte=({label,valeur,onChange}:{label:string;valeur:string;onChange:(s:string)=>void})=><View><Text style={st.note}>{label}</Text><TextInput accessibilityLabel={label} style={[st.champ,{marginTop:4}]} value={valeur} onChangeText={onChange}/></View>;
