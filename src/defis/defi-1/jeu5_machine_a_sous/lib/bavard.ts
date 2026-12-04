import { PHRASES } from "../data/phrases"
import type { Tour } from "../types"

/** Réplique de la machine selon le tour et la série en cours. `n` : compteur pour varier. */
export function repliquer(tour: Tour, pertesDeSuite: number, n: number): string {
  const cote = tour.gain / tour.mise
  const liste =
    cote >= 40 ? PHRASES.jackpot
    : cote >= 6 ? PHRASES.gros
    : tour.gain >= tour.mise ? PHRASES.petit
    : pertesDeSuite >= 5 ? PHRASES.longuePerte
    : PHRASES.perte
  return liste[n % liste.length].replace("{n}", String(pertesDeSuite))
}
