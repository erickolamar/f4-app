import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Platform,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import FeuilleSuivi from './FeuilleSuivi';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from '../domain/resultats';
import {calendrierPeriodes,historiqueCalendrier,futurCalendrier,type StatutCalendrier} from '../domain/calendrierFocus';
import {calculerEcartsPeriode} from '../domain/ecarts';
import {dateLocale,jourISO} from '../programmes/finance';
import type {BornesSuivi} from '../domain/fenetreSuivi';
import {dansDates,nomDates,unirDates} from '../domain/filtresCriteres';
import type {PeriodeVue} from '../domain/periode';

const vues:PeriodeVue[]=['jour','semaine','mois'],noms={jour:'Jour',semaine:'Semaine',mois:'Mois'};
const couleurs={bon:Colors.positive,partiel:Colors.accent,danger:Colors.negative,neutre:Colors.inkMuted,inconnu:Colors.inkMuted};
const fonds={bon:Colors.positiveSoft,partiel:Colors.accentSoft,danger:Colors.negativeSoft,neutre:Colors.canvas,inconnu:Colors.canvas};
const symbole=(x:StatutCalendrier,f:boolean)=>({bon:'✓',partiel:'◐',danger:f?'!':'×',neutre:'·',inconnu:''}[x]);
const nom=(x:StatutCalendrier,f:boolean)=>({bon:f?'Couvert':'Validé',partiel:f?'Risque':'Partiel',danger:f?'Danger':'Raté',neutre:f?'Sans engagement':'Sans mouvement',inconnu:'Non évalué'}[x]);
type Valeur={dateISO:string;valeur:number};
const meme=(a:BornesSuivi,b:BornesSuivi)=>a.debutISO===b.debutISO&&a.finISO===b.finISO;

/** Calendrier de Suivi : total en première ligne, une date au toucher, plusieurs par appui long ou glissement. */
export default function CalendrierSuivi({r,futurInitial,initiales,passees,prevues,ecrire,onChoisir,onClose}:{r:ResultatsFinanciers;futurInitial:boolean;initiales?:BornesSuivi[];passees:Valeur[];prevues:Valeur[];ecrire:(n:number)=>string;onChoisir:(d:BornesSuivi[]|undefined,futur:boolean)=>void;onClose:()=>void}){
 const store=useAppStore();
 const [futur,setFutur]=useState(futurInitial),[vue,setVue]=useState<PeriodeVue>('jour'),[ancre,setAncre]=useState((initiales?.[0]?.debutISO||r.referenceISO).slice(0,7)+'-01');
 // Les périodes déjà choisies reviennent jour par jour.
 const [sel,setSel]=useState<BornesSuivi[]>(()=>(initiales||[]).flatMap(b=>{const l:BornesSuivi[]=[];for(let d=dateLocale(b.debutISO);jourISO(d)<=b.finISO&&l.length<62;d.setDate(d.getDate()+1))l.push({debutISO:jourISO(d),finISO:jourISO(d)});return l;}));
 const [multi,setMulti]=useState(sel.length>1);
 const cases=useMemo(()=>calendrierPeriodes(ancre,vue),[ancre,vue]);
 const donnees=useMemo(()=>{const debut=cases[0].debutISO,fin=cases[cases.length-1].finISO,source=!futur&&debut<=r.referenceISO?calculerEcartsPeriode(store,debut,fin<r.referenceISO?fin:r.referenceISO):undefined;return cases.map(c=>futur?futurCalendrier(r,c):historiqueCalendrier(store,c,r.referenceISO,source));},[cases,futur,r,store]);
 const colonnes=vue==='jour'?7:vue==='semaine'?2:3,decalage=vue==='jour'?(dateLocale(cases[0].debutISO).getDay()+6)%7:0;
 const montrees=sel.length?sel:[{debutISO:cases[0].debutISO,finISO:cases[cases.length-1].finISO}],total=(futur?prevues:passees).filter(x=>dansDates(x.dateISO,montrees)).reduce((n,x)=>n+x.valeur,0);
 const titreMois=vue==='mois'?ancre.slice(0,4):dateLocale(ancre).toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
 const naviguer=(sens:number)=>{const d=dateLocale(ancre);if(vue==='mois')d.setFullYear(d.getFullYear()+sens);else d.setMonth(d.getMonth()+sens,1);setAncre(jourISO(d));};
 const toucher=(c:BornesSuivi)=>{const x={debutISO:c.debutISO,finISO:c.finISO},deja=sel.some(y=>meme(y,x));
  if(multi){setSel(l=>deja?l.filter(y=>!meme(y,x)):[...l,x]);return;}
  onChoisir(deja&&sel.length===1?undefined:[x],futur);};
 // Sur le web : un appui long ouvre ou ferme le choix multiple, glisser prend toutes les cases traversées.
 const etat=useRef({sel,multi,cases,toucher});etat.current={sel,multi,cases,toucher};
 const grille=useRef<View>(null);
 useEffect(()=>{if(Platform.OS!=='web')return;const z=grille.current as unknown as HTMLElement|null;if(!z)return;
  let depart=-1,dernier=-1,long=false,glisse=false,ajoute=true,base:BornesSuivi[]=[],minuteur:ReturnType<typeof setTimeout>|undefined;
  const rang=(e:PointerEvent)=>{const b=(document.elementFromPoint(e.clientX,e.clientY) as HTMLElement|null)?.closest('[data-case]');return b&&z.contains(b)?Number(b.getAttribute('data-case')):-1;};
  const periode=(i:number)=>({debutISO:etat.current.cases[i].debutISO,finISO:etat.current.cases[i].finISO});
  const bas=(e:PointerEvent)=>{depart=rang(e);if(depart<0)return;long=glisse=false;dernier=-1;clearTimeout(minuteur);minuteur=setTimeout(()=>{long=true;const {multi,sel}=etat.current,x=periode(depart);setMulti(!multi);if(!multi&&!sel.some(y=>meme(y,x)))setSel([...sel,x]);navigator.vibrate?.(12);},450);};
  const bouge=(e:PointerEvent)=>{if(depart<0)return;const i=rang(e);if(i<0)return;
   if(!glisse){if(i===depart)return;clearTimeout(minuteur);glisse=true;const {multi,sel}=etat.current,x=periode(depart);base=multi||long?sel:[];ajoute=long||!multi||!sel.some(y=>meme(y,x));setMulti(true);}
   if(i===dernier)return;dernier=i;const parcours=etat.current.cases.slice(Math.min(i,depart),Math.max(i,depart)+1).map(c=>({debutISO:c.debutISO,finISO:c.finISO})),hors=base.filter(y=>!parcours.some(p=>meme(p,y)));setSel(ajoute?[...hors,...parcours]:hors);};
  const fin=(e:PointerEvent)=>{clearTimeout(minuteur);const d=depart;depart=-1;if(d>=0&&!glisse&&!long&&e.type==='pointerup'&&rang(e)===d)etat.current.toucher(etat.current.cases[d]);};
  const menu=(e:Event)=>e.preventDefault();
  z.addEventListener('pointerdown',bas);z.addEventListener('contextmenu',menu);document.addEventListener('pointermove',bouge);document.addEventListener('pointerup',fin);document.addEventListener('pointercancel',fin);
  return()=>{clearTimeout(minuteur);z.removeEventListener('pointerdown',bas);z.removeEventListener('contextmenu',menu);document.removeEventListener('pointermove',bouge);document.removeEventListener('pointerup',fin);document.removeEventListener('pointercancel',fin);};
 },[]);
 const tete=<View testID="f4-calendrier-total" style={s.total}><Text numberOfLines={1} style={s.totalNom}>{(sel.length?nomDates(sel):titreMois[0].toUpperCase()+titreMois.slice(1))+(futur?' · prévu':'')}</Text><Text numberOfLines={1} style={[s.totalMontant,total>0&&{color:Colors.positive}]}>{ecrire(total)}</Text></View>;
 return <FeuilleSuivi titre="Calendrier" testID="f4-suivi-calendrier" onClose={onClose} actions={tete}>
  <View style={s.rang}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Basculer entre historique et futur" onPress={()=>{setFutur(v=>!v);setSel([]);setMulti(false);}} style={s.bouton}><Text style={s.mode}>{futur?'Futur':'Historique'} ⇄</Text></TouchableOpacity>
   <View style={{flexDirection:'row'}}>{vues.map(v=><TouchableOpacity key={v} accessibilityRole="button" accessibilityLabel={'Calendrier '+noms[v]} accessibilityState={{selected:vue===v}} onPress={()=>{setVue(v);setSel([]);setMulti(false);}} style={[s.vue,vue===v&&s.vueActive]}><Text style={[s.petit,vue===v&&{color:Colors.accent}]}>{noms[v]}</Text></TouchableOpacity>)}</View>
  </View>
  <View style={s.rang}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Calendrier période précédente" onPress={()=>naviguer(-1)} style={s.fleche}><Text style={s.flecheTexte}>‹</Text></TouchableOpacity><Text style={s.mois}>{titreMois}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Calendrier période suivante" onPress={()=>naviguer(1)} style={s.fleche}><Text style={s.flecheTexte}>›</Text></TouchableOpacity></View>
  {vue==='jour'?<View style={{flexDirection:'row'}}>{['L','M','M','J','V','S','D'].map((j,i)=><Text key={i} style={s.entete}>{j}</Text>)}</View>:null}
  <View ref={grille} style={[s.grille,Platform.OS==='web'&&({touchAction:'none',userSelect:'none'} as never)]}>
   {Array.from({length:decalage},(_,i)=><View key={'vide'+i} style={{width:(100/colonnes)+'%' as never}}/>)}
   {cases.map((c,i)=>{const d=donnees[i],auj=c.debutISO<=r.referenceISO&&c.finISO>=r.referenceISO,choisi=sel.some(y=>meme(y,c));return <View key={c.debutISO} {...(Platform.OS==='web'?{dataSet:{case:String(i)}} as never:{})} style={{width:(100/colonnes)+'%' as never,padding:1.5}}>
    <TouchableOpacity testID={'f4-calendrier-'+c.debutISO} accessibilityRole="button" accessibilityLabel={c.label+' · '+nom(d.statut,futur)} accessibilityState={{selected:choisi}} aria-pressed={choisi}
     onPress={Platform.OS==='web'?undefined:()=>toucher(c)} onLongPress={Platform.OS==='web'?undefined:()=>{setMulti(v=>!v);if(!multi&&!choisi)setSel(l=>[...l,{debutISO:c.debutISO,finISO:c.finISO}]);}}
     onAccessibilityTap={()=>toucher(c)} {...(Platform.OS==='web'?{onKeyDown:(e:{key:string})=>{if(e.key==='Enter'||e.key===' ')toucher(c);}} as never:{})}
     style={[s.case,vue!=='jour'&&{minHeight:72},{backgroundColor:fonds[d.statut],borderColor:d.statut==='inconnu'||d.statut==='neutre'?Colors.hairline:couleurs[d.statut]+'99'},auj&&{borderWidth:2,borderColor:Colors.inkSoft},choisi&&s.choisie]}>
     <Text style={[s.numero,d.statut==='inconnu'&&{color:Colors.inkMuted},choisi&&{color:'#1b1406'}]}>{c.label}</Text>{c.intervalle?<Text style={[s.intervalle,choisi&&{color:'#1b1406'}]}>{c.intervalle}</Text>:null}<Text style={[s.symbole,{color:choisi?'#1b1406':couleurs[d.statut]}]}>{symbole(d.statut,futur)}</Text>
    </TouchableOpacity></View>;})}
  </View>
  <View style={s.legende}>{(['bon','partiel','danger'] as const).map(x=><Text key={x} style={[s.petit,{color:couleurs[x]}]}>{symbole(x,futur)} {nom(x,futur)}</Text>)}</View>
  {/* La place du bouton est toujours réservée : la grille ne bouge pas sous le doigt. */}
  <View style={[s.bas,!(sel.length||multi)&&({opacity:0,pointerEvents:'none'} as never)]} aria-hidden={!(sel.length||multi)}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Effacer les dates" onPress={()=>{setSel([]);setMulti(false);if(initiales?.length)onChoisir(undefined,futur);}} style={s.effacer}><Text style={s.petit}>Effacer</Text></TouchableOpacity><TouchableOpacity testID="f4-calendrier-voir" accessibilityRole="button" disabled={!sel.length} onPress={()=>onChoisir(unirDates(sel),futur)} style={[s.voir,!sel.length&&{opacity:.45}]}><Text style={s.voirTexte}>{sel.length?'Voir '+(sel.length>1?sel.length+(vue==='jour'?' dates':' périodes'):nomDates(sel)):'Touchez des dates'}</Text></TouchableOpacity></View>
  <Text numberOfLines={1} style={s.aide}>{multi?'Plusieurs dates · appui long pour terminer':'Appui long ou glissement : plusieurs dates'}</Text>
 </FeuilleSuivi>;
}
const s=StyleSheet.create({
 total:{alignItems:'flex-end',marginRight:6,maxWidth:'62%'},totalNom:{fontSize:12,lineHeight:17,color:Colors.inkMuted},totalMontant:{fontSize:17,lineHeight:23,fontWeight:'700',color:Colors.accent},
 rang:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:4},bouton:{minHeight:44,justifyContent:'center',paddingHorizontal:4},mode:{color:Colors.accent,fontSize:13,fontWeight:'500'},
 vue:{minHeight:44,justifyContent:'center',paddingHorizontal:8,borderBottomWidth:2,borderBottomColor:'transparent'},vueActive:{borderBottomColor:Colors.accent},petit:{fontSize:12,color:Colors.inkSoft},
 fleche:{minHeight:44,minWidth:40,alignItems:'center',justifyContent:'center'},flecheTexte:{color:Colors.inkSoft,fontSize:24},mois:{flex:1,textAlign:'center',fontSize:14,fontWeight:'600',color:Colors.ink},
 entete:{flex:1,textAlign:'center',color:Colors.inkMuted,fontSize:11},grille:{flexDirection:'row',flexWrap:'wrap'},
 case:{minHeight:44,borderWidth:1,borderRadius:9,alignItems:'center',justifyContent:'center'},choisie:{backgroundColor:Colors.accent,borderColor:Colors.accent},
 numero:{fontSize:12,color:Colors.ink,fontWeight:'500'},intervalle:{fontSize:11,color:Colors.inkSoft,textAlign:'center'},symbole:{fontSize:16,lineHeight:19,fontWeight:'600'},
 legende:{flexDirection:'row',justifyContent:'space-between',gap:3,paddingTop:8},
 bas:{flexDirection:'row',gap:10,marginTop:10},effacer:{minHeight:48,justifyContent:'center',paddingHorizontal:12},voir:{flex:1,minHeight:48,borderRadius:16,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},voirTexte:{fontSize:15,fontWeight:'700',color:'#1b1406'},
 aide:{fontSize:12,lineHeight:18,color:Colors.inkMuted,textAlign:'center',paddingVertical:8},
});
