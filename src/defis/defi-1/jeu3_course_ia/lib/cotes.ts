/** Cotes estimées par simulation de Monte-Carlo (DEFI1.md section 4.1). */
import { COTES, JETONS } from "../data/reglages"
import type { Cote, Partant } from "../types"
import { mulberry32, type Alea } from "./aleatoire"
import { simulerCourse } from "./course"

export type Comptes = { total: number; victoires: number[] }

export const creerComptes = (n: number): Comptes => ({ total: 0, victoires: Array<number>(n).fill(0) })

export function simulerLot(partants: Partant[], alea: Alea, taille: number, comptes: Comptes) {
  for (let k = 0; k < taille; k++) {
    comptes.victoires[simulerCourse(partants, alea, false).ordre[0]]++
    comptes.total++
  }
}

export function calculerCotes({ total, victoires }: Comptes): Cote[] {
  return victoires.map((n) => {
    const probabilite = (n + 1) / (total + victoires.length)
    const brute = Math.max(1, Math.min(COTES.coteMax, JETONS.retour / probabilite))
    return { probabilite, cote: Math.floor(brute * 100) / 100 }
  })
}

/** Calcule par lots, en rendant la main au navigateur entre chaque lot. */
export async function estimerCotes(
  partants: Partant[],
  graine: number,
  options: { signal?: AbortSignal; surProgres?: (fraction: number) => void } = {},
): Promise<Cote[]> {
  const alea = mulberry32(graine)
  const comptes = creerComptes(partants.length)
  while (comptes.total < COTES.simulations) {
    await new Promise((resoudre) => setTimeout(resoudre, 0))
    options.signal?.throwIfAborted()
    simulerLot(partants, alea, Math.min(COTES.tailleLot, COTES.simulations - comptes.total), comptes)
    options.surProgres?.(comptes.total / COTES.simulations)
  }
  return calculerCotes(comptes)
}
