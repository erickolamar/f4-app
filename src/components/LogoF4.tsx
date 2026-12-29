import React from 'react';
import Svg,{Path} from 'react-native-svg';
import {LOGO_4,LOGO_F} from './coffre/logoTraces';
/** Le logo F4 de l'en-tête. */
export default function LogoF4({hauteur}:{hauteur:number}){return <Svg accessibilityLabel="F4" width={Math.round(hauteur*778/507)} height={hauteur} viewBox="172 223 778 507"><Path d={LOGO_F} fill="#f6f5f1" fillRule="evenodd"/><Path d={LOGO_4} fill="#f1c777" fillRule="evenodd"/></Svg>;}
