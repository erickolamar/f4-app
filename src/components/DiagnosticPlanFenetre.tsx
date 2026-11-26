import React from 'react';
import {Text} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import type {DiagnosticPlan} from '../domain/revisionTypes';
import {empreinteDiagnostic} from '../domain/revisionPlan';
import {reevaluerPlan} from '../domain/revisionNavigation';
import {BottomSheet} from '../shared/UI';
import {u} from '../programmes/ui';
import DiagnosticSynthese from './DiagnosticSynthese';
export default function DiagnosticPlanFenetre({onClose,snapshot}:{onClose:()=>void;snapshot?:DiagnosticPlan}){
 const store=useAppStore(),root=useRacineF4().getState(),ctx=store.contexteMini?.id||'personnel',record=snapshot||(root.diagnosticsPlan||[]).filter(d=>d.contexte===ctx).slice(-1)[0];
 const ancien=!!record&&record.empreinte!==empreinteDiagnostic(root,ctx);
 const refaire=()=>{onClose();reevaluerPlan(ctx);};
 return <BottomSheet visible fullScreen contenuFixe title="Diagnostic de ce plan" onClose={onClose}>
 <Text style={[u.meta,{paddingHorizontal:16,paddingTop:8}]}>{ancien?'À actualiser · le dernier résultat reste conservé et daté.':record?'Diagnostic lié à la version confirmée du plan.':'Aperçu actuel · lancez une réévaluation pour confirmer le diagnostic du plan.'}</Text>
 <DiagnosticSynthese resultatsFiges={record?.resultats} dateDiagnostic={record?.dateHeure} lectureArchive={!!snapshot||ancien} onReevaluer={refaire} onCompleter={refaire} onAjuster={refaire} onTerminer={onClose} libelleRetour="Revenir au suivi de mon plan"/>
 </BottomSheet>;
}
