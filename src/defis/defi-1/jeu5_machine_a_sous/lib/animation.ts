/** Trajectoire des rouleaux : calculée après le tirage, elle ne fait que l'illustrer. */
import { PROFILS } from "../data/profils"
import type { Tour } from "../types"

export const CRANS = 20
export const PAS = (Math.PI * 2) / CRANS

export type PlanRouleau = { depart: number; arrivee: number; duree: number; rebelle: boolean }
export type Plan = { rouleaux: PlanRouleau[]; duree: number; suspense: boolean }

export function planifier(tour: Tour, angles: number[], reduit: boolean): Plan {
  const bande = PROFILS[tour.profil].bande
  const [a, b] = [bande[tour.arrets[0]], bande[tour.arrets[1]]]
  // Suspense seulement quand les deux premiers rouleaux forment réellement une paire.
  const suspense = !reduit && a !== "X" && b !== "X" && (a === b || a === "W" || b === "W")
  const rouleaux = tour.arrets.map((cran, i) => {
    const duree = reduit ? 0.35 + i * 0.1 : 0.95 + i * 0.42 + (i === 2 && suspense ? 1.5 : 0)
    const rebelle = !reduit && tour.rebelle === i
    // La gravité inversée et le rouleau rebelle changent le sens, jamais l'arrêt.
    const sens = (tour.gravite ? -1 : 1) * (rebelle ? -1 : 1)
    const tours = reduit ? 1 : Math.round(2 + duree * 1.6)
    const depart = angles[i]
    const cible = cran * PAS
    const tourComplet = Math.PI * 2
    const ecart = ((((cible - depart) * sens) % tourComplet) + tourComplet) % tourComplet
    return { depart, arrivee: depart + sens * (ecart + tours * tourComplet), duree, rebelle }
  })
  return { rouleaux, duree: Math.max(...rouleaux.map((r) => r.duree)) + 0.3, suspense }
}

/** Angle d'un rouleau `t` secondes après le lancement, avec un petit rebond à l'arrêt. */
export function angleA(r: PlanRouleau, t: number): number {
  const x = Math.max(0, Math.min(1, t / r.duree))
  const course = r.arrivee - r.depart
  const doux = 1 - (1 - x) ** 3
  const queue = Math.max(0, (x - 0.8) / 0.2)
  return r.depart + course * doux + Math.sign(course) * PAS * 0.4 * Math.sin(queue * Math.PI) * (1 - queue * 0.5)
}
