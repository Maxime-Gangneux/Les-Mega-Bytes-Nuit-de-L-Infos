import { NB_CASES } from "../data/roue"
import type { Alea } from "./aleatoire"
import type { Emplacement } from "./emplacements"
import { EMPLACEMENT_PAR_ID } from "./emplacements"
import { montantMise, type Mise } from "./mises"

/** Un jeton jeté sur la roue : il retombe au hasard sur une alvéole, que la bille ne peut plus atteindre. */
export type Blocage = { numero: number; valeur: number }

/** Nombre de cases où la bille peut tomber. */
export const casesPossibles = (bloque: number | null): number => (bloque === null ? NB_CASES : NB_CASES - 1)

/** Probabilité de gagner d'un emplacement, selon l'alvéole bloquée (les cotes ne changent pas). */
export function probabiliteEmplacement(emplacement: Emplacement, bloque: number | null): number {
  const couvertes = emplacement.numeros.filter((n) => n !== bloque).length
  return couvertes / casesPossibles(bloque)
}

/** Gains attendus (mises comprises) de l'ensemble des mises, pour une alvéole bloquée donnée. */
export function esperanceGains(mises: readonly Mise[], bloque: number | null): number {
  let total = 0
  for (const mise of mises) {
    const e = EMPLACEMENT_PAR_ID.get(mise.emplacement)
    if (e) total += montantMise(mise) * e.cote * probabiliteEmplacement(e, bloque)
  }
  return total
}

/**
 * Alvéole sur laquelle le jeton retombe : uniforme parmi les 38, tirée au lancement du tour,
 * **après** le verrouillage des mises, donc impossible à exploiter.
 * En moyenne, le jeton ne change pas les chances du joueur : il ajoute seulement de la variance
 * (et coûte sa valeur).
 */
export const tirerAlveoleBloquee = (alea: Alea): number => Math.floor(alea() * NB_CASES)
