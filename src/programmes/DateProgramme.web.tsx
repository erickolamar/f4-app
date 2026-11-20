import React,{useId} from 'react';
import {jourISO,dateValide} from './finance';
import type {PropsDateProgramme} from './DateProgramme';
export default function DateProgramme({label,value,onChange,raccourcis='aucun',minISO,maxISO}:PropsDateProgramme){
 const id=useId(),min=minISO||(raccourcis==='prevision'?jourISO():undefined),max=maxISO||(raccourcis==='reel'?jourISO():undefined);
 const erreur=value&&(!dateValide(value)||min&&value<min||max&&value>max);
 const choisir=(n:number)=>{const d=new Date();d.setDate(d.getDate()+n);onChange(jourISO(d));};
 return <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:12,font:'14px Inter,sans-serif',color:'#c6d0da'}}><label htmlFor={id}>{label.replace(/\s*\(AAAA-MM-JJ\)/i,'')}</label>
  <input id={id} aria-label={label} type="date" min={min} max={max} value={value} onChange={e=>onChange(e.target.value)} style={{width:'100%',minHeight:48,colorScheme:'dark',font:'16px Inter,sans-serif',background:'#142c3c',color:'#f6f5f1',border:'1px solid #ffffff22',borderRadius:12,padding:'10px 12px',boxSizing:'border-box'}}/>
  {raccourcis!=='aucun'?<div style={{display:'flex',gap:8}}>{[[0,'Aujourd’hui'],[raccourcis==='reel'?-1:1,raccourcis==='reel'?'Hier':'Demain']].map(([n,l])=><button key={l} type="button" aria-label={l+' · '+label} onClick={()=>choisir(Number(n))} style={{minHeight:48,padding:10,borderRadius:10,border:'1px solid #ffffff22',background:'#142c3c',font:'16px Inter,sans-serif',color:'#f3ce7e'}}>{l}</button>)}</div>:null}
  {erreur?<span role="alert" style={{color:'#ff8095'}}>Date invalide ou hors de la période autorisée.</span>:null}
 </div>;
}
