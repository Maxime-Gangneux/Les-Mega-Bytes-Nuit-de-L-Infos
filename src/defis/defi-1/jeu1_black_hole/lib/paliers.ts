import type { MancheHistorique } from "../types"

/** Multiplicateurs qui déclenchent une célébration. */
export const PALIERS = [2, 5, 10, 50] as const

export { VALEURS_JETONS, composerPile } from "../../components/pile"

/** Chance qu'une manche soit « dorée » : purement visuel, mêmes probabilités. */
export const CHANCE_DOREE = 0.15

/** Nombre de victoires d'affilée en fin d'historique. */
export function serieEnCours(historique: MancheHistorique[]): number {
  let serie = 0
  for (let i = historique.length - 1; i >= 0 && historique[i].gagne; i--) serie++
  return serie
}
