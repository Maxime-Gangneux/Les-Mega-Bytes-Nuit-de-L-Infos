import { NUMERO_00 } from "../data/roue"
import type { Emplacement } from "./emplacements"

/**
 * Plan du tapis, en unités de la scène 3D (le tapis est posé à plat, y = 0, centre en x = 0).
 * Colonne 0 : le 0 et le 00 · colonnes 1 à 12 : les numéros · colonne 13 : les « 2 contre 1 ».
 * Lignes 0 à 2 : les numéros (3-6-9… en haut) · ligne 3 : douzaines · ligne 4 : chances simples.
 */
export const C = 0.62
export const MARGE = 0.4
export const LARGEUR = 14 * C + 2 * MARGE
export const HAUTEUR = 5 * C + 2 * MARGE
/** Décalage en z du centre du tapis (les lignes vont de −1,5 C à +3,5 C). */
export const CENTRE_Z = 1.0 * C

export const xCol = (k: number): number => (k - 6.5) * C
export const zRang = (r: number): number => (r - 1) * C

const colonneDe = (n: number) => Math.ceil(n / 3)
const rangDe = (n: number) => 2 - ((n - 1) % 3)

export type Zone = { x: number; z: number; largeur: number; profondeur: number }

/** Centre et taille de la case d'un numéro (0 et 00 occupent chacun une demi-colonne). */
export function zoneNumero(n: number): Zone {
  if (n === NUMERO_00) return { x: xCol(0), z: -0.75 * C, largeur: C, profondeur: 1.5 * C }
  if (n === 0) return { x: xCol(0), z: 0.75 * C, largeur: C, profondeur: 1.5 * C }
  return { x: xCol(colonneDe(n)), z: zRang(rangDe(n)), largeur: C, profondeur: C }
}

export type Cible = Zone & {
  id: string
  /** Hauteur de la cible : les petites cibles sont au-dessus des grandes, donc prioritaires au clic. */
  y: number
}

const TAILLE_PETITE = 0.2

export function cibleEmplacement(e: Emplacement): Cible {
  const n = e.numeros
  const petite = (x: number, z: number, y: number, taille = TAILLE_PETITE): Cible => ({
    id: e.id, x, z, y, largeur: taille, profondeur: taille,
  })
  const grande = (zone: Zone): Cible => ({ id: e.id, y: 0.004, ...zone, largeur: zone.largeur * 0.96, profondeur: zone.profondeur * 0.96 })

  switch (e.type) {
    case "plein":
      return grande(zoneNumero(n[0]))
    case "cheval": {
      const nombres = [...n].sort((x, y) => x - y)
      const [p, q] = nombres
      if (p === 0 && q === NUMERO_00) return petite(xCol(0), 0, 0.012) // 0-00
      if (p === 0 && q === 1) return petite(xCol(0.5), zRang(2), 0.012)
      if (p === 0 && q === 2) return petite(xCol(0.5), 0.25 * C, 0.012)
      if (p === 2 && q === NUMERO_00) return petite(xCol(0.5), -0.25 * C, 0.012)
      if (p === 3 && q === NUMERO_00) return petite(xCol(0.5), zRang(0), 0.012)
      if (q - p === 1) return petite(xCol(colonneDe(p)), (zRang(rangDe(p)) + zRang(rangDe(q))) / 2, 0.012)
      return petite((xCol(colonneDe(p)) + xCol(colonneDe(q))) / 2, zRang(rangDe(p)), 0.012)
    }
    case "transversale": {
      const nombres = [...n].sort((x, y) => x - y)
      if (nombres.includes(NUMERO_00) && nombres.includes(0)) return petite(xCol(0.5), 0, 0.024) // 0-00-2
      if (nombres.includes(0)) return petite(xCol(0.5), 0.5 * C, 0.024) // 0-1-2
      if (nombres.includes(NUMERO_00)) return petite(xCol(0.5), -0.5 * C, 0.024) // 00-2-3
      return petite(xCol(colonneDe(nombres[0])), 1.5 * C, 0.016)
    }
    case "carre": {
      const p = Math.min(...n)
      return petite(xCol(colonneDe(p) + 0.5), p % 3 === 1 ? 0.5 * C : -0.5 * C, 0.02, 0.22)
    }
    case "sixain": {
      const p = Math.min(...n)
      return petite(xCol(colonneDe(p) + 0.5), 1.5 * C, 0.016)
    }
    case "douzaine": {
      const d = Number(e.id.split("-")[1]) - 1
      return grande({ x: xCol(4 * d + 2.5), z: zRang(3), largeur: 4 * C, profondeur: C })
    }
    case "colonne": {
      const c = Number(e.id.split("-")[1])
      return grande({ x: xCol(13), z: zRang(c === 1 ? 2 : c === 2 ? 1 : 0), largeur: C, profondeur: C })
    }
    case "chance-simple": {
      const j = ["manque", "pair", "rouge", "noir", "impair", "passe"].indexOf(e.id)
      return grande({ x: xCol(1.5 + 2 * j), z: zRang(4), largeur: 2 * C, profondeur: C })
    }
  }
}
