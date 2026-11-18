import {useMemo} from 'react';
import {useAppStore} from './useAppStore';
import {validationsConsommation} from '../programmes/finance';
/** Lecture des achats réels pour les indicateurs. Le registre original reste intact. */
export function useConsommationStore(){const store=useAppStore();return useMemo(()=>{const validations=validationsConsommation(store.validations,store.programmes);return validations===store.validations?store:{...store,validations};},[store]);}
