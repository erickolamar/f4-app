import {useMemo} from 'react';
import {useAppStore} from '../store/useAppStore';
import {calculerResultats} from '../domain/resultats';
import {jourISO} from '../programmes/finance';

export function finHorizon(mois:number,reference=new Date()):string {
 const date=new Date(reference.getFullYear(),reference.getMonth()+mois,reference.getDate());
 // Le 31 janvier + un mois doit se terminer en février, jamais en mars.
 if(date.getDate()!==reference.getDate())date.setDate(0);
 return jourISO(date);
}
export default function useResultatsFinanciers(finISO?:string){
 const store=useAppStore(),referenceISO=jourISO();
 const fin=finISO||store.contexteMini?.finISO||store.horizonResultats?.finISO||finHorizon(store.horizonResultats?.mois||1);
 return useMemo(()=>calculerResultats(store,fin,referenceISO),[store,fin,referenceISO]);
}
