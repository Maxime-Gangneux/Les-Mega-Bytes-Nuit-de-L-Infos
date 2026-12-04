/** Statistiques mesurées pendant une partie. */
export interface Stats {
  portes: number;
  clics: number;
  tirs: number;
  tirsReussis: number;
  mursDetruits: number;
  botsTouches: number;
  sequences: string[];
  niveauxTermines: number;
  plusLongCombo: number;
  /** Temps écoulé à la première sortie atteinte (s). */
  tempsSortie: number | null;
}

export function statsVides(): Stats {
  return {
    portes: 0, clics: 0, tirs: 0, tirsReussis: 0, mursDetruits: 0, botsTouches: 0,
    sequences: [], niveauxTermines: 0, plusLongCombo: 0, tempsSortie: null,
  };
}

export function precision(s: Stats): number {
  return s.tirs === 0 ? 0 : Math.round((s.tirsReussis / s.tirs) * 100);
}
