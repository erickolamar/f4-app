// Image de la porte choisie, en petit : mêmes couleurs et mêmes pièces que la grande porte.
import React from 'react';
import Svg,{Circle,Defs,G,Line,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import type {ModeleCoffre} from '../../domain/coffre';
const M={royal:{a:'#1d3a5c',b:'#081a2e',m1:'#fbe3ac',m2:'#b4863c',m3:'#6b4b1d'},titan:{a:'#4a5058',b:'#14171b',m1:'#eef2f6',m2:'#848d97',m3:'#3a4048'}};
const P=(r:number,a:number,cx=200,cy=200)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
const roue=(cx:number,cy:number,r:number,dents:number)=>{let d='';for(let i=0;i<dents*2;i++){const rr=i%2?r:r*1.2,a=i*Math.PI/dents-.09,[x,y]=P(rr,a+.05,cx,cy),[u,v]=P(rr,(i+1)*Math.PI/dents-.14,cx,cy);d+=(i?'L':'M')+x+' '+y+'L'+u+' '+v;}return d+'Z';};
export default function VignettePorte({modele,taille=64}:{modele:ModeleCoffre;taille?:number}){
 const c=M[modele],t=modele==='titan',k=modele+'-'+taille,metal='url(#vm-'+k+')',acier='url(#va-'+k+')',n=t?16:24,b=t?3:5;
 return <Svg width={taille} height={taille} viewBox="0 0 400 400" accessibilityLabel={'Porte '+(t?'Titan':'Royal')}>
  <Defs><LinearGradient id={'vm-'+k} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="400"><Stop offset="0" stopColor={c.m1}/><Stop offset="0.3" stopColor={c.m2}/><Stop offset="0.55" stopColor={c.m1}/><Stop offset="1" stopColor={c.m3}/></LinearGradient>
   <RadialGradient id={'va-'+k} cx="152" cy="120" r="360" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={c.a}/><Stop offset="1" stopColor={c.b}/></RadialGradient></Defs>
  <Rect width="400" height="400" rx="64" fill={acier}/>
  <Circle cx="200" cy="200" r="172" fill="none" stroke={metal} strokeWidth="24"/>
  {Array.from({length:n},(_,i)=>{const [x,y]=P(142,i*2*Math.PI/n);return <Circle key={i} cx={x} cy={y} r={t?10:7} fill={metal}/>;})}
  {[[10,142],[10,234],[290,142],[290,234]].map(([x,y])=><Rect key={x+'-'+y} x={x} y={y} width="100" height={t?34:24} rx="12" fill={metal}/>)}
  <Circle cx="200" cy="200" r="112" fill={acier} stroke={metal} strokeWidth="14"/>
  <G>{Array.from({length:b},(_,i)=>{const [x,y]=P(76,i*2*Math.PI/b-Math.PI/2);return <G key={i}><Line x1="200" y1="200" x2={x} y2={y} stroke={metal} strokeWidth={t?26:17} strokeLinecap="round"/><Circle cx={x} cy={y} r="15" fill={metal}/></G>;})}</G>
  <Circle cx="200" cy="200" r="34" fill="#07121d" stroke={metal} strokeWidth="11"/>
  <Path d={roue(92,92,t?44:36,t?12:16)} fill={metal}/><Circle cx="92" cy="92" r="17" fill="#0a1420"/>
  <Path d={roue(308,308,t?44:36,t?12:16)} fill={metal}/><Circle cx="308" cy="308" r="17" fill="#0a1420"/>
 </Svg>;
}
