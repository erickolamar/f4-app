import React from 'react';
import {Modal} from 'react-native';
export default function PleinEcran({porte,children,onClose}:{porte:React.ReactNode;children?:React.ReactNode;onClose:()=>void}){
 return <Modal visible animationType="fade" onRequestClose={onClose}>{porte}{children}</Modal>;
}
