import {useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useEffect} from 'react';
import {filtreRecentesDefaut,lireFiltreRecentes,type FiltreRecentes} from '../domain/saisieCarnet';

/** Préférence d’affichage de l’appareil, rangée hors des données financières et des sauvegardes. */
export interface VueSaisie {zone:'haut'|'bas';recentesRepliees:boolean;cartesRepliees:boolean;filtre:FiltreRecentes;teinte:0|1|2}
const CLE='f4-saisie-vue',defaut:VueSaisie={zone:'haut',recentesRepliees:false,cartesRepliees:false,filtre:filtreRecentesDefaut,teinte:0};
const lire=(brut:string|null|undefined):VueSaisie=>{try{const v=JSON.parse(brut||'{}');return{zone:v.zone==='bas'?'bas':'haut',recentesRepliees:v.recentesRepliees===true,cartesRepliees:v.cartesRepliees===true,filtre:lireFiltreRecentes(v.filtre),teinte:v.teinte===1?1:v.teinte===2?2:0};}catch{return defaut;}};
let memoire:VueSaisie|undefined;
// Sur le web, la lecture immédiate évite de voir la zone changer de place à l’ouverture.
const initiale=()=>{if(memoire)return memoire;try{if(typeof localStorage!=='undefined')return memoire=lire(localStorage.getItem(CLE));}catch{}return defaut;};
export default function useVueSaisie(){
 const [vue,setVue]=useState<VueSaisie>(initiale);
 useEffect(()=>{if(memoire)return;let actif=true;AsyncStorage.getItem(CLE).then(v=>{memoire=lire(v);if(actif)setVue(memoire);}).catch(()=>{});return()=>{actif=false;};},[]);
 const changer=(v:Partial<VueSaisie>)=>{const suite={...(memoire||vue),...v};memoire=suite;setVue(suite);AsyncStorage.setItem(CLE,JSON.stringify(suite)).catch(()=>{});};
 return [vue,changer] as const;
}
