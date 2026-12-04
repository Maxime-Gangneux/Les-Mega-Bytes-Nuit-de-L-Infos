/** Rejeu d'une course déjà tirée : correspondance entre temps réel et temps de course (avec ralenti). */
import { COURSE } from "../data/reglages"
import type { Course, EtatCheval } from "../types"

export const DECOMPTE = 1.8
/** Rejeu accéléré : une course dure une douzaine de secondes, sans aucun ralenti. */
export const ACCELERATION = 2.05

export function creerRelecture(course: Course) {
  const premier = course.temps[course.ordre[0]]
  const fin = premier + 1.3
  const duree = DECOMPTE + fin / ACCELERATION
  /** Temps de course (négatif pendant le décompte) pour un temps réel écoulé. */
  const tempsCourse = (reel: number) => (reel < DECOMPTE ? reel - DECOMPTE : (reel - DECOMPTE) * ACCELERATION)
  return { duree, fin, premier, tempsCourse }
}

export type Relecture = ReturnType<typeof creerRelecture>

/** État d'un cheval à l'instant `t`, interpolé entre deux images, prolongé au-delà de la dernière. */
export function etatA(course: Course, i: number, t: number): EtatCheval {
  const dernier = course.images.length - 1
  const x = Math.max(0, Math.min(dernier, t / COURSE.pas))
  const k = Math.floor(x)
  const a = course.images[k][i]
  const b = course.images[Math.min(dernier, k + 1)][i]
  const f = x - k
  const reste = Math.max(0, t - dernier * COURSE.pas)
  return { s: a.s + (b.s - a.s) * f + b.v * reste, couloir: a.couloir + (b.couloir - a.couloir) * f, v: a.v + (b.v - a.v) * f }
}

/** Classement à l'instant `t` : les arrivés d'abord, dans leur ordre d'arrivée. */
export function classementA(course: Course, t: number): number[] {
  const cle = (i: number) => (course.temps[i] <= t ? 1e6 - course.temps[i] : etatA(course, i, t).s)
  return course.ordre.slice().sort((a, b) => cle(b) - cle(a))
}
