import React,{useState} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import Svg,{Circle,Line,Path,Rect,Text as T} from 'react-native-svg';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
/** Graphiques de Rapports : valeurs calculées ailleurs, lecture au doigt ou à la souris ici. */
export const montantCourt=(n:number)=>{const a=Math.abs(n),s=n<0?'−\u202f':'';return s+(a>=1e9?(a/1e9).toLocaleString('fr-FR',{maximumFractionDigits:1})+' Md':a>=1e6?(a/1e6).toLocaleString('fr-FR',{maximumFractionDigits:a>=1e7?0:1})+' M':a>=1000?Math.round(a/1000).toLocaleString('fr-FR')+' k':String(Math.round(a)));};
const nomCourt=(n:string)=>n.startsWith('Début')?'début':n.replace(/ \d{4}.*$/,'');
export type PointGraphe={x:number;valeur:number;nom:string};
function Lecture({largeur,points,positions,hauteurs,valeurs,children}:{largeur:number;points:number;positions:number[];hauteurs:number[];valeurs:[string,string][];children:React.ReactNode}){
 const [lu,setLu]=useState<number>(),viser=(x:number)=>{let k=0;for(let i=1;i<points;i++)if(Math.abs(positions[i]-x)<Math.abs(positions[k]-x))k=i;setLu(k);};
 const souris={onMouseMove:(e:any)=>{const b=e.currentTarget?.getBoundingClientRect?.();if(b)viser(e.clientX-b.left);},onMouseLeave:()=>setLu(undefined)};
 return <View onStartShouldSetResponder={()=>true} onResponderGrant={e=>viser(e.nativeEvent.locationX)} onResponderMove={e=>viser(e.nativeEvent.locationX)} onResponderRelease={()=>setTimeout(()=>setLu(undefined),1600)} {...souris as any}>
  <View pointerEvents="none">{children}</View>
  {lu!==undefined&&valeurs[lu]?<View pointerEvents="none" style={[g.bulle,{left:Math.max(0,Math.min(largeur-140,positions[lu]-70)),top:Math.max(0,hauteurs[lu]-58)}]}><Text style={g.bulleValeur}>{valeurs[lu][0]}</Text><Text style={g.bulleNom}>{valeurs[lu][1]}</Text></View>:null}
 </View>;
}
export function CourbeRichesse({passe,futur,favorable,prudent,resume}:{passe:PointGraphe[];futur:PointGraphe[];favorable?:PointGraphe[];prudent?:PointGraphe[];resume:string}){
 const [L,setL]=useState(0),A=196,gauche=46,droite=12,haut=20,bas=24,tous=[...passe,...futur,...(favorable||[]),...(prudent||[])],v=tous.map(p=>p.valeur);
 const lo=Math.min(0,...v),hi=Math.max(0,...v),brut=Math.max(1,hi-lo)/3,base=10**Math.floor(Math.log10(brut)),pas=[1,2,2.5,5,10].map(k=>k*base).find(k=>k>=brut)!,mn=Math.floor(lo/pas)*pas,mx=Math.max(mn+pas,Math.ceil(hi/pas)*pas),x0=Math.min(...tous.map(p=>p.x)),x1=Math.max(...tous.map(p=>p.x));
 const X=(x:number)=>gauche+(x-x0)/Math.max(1,x1-x0)*(L-gauche-droite),Y=(n:number)=>haut+(mx-n)/(mx-mn)*(A-haut-bas),trace=(ps:PointGraphe[])=>ps.map((p,i)=>(i?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.valeur).toFixed(1)).join('');
 const jour=passe[passe.length-1],descend=passe.length>1&&passe[passe.length-2].valeur>passe[passe.length-1].valeur,fin=futur[futur.length-1],plus=fin.valeur>=jour.valeur,couleur=plus?Colors.positive:Colors.negative,reperes=[...passe,...futur.slice(1)],lignes:number[]=[];for(let n=mn;n<=mx+pas/2;n+=pas)lignes.push(n);
 // Une étiquette d’axe tous les 52 px au moins, sans jamais chevaucher la suivante.
 const noms:PointGraphe[]=[];for(const p of [...passe.slice(0,-1),...futur.slice(1)])if(!noms.length||X(p.x)-X(noms[noms.length-1].x)>=52)noms.push(p);
 return <View accessible accessibilityRole="image" accessibilityLabel={resume} onLayout={e=>setL(e.nativeEvent.layout.width)} style={{height:A}}>{L>0?<Lecture largeur={L} points={reperes.length} positions={reperes.map(p=>X(p.x))} hauteurs={reperes.map(p=>Y(p.valeur))} valeurs={reperes.map(p=>[formatMontant(p.valeur),p.nom])}>
  <Svg width={L} height={A}>
   {lignes.map(n=><React.Fragment key={n}><Line x1={gauche} x2={L-droite} y1={Y(n)} y2={Y(n)} stroke={Math.abs(n)<pas/10?Colors.gray300:Colors.gray200} strokeWidth={1}/><T x={gauche-7} y={Y(n)+4} textAnchor="end" fontSize={11} fill={Colors.inkMuted}>{montantCourt(Math.abs(n)<pas/10?0:n)}</T></React.Fragment>)}
   {noms.map((p,i)=><T key={p.x} x={X(p.x)} y={A-6} textAnchor={i===0?'start':X(p.x)>L-34?'end':'middle'} fontSize={11} fill={Colors.inkMuted}>{nomCourt(p.nom)}</T>)}
   {favorable&&prudent?<Path d={trace(favorable)+trace([...prudent].reverse()).replace('M','L')+'Z'} fill="#ffffff" fillOpacity={.08}/>:null}
   <Line x1={X(jour.x)} x2={X(jour.x)} y1={haut} y2={A-bas} stroke={Colors.gray300} strokeWidth={1}/>
   {passe.length>1?<Path d={trace(passe)} fill="none" stroke={Colors.accent} strokeWidth={2} strokeLinejoin="round"/>:null}
   <Path d={trace(futur)} fill="none" stroke={couleur} strokeWidth={2} strokeDasharray="5 4" strokeLinejoin="round"/>
   <Circle cx={X(jour.x)} cy={Y(jour.valeur)} r={5} fill={Colors.accent} stroke={Colors.card} strokeWidth={2}/><Circle cx={X(fin.x)} cy={Y(fin.valeur)} r={5} fill={couleur} stroke={Colors.card} strokeWidth={2}/>
   {passe.length>1?<T x={X(jour.x)-8} y={descend&&Y(jour.valeur)<A-bas-22?Y(jour.valeur)+19:Math.max(12,Y(jour.valeur)-10)} textAnchor="end" fontSize={12.5} fontWeight="600" fill={Colors.ink}>{montantCourt(jour.valeur)}</T>:null}<T x={X(fin.x)} y={Math.max(12,Y(fin.valeur)+(plus?-11:Y(fin.valeur)>A-bas-20?-11:19))} textAnchor="end" fontSize={12.5} fontWeight="600" fill={Colors.ink}>{montantCourt(fin.valeur)}</T>
  </Svg></Lecture>:null}</View>;
}
export function BarresJours({points,resume}:{points:{nom:string;jours:number;prevu:boolean}[];resume:string}){
 const [L,setL]=useState(0),A=172,bas=22,haut=22,max=Math.max(10,...points.map(p=>p.jours))*1.05,pas=L/points.length,Y=(n:number)=>haut+(max-n)/max*(A-haut-bas),jour=points.map(p=>p.prevu).indexOf(true)-1,serre=Math.max(1,Math.ceil(44/Math.max(1,pas)));
 return <View accessible accessibilityRole="image" accessibilityLabel={resume} onLayout={e=>setL(e.nativeEvent.layout.width)} style={{height:A}}>{L>0?<Lecture largeur={L} points={points.length} positions={points.map((_,i)=>(i+.5)*pas)} hauteurs={points.map(p=>Y(p.jours))} valeurs={points.map(p=>[p.jours+(p.jours>1?' jours':' jour'),p.nom+(p.prevu?' · prévu':'')])}>
  <Svg width={L} height={A}><Line x1={0} x2={L} y1={A-bas} y2={A-bas} stroke={Colors.gray300} strokeWidth={1}/>
   {points.map((p,i)=>{const w=Math.min(30,pas-5),x=(i+.5)*pas-w/2,h=Math.max(2,A-bas-Y(p.jours)),r=Math.min(4,h),y=A-bas-h,fort=i===0||i===jour||i===points.length-1;return <React.Fragment key={i}><Path d={`M${x} ${A-bas}V${y+r}q0 ${-r} ${r} ${-r}h${w-2*r}q${r} 0 ${r} ${r}V${A-bas}Z`} fill={Colors.accent} fillOpacity={p.prevu?.2:1} stroke={p.prevu?Colors.accent:undefined} strokeWidth={p.prevu?1:0} strokeDasharray={p.prevu?'3 2':undefined}/>{fort?<T x={(i+.5)*pas} y={y-6} textAnchor="middle" fontSize={12.5} fontWeight="600" fill={Colors.ink}>{p.jours}</T>:null}{(i-Math.max(0,jour))%serre===0?<T x={(i+.5)*pas} y={A-5} textAnchor="middle" fontSize={11} fill={Colors.inkMuted}>{i===jour?'auj.':nomCourt(p.nom)}</T>:null}</React.Fragment>;})}
  </Svg></Lecture>:null}</View>;
}
export function Reservoir({nom,valeur,max,couleur,dette=false,prevu=false}:{nom:string;valeur:number;max:number;couleur:string;dette?:boolean;prevu?:boolean}){
 const sec=valeur<0,h=Math.max(0,Math.min(1,valeur/Math.max(1,max)))*170;
 return <View style={{alignItems:'center'}}><Svg width="100%" height={176}><Rect x="0.75" y={.75} width="98%" height={174.5} rx={12} fill={Colors.canvas} stroke={sec?Colors.negative:Colors.gray200} strokeWidth={1.5}/>{h>0?<Rect x="4%" y={dette?3:173-h} width="91%" height={h} rx={Math.min(9,h/2)} fill={couleur} fillOpacity={prevu?.72:1}/>:null}{sec?<T x="50%" y={160} textAnchor="middle" fontSize={13} fontWeight="600" fill={Colors.negative}>à sec</T>:null}</Svg>
  <Text numberOfLines={1} adjustsFontSizeToFit style={[g.cuveValeur,sec&&{color:Colors.negative}]}>{montantCourt(valeur)}</Text><Text style={g.cuveNom}>{nom}</Text></View>;
}
const g=StyleSheet.create({bulle:{position:'absolute',width:140,paddingVertical:7,paddingHorizontal:10,borderRadius:10,backgroundColor:Colors.gray200},bulleValeur:{fontSize:13,lineHeight:18,fontWeight:'600',color:Colors.ink},bulleNom:{fontSize:12,lineHeight:17,color:Colors.inkSoft},cuveValeur:{marginTop:8,fontSize:15,lineHeight:21,fontWeight:'600',color:Colors.ink},cuveNom:{fontSize:12,lineHeight:16,color:Colors.inkMuted,textAlign:'center'}});
