import type { Alea } from "./aleatoire"

/** Retour théorique au joueur. */
export const RETOUR = 0.95
export const MULTIPLICATEUR_MAX = 100
/** m(t) = exp(VITESSE × t), t en secondes. */
export const VITESSE = 0.15
export const MISE_MIN = 10
export const AUTO_MIN = 1.01

/** Arrondi à l'inférieur à deux décimales. */
export function floor2(x: number): number {
  return Math.floor(x * 100 + 1e-9) / 100
}

function borner(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x))
}

/** Tire le multiplicateur d'effondrement M : P(M ≥ m) = 0,95 / m pour 1 < m ≤ 100. */
export function tirerEffondrement(alea: Alea): number {
  const u = 1 - alea() // ]0, 1]
  return borner(floor2(RETOUR / u), 1, MULTIPLICATEUR_MAX)
}

/** Multiplicateur affiché au temps t (secondes). */
export function multiplicateurA(t: number): number {
  if (t <= 0) return 1
  return Math.min(MULTIPLICATEUR_MAX, floor2(Math.exp(VITESSE * t)))
}

/** Probabilité théorique d'atteindre le multiplicateur m (avant effondrement). */
export function probabiliteAtteindre(m: number): number {
  if (m <= 1) return 1
  return Math.min(1, RETOUR / m)
}

/** Gain versé (mise comprise). */
export function gainPour(mise: number, multiplicateur: number): number {
  return Math.floor(mise * multiplicateur)
}

export type Manche = {
  /** M : tiré avant la manche, jamais affiché avant la fin. */
  effondrement: number
  /** Seuil d'encaissement automatique choisi par le joueur. */
  auto: number | null
}

export type Evaluation =
  | { statut: "en-cours"; multiplicateur: number }
  | { statut: "effondre"; multiplicateur: number }
  | { statut: "encaisse"; multiplicateur: number }

/**
 * État de la manche au temps t. Fonction pure du temps : un onglet en arrière-plan
 * ne change donc pas le résultat. L'encaissement automatique (seuil choisi, ou 100)
 * est valide s'il est ≤ M.
 */
export function evaluer(manche: Manche, t: number): Evaluation {
  const m = multiplicateurA(t)
  const seuilAuto = Math.min(manche.auto ?? MULTIPLICATEUR_MAX, MULTIPLICATEUR_MAX)
  if (seuilAuto > 1 && seuilAuto <= manche.effondrement && m >= seuilAuto) {
    return { statut: "encaisse", multiplicateur: seuilAuto }
  }
  if (manche.effondrement <= 1 || m > manche.effondrement) {
    return { statut: "effondre", multiplicateur: manche.effondrement }
  }
  return { statut: "en-cours", multiplicateur: m }
}

/** Démontage en pleine manche : mise perdue, sauf encaissement automatique choisi ≤ M. */
export function multiplicateurAuDemontage(manche: Manche): number | null {
  if (manche.auto !== null && manche.auto > 1 && manche.auto <= manche.effondrement) {
    return manche.auto
  }
  return null
}
