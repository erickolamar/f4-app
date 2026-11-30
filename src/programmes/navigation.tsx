import React, { createContext, useContext } from 'react';
import type { SourceProgramme } from './types';
export interface BrouillonProgramme { titre:string; budget:number; dateISO?:string; source?:SourceProgramme }
export interface NavigationProgrammes { ouvrir:(id?:string, intention?:'operation'|'fonds')=>void; creer:(brouillon?:BrouillonProgramme)=>void }
export const ProgrammesNavigation=createContext<NavigationProgrammes>({ouvrir:()=>{},creer:()=>{}});
export const useProgrammesNavigation=()=>useContext(ProgrammesNavigation);
