import React from 'react';
import {View,Text} from 'react-native';
import {u} from '../programmes/ui';
export type IdentiteSaisie={categorie?:string;libelle:string};
/** La catégorie regroupe ; le libellé reste complet, même lorsqu’ils sont identiques. */
export default function IdentiteOperation({categorie,libelle,children}:IdentiteSaisie&{children?:React.ReactNode}){return <View testID="f4-identite-operation" style={{gap:3}}><Text testID="f4-operation-categorie" style={[u.section,{fontSize:17,lineHeight:23}]}>{categorie||'Non classé'}</Text>{children}<Text testID="f4-operation-libelle" style={[u.meta,{fontSize:14,lineHeight:21,fontWeight:'400'}]}>{libelle}</Text></View>;}
