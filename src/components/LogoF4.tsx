import React from 'react';
import Svg,{Path} from 'react-native-svg';
import {Colors} from '../constants/theme';
/** Les lettres du logo F4, sans leur cadre. */
export default function LogoF4({hauteur}:{hauteur:number}){return <Svg accessibilityLabel="F4" width={Math.round(hauteur*562/404)} height={hauteur} viewBox="238 310 562 404"><Path fill={Colors.accent} d="M238 310H483V383H319V469H455V542H319V714H238Z"/><Path fill={Colors.accent} d="M655 310H746V552H800V626H746V714H667V626H505V552ZM667 430L586 552H667Z"/></Svg>;}
