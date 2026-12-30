import React from 'react';
import Svg,{Circle,G,Path,Rect} from 'react-native-svg';
/** Les cinq temps de l'IMP, repris de la maquette validée. */
export const NOMS_IMP=['Plan compromis','Plan fragilisé','Plan maintenu','Plan renforcé','Plan consolidé'];
const or='#f1c777';
const soleil=(x:number,y:number,r:number)=><G><G stroke={or} strokeWidth={4} strokeLinecap="round">{[0,45,90,135,180,225,270,315].map(a=>{const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);return <Path key={a} d={'M'+(x+c*(r+6))+' '+(y+s*(r+6))+'L'+(x+c*(r+13))+' '+(y+s*(r+13))}/>;})}</G><Circle cx={x} cy={y} r={r} fill={or}/></G>;
const nuage=(c:string,dx=0,dy=0)=><G transform={'translate('+dx+' '+dy+')'} fill={c}><Circle cx={36} cy={54} r={17}/><Circle cx={55} cy={45} r={22}/><Circle cx={72} cy={57} r={14}/><Rect x={34} y={52} width={40} height={19} rx={9}/></G>;
export default function Meteo({niveau,taille=44}:{niveau:number;taille?:number}){
 return <Svg width={taille} height={taille} viewBox="0 0 100 100">
  {niveau===0?<G>{nuage('#6b7f91',-4,-10)}<Path d="M52 62L40 80H50L45 96L64 73H53L60 62Z" fill="#ff929e"/></G>
  :niveau===1?<G>{nuage('#8fa2b3',-4,-6)}<G stroke="#6fb6e8" strokeWidth={6} strokeLinecap="round"><Path d="M36 75l-5 13M52 75l-5 13M68 75l-5 13"/></G></G>
  :niveau===2?<G>{soleil(36,36,15)}{nuage('#c3cfd9',2,8)}</G>
  :niveau===3?<G>{soleil(56,44,19)}{nuage('#e6edf3',-18,22)}</G>
  :<G>{soleil(50,50,23)}<G fill="#1b1406"><Circle cx={42} cy={46} r={3}/><Circle cx={58} cy={46} r={3}/></G><Path d="M39 56q11 11 22 0" stroke="#1b1406" strokeWidth={3} fill="none" strokeLinecap="round"/></G>}
 </Svg>;
}
