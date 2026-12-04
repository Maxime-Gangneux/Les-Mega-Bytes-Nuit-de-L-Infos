/** Règles de points : fonctions pures. */
import { CONFIG_JEU } from "../config";

export interface Modificateurs {
  combo: number;
  double: boolean;
  triple: boolean;
  aimant: boolean;
  inversion: boolean;
}

export const SANS_MODIFICATEUR: Modificateurs = {
  combo: 1, double: false, triple: false, aimant: false, inversion: false,
};

/**
 * ORDRE UNIQUE d'application :
 * 1. combo (gains seulement)  2. ×2  3. ×3  4. aimant ×1,5  5. inversion  6. arrondi.
 */
export function appliquerModificateurs(valeur: number, m: Modificateurs): number {
  let v = valeur;
  if (v > 0) v *= m.combo;
  if (m.double) v *= 2;
  if (m.triple) v *= 3;
  if (m.aimant) v *= 1.5;
  if (m.inversion) v = -v;
  return Math.round(v) || 0;
}

/** Le score ne descend jamais sous 0. */
export function ajouterAuScore(score: number, delta: number): number {
  return Math.max(0, score + delta);
}

export function multiplicateurCombo(combo: number): number {
  const table = CONFIG_JEU.multiplicateursCombo;
  return table[Math.min(Math.max(combo, 1), table.length) - 1];
}

export function bonusSortie(niveau: number, secondesRestantes: number): number {
  return (
    CONFIG_JEU.points.sortieParNiveau * niveau +
    CONFIG_JEU.points.parSecondeRestante * Math.floor(Math.max(0, secondesRestantes))
  );
}
