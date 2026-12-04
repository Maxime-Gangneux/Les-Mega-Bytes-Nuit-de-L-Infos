/**
 * Crochetage du coffre du casino : le cadran est une HORLOGE.
 * Le coffre a sa propre heure, entre 23:59:00 et 00:00:00 (la dernière minute avant minuit). Tourner le cadran
 * dans un sens avance l'heure, dans l'autre la recule. La serrure a trois verrous, à trois instants secrets ;
 * le SENS d'arrivée compte (avancer, reculer, avancer), comme dans un vrai coffre.
 *
 * Ce fichier est de la logique pure (aucun import) : il est vérifié seul, hors du navigateur.
 */

/** Durée de l'horloge du coffre (secondes) : de 23:59:00 à 00:00:00. */
export const DUREE = 60
/** Un tour de cadran fait avancer (ou reculer) l'heure de cette durée. */
export const SECONDES_PAR_TOUR = 12
/** Un verrou cède quand l'heure est tenue à ± cette tolérance... */
export const TOLERANCE = 0.6
/** ...pendant cette durée (secondes), après être arrivé dans le bon sens. */
export const MAINTIEN = 1.2
/** À partir de cette distance (secondes), le coffre « sent » le prochain instant (indices). */
export const RAYON_INDICE = 7
export const NB_VERROUS = 3
/** Sens d'arrivée de chaque verrou : 1 = l'heure avance, −1 = l'heure recule. */
export const SENS = [1, -1, 1]

/** Récompenses selon le temps mis (secondes, du premier geste à l'ouverture), en jetons. */
export const GAINS = [
  { jusqua: 40, jetons: 500 },
  { jusqua: 75, jetons: 350 },
  { jusqua: 120, jetons: 250 },
  { jusqua: Infinity, jetons: 150 },
]

const borner = (x, min, max) => Math.min(max, Math.max(min, x))
const dixieme = (x) => Math.round(x * 10) / 10

export function gainPour(secondes) {
  return GAINS.find((g) => secondes <= g.jusqua).jetons
}

/**
 * Tire les trois instants secrets : le premier se trouve en avançant depuis 23:59:00, le deuxième en reculant,
 * le troisième en avançant. Au moins 8 s les séparent, et tous restent dans [4 s ; 56 s].
 * @param {() => number} alea valeur dans [0, 1[
 */
export function tirerCode(alea = Math.random) {
  for (let essai = 0; essai < 500; essai++) {
    const t1 = dixieme(26 + alea() * 24)
    const t2 = dixieme(t1 - (12 + alea() * 10))
    const t3 = dixieme(t2 + (14 + alea() * 10))
    if (t2 >= 4 && t3 <= 56 && Math.abs(t3 - t1) >= 8) return { instants: [t1, t2, t3], sens: [...SENS] }
  }
  return { instants: [44, 20, 34], sens: [...SENS] }
}

/** Heure du coffre : { heure: "23:59:42", dixieme: 3 }. 60 s = minuit. */
export function formaterHeure(temps) {
  const t = borner(temps, 0, DUREE)
  if (t >= DUREE) return { heure: "00:00:00", dixieme: 0 }
  const s = Math.floor(t)
  return { heure: `23:59:${String(s).padStart(2, "0")}`, dixieme: Math.floor((t - s) * 10) }
}

/** Une tentative de crochetage. */
export class Crochetage {
  /** @param {{instants: number[], sens: number[]}} code */
  constructor(code) {
    this.code = code
    this.temps = 0
    this.verrous = 0
    this.maintien = 0
    this.dernierSens = 0
    this.entreeValide = false
    this.dansFenetre = false
    this.commence = false
    /** Secondes écoulées depuis le premier geste. */
    this.duree = 0
  }

  get ouvert() {
    return this.verrous >= NB_VERROUS
  }

  /** Instant du verrou en cours, ou null si tout est ouvert. */
  get cible() {
    return this.ouvert ? null : this.code.instants[this.verrous]
  }

  /**
   * @param {number} deltaTemps déplacement demandé du cadran (secondes d'horloge, signé)
   * @param {number} dt temps réel écoulé (secondes)
   * @returns {{type: "verrou" | "ouvert", numero: number}[]}
   */
  mettreAJour(deltaTemps, dt) {
    const evenements = []
    if (this.ouvert) return evenements
    if (deltaTemps !== 0) this.commence = true
    if (this.commence) this.duree += dt

    const avant = this.temps
    this.temps = borner(this.temps + deltaTemps, 0, DUREE)
    const dx = this.temps - avant
    if (Math.abs(dx) > 1e-9) this.dernierSens = Math.sign(dx)

    const dans = Math.abs(this.temps - this.cible) <= TOLERANCE
    if (dans && !this.dansFenetre) {
      // Entrée dans la fenêtre : elle ne compte que si l'on arrive dans le bon sens
      this.entreeValide = this.dernierSens === this.code.sens[this.verrous]
      this.maintien = 0
    }
    if (!dans) {
      this.maintien = 0
      this.entreeValide = false
    }
    this.dansFenetre = dans

    if (dans && this.entreeValide) {
      this.maintien += dt
      if (this.maintien >= MAINTIEN) {
        this.verrous += 1
        this.maintien = 0
        this.dansFenetre = false
        this.entreeValide = false
        evenements.push({ type: this.ouvert ? "ouvert" : "verrou", numero: this.verrous })
      }
    }
    return evenements
  }

  /** Ce que le joueur peut ressentir : proximité du prochain instant (0 → 1) et avancement du maintien (0 → 1). */
  indice() {
    const cible = this.cible
    if (cible === null) return { proximite: 1, maintien: 1, enPrise: false }
    return {
      proximite: borner(1 - Math.abs(this.temps - cible) / RAYON_INDICE, 0, 1),
      maintien: this.maintien / MAINTIEN,
      enPrise: this.dansFenetre && this.entreeValide,
    }
  }
}
