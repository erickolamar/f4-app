import React, {useId} from 'react';
export default function DateProgramme({label,value,onChange}:{label:string;value:string;onChange:(s:string)=>void}){
 const id=useId();return <label htmlFor={id} style={{display:'flex',gap:6,margin:'0 0 12px',font:'14px Inter, sans-serif',color:'#c6d0da'}}>{label}<input id={id} aria-label={label} type="date" value={value} onChange={e=>onChange(e.target.value)} style={{width:'100%',minHeight:46,colorScheme:'dark',font:'16px Inter,sans-serif',background:'#142c3c',color:'#f6f5f1',border:'1px solid #ffffff22',borderRadius:12,padding:'10px 12px',boxSizing:'border-box'}}/></label>;
}
