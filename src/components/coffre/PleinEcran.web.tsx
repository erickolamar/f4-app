// La porte occupe tout l'écran ; les fenêtres de montant s'ouvrent au-dessus d'elle.
import React,{useContext} from 'react';
import {createPortal} from 'react-dom';
import {NiveauModal} from '../../jyo/FinancialModal.web';
export default function PleinEcran({porte,children}:{porte:React.ReactNode;children?:React.ReactNode;onClose:()=>void}){
 const niveau=useContext(NiveauModal);
 return createPortal(<NiveauModal.Provider value={niveau+2}>
  <div data-f4-coffre="" style={{position:'fixed',inset:0,zIndex:2010+niveau*20,display:'flex',background:'#041320'}}>{porte}</div>{children}
 </NiveauModal.Provider>,document.body);
}
