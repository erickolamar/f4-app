/**
 * Taille d'écran courante : téléphone, tablette ou ordinateur.
 * Sur natif, on reste sur la disposition téléphone.
 */
import { useEffect, useState } from 'react';
import { Dimensions, Platform } from 'react-native';

export type Breakpoint = 'tel' | 'tablette' | 'ordi';

export function classerLargeur(largeur: number): Breakpoint {
  if (largeur >= 1024) return 'ordi';
  if (largeur >= 600) return 'tablette';
  return 'tel';
}

export function useBreakpoint(): Breakpoint {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(() =>
    classerLargeur(Dimensions.get('window').width),
  );

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const global = globalThis as unknown as {
      innerWidth?: number;
      addEventListener?: (type: string, listener: () => void) => void;
      removeEventListener?: (type: string, listener: () => void) => void;
    };

    const mettreAJour = () => {
      const largeur = global.innerWidth ?? Dimensions.get('window').width;
      setBreakpoint(classerLargeur(largeur));
    };

    global.addEventListener?.('resize', mettreAJour);
    mettreAJour();

    return () => global.removeEventListener?.('resize', mettreAJour);
  }, []);

  return breakpoint;
}

/** Le grand écran utilise une navigation latérale. */
export function estGrandEcran(breakpoint: Breakpoint): boolean {
  return breakpoint !== 'tel';
}
