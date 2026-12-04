/** Roue américaine : 38 cases. Le « 00 » est représenté en interne par 37. */

export const NB_CASES = 38
export const NUMERO_00 = 37

/** Ordre des cases autour de la roue (sens horaire), roue américaine. */
export const ORDRE_ROUE: readonly number[] = [
  0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, NUMERO_00, 27, 10, 25, 29, 12, 8, 19, 31,
  18, 6, 21, 33, 16, 4, 23, 35, 14, 2,
]

const ROUGES: ReadonlySet<number> = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])

export type Couleur = "rouge" | "noir" | "vert"

export function couleurDe(numero: number): Couleur {
  if (numero === 0 || numero === NUMERO_00) return "vert"
  return ROUGES.has(numero) ? "rouge" : "noir"
}

export function libelleNumero(numero: number): string {
  return numero === NUMERO_00 ? "00" : String(numero)
}
