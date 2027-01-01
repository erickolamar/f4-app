import React,{forwardRef} from 'react';
import {TextInput,type TextInputProps} from 'react-native';
export interface PropsInputIntelligent extends TextInputProps {zoneId:string;modeMontant?:boolean;zeroAutorise?:boolean;memoriserAuSubmit?:boolean;/** La carte de saisie propose déjà : pas de seconde proposition dans le champ. */sansFiligrane?:boolean;/** Phrase qui peut passer à la ligne : les mêmes aides qu’un champ d’une ligne. */phrase?:boolean}
/** Adaptateur natif conservateur : les claviers sans événements suffisamment
 * précis gardent la saisie habituelle. Aucun geste n'est deviné depuis keydown. */
export default forwardRef<TextInput,PropsInputIntelligent>(function TextInputIntelligent({zoneId,modeMontant,zeroAutorise,memoriserAuSubmit,sansFiligrane,phrase,...props},ref){return <TextInput {...props} ref={ref}/>;});
