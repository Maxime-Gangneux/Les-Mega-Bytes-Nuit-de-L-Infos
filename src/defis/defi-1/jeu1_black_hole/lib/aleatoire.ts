/** Générateur pseudo-aléatoire à graine (mulberry32). Valeur dans [0, 1[. */
export type Alea = () => number

export function creerAlea(graine: number): Alea {
  let etat = graine >>> 0
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0
    let t = etat
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Graine d'une manche, tirée de `crypto.getRandomValues`. */
export function graineSecurisee(): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    return crypto.getRandomValues(new Uint32Array(1))[0]
  }
  return Math.floor(Math.random() * 4294967296)
}
