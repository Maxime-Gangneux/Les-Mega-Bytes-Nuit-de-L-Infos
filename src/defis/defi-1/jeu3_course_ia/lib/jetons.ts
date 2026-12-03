/** Règles des jetons : entiers, fictifs, jamais négatifs. */
import { JETONS } from "../data/reglages"

export function miseValide(mise: number, solde: number): boolean {
  return Number.isInteger(mise) && mise >= JETONS.miseMin && mise <= solde
}

/** Gain versé, mise comprise. */
export function calculerGain(mise: number, cote: number): number {
  // La marge compense l'imprécision des flottants (ex. 100 × 2,3 = 229,999…).
  return Math.floor(mise * cote + 1e-9)
}

export function rechargePossible(solde: number): boolean {
  return solde < JETONS.miseMin
}
