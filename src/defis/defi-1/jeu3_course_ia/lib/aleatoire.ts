/** Générateur aléatoire dans [0, 1[. */
export type Alea = () => number

/** mulberry32 : petit générateur à graine, suffisant pour des jetons fictifs. */
export function mulberry32(graine: number): Alea {
  let etat = graine >>> 0
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0
    let t = etat
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function graineAleatoire(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}
