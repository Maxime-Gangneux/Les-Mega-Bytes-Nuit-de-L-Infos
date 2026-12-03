/**
 * Logique pure de Black Hole Crash : aucun React, aléa injectable.
 *
 * Loi : le trou noir s'effondre au multiplicateur M = 0,96 / U, avec U tiré
 * uniformément dans ]0 ; 1]. La probabilité d'atteindre ×m vaut donc 0,96 / m
 * (4 % d'avantage de la maison) : plus on monte, plus c'est risqué.
 */

export type Alea = () => number

export const AVANTAGE_MAISON = 0.04
export const MULTIPLICATEUR_MAX = 1000
/** Vitesse de croissance : le multiplicateur vaut DEPART × exp(VITESSE × secondes). */
export const VITESSE = 0.15
/** Multiplicateur de départ de chaque manche. */
export const MULTIPLICATEUR_DEPART = 1
export const SEUIL_AUTO_MIN = 1.01

/** Tire à l'avance le multiplicateur auquel le trou noir s'effondre (≥ 1,00). */
export function tirerPointEffondrement(alea: Alea = Math.random): number {
  const u = 1 - alea() // ]0 ; 1]
  const brut = (1 - AVANTAGE_MAISON) / u
  return Math.min(MULTIPLICATEUR_MAX, Math.max(1, Math.floor(brut * 100) / 100))
}

export function multiplicateurA(secondes: number): number {
  return MULTIPLICATEUR_DEPART * Math.exp(VITESSE * Math.max(0, secondes))
}

export function tempsPour(multiplicateur: number): number {
  return Math.log(Math.max(MULTIPLICATEUR_DEPART, multiplicateur) / MULTIPLICATEUR_DEPART) / VITESSE
}

/** Probabilité d'atteindre au moins ×m (affichée dans les règles). */
export function probabiliteAtteindre(multiplicateur: number): number {
  if (multiplicateur <= 1) return 1
  return Math.min(1, (1 - AVANTAGE_MAISON) / multiplicateur)
}

/** Instabilité visuelle 0..1, fonction du multiplicateur seul (ne révèle pas le point d'effondrement). */
export function instabilite(multiplicateur: number): number {
  return Math.min(1, Math.max(0, 1 - 1 / Math.sqrt(Math.max(1, multiplicateur))))
}

export function gainPour(mise: number, multiplicateur: number): number {
  return Math.floor(mise * multiplicateur)
}

export function miseValide(mise: number, solde: number): boolean {
  return Number.isInteger(mise) && mise >= 1 && mise <= solde
}

export function seuilAutoValide(seuil: number): boolean {
  return Number.isFinite(seuil) && seuil >= SEUIL_AUTO_MIN && seuil <= MULTIPLICATEUR_MAX
}

export type IssueManche = {
  gagne: boolean
  /** Multiplicateur final : encaissement, ou point d'effondrement en cas de perte. */
  multiplicateur: number
  gain: number
  variation: number
}

/**
 * Résout une manche. `encaisseA` = multiplicateur auquel le joueur encaisse
 * (null s'il n'encaisse jamais). Gagné seulement si on encaisse avant l'effondrement.
 */
export function resoudreManche(mise: number, effondrementA: number, encaisseA: number | null): IssueManche {
  if (encaisseA !== null && encaisseA >= MULTIPLICATEUR_DEPART && encaisseA < effondrementA) {
    const gain = gainPour(mise, encaisseA)
    return { gagne: gain > mise, multiplicateur: encaisseA, gain, variation: gain - mise }
  }
  return { gagne: false, multiplicateur: effondrementA, gain: 0, variation: -mise }
}
