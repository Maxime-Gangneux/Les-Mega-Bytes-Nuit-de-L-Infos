import type { MancheHistorique } from "../types"

/** Multiplicateurs qui déclenchent une célébration. */
export const PALIERS = [2, 5, 10, 50] as const

/** Valeurs des jetons proposés (la mise est la somme des jetons posés). */
export const VALEURS_JETONS = [10, 50, 100, 500] as const

/** Chance qu'une manche soit « dorée » : purement visuel, mêmes probabilités. */
export const CHANCE_DOREE = 0.15

/** Nombre de victoires d'affilée en fin d'historique. */
export function serieEnCours(historique: MancheHistorique[]): number {
  let serie = 0
  for (let i = historique.length - 1; i >= 0 && historique[i].gagne; i--) serie++
  return serie
}

/** Plus petit nombre de jetons dont la somme vaut `montant` (arrondi aux 10 inférieurs). */
export function composerPile(montant: number): number[] {
  const pile: number[] = []
  let reste = Math.floor(montant / 10) * 10
  for (const valeur of [...VALEURS_JETONS].reverse()) {
    while (reste >= valeur && pile.length < 60) {
      pile.push(valeur)
      reste -= valeur
    }
  }
  return pile.reverse()
}
