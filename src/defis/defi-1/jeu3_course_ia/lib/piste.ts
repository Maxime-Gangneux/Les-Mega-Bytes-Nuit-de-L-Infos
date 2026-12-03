/** Géométrie de l'hippodrome. `couloir` : écart à l'axe, positif vers l'extérieur. */
import { PISTE } from "../data/reglages"

const { droite: L, rayon: R, apresArrivee } = PISTE

export const LONGUEUR = 2 * L + 2 * Math.PI * R

export type PointPiste = { x: number; z: number; cap: number }

const abscisse = (s: number) => (((s + L - apresArrivee) % LONGUEUR) + LONGUEUR) % LONGUEUR

export function dansUnVirage(s: number): boolean {
  const u = abscisse(s)
  return (u >= L && u < L + Math.PI * R) || u >= 2 * L + Math.PI * R
}

export function pointPiste(s: number, couloir: number): PointPiste {
  const u = abscisse(s)
  const r = R + couloir
  let x: number, z: number, dx: number, dz: number
  if (u < L) {
    ;[x, z, dx, dz] = [-L / 2 + u, r, 1, 0]
  } else if (u < L + Math.PI * R) {
    const a = (u - L) / R
    ;[x, z, dx, dz] = [L / 2 + Math.sin(a) * r, Math.cos(a) * r, Math.cos(a), -Math.sin(a)]
  } else if (u < 2 * L + Math.PI * R) {
    ;[x, z, dx, dz] = [L / 2 - (u - L - Math.PI * R), -r, -1, 0]
  } else {
    const a = (u - 2 * L - Math.PI * R) / R
    ;[x, z, dx, dz] = [-L / 2 - Math.sin(a) * r, -Math.cos(a) * r, -Math.cos(a), Math.sin(a)]
  }
  return { x, z, cap: Math.atan2(dx, dz) }
}
