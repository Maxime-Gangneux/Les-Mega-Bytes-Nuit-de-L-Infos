import { NB_CASES } from "../data/roue"
import { creerAlea } from "./aleatoire"

/**
 * Trajectoire de la bille. Le tirage est déjà fait : la bille est calculée pour **finir dans la case
 * tirée** (c'est de l'illustration). Tous les angles sont en radians, dans le sens trigonométrique
 * vu de dessus ; la roue tourne dans le sens positif, la bille dans le sens inverse.
 */

export const RAYON_PISTE = 1.3
export const RAYON_ALVEOLES = 0.8
export const PAS_CASE = (2 * Math.PI) / NB_CASES
export const HAUTEUR_ALVEOLES = 0.075
const VITESSE_ROUE = 1.2

export type EtatBille = {
  /** Angle de la roue (absolu). */
  angleRoue: number
  /** Angle de la bille dans le repère du monde. */
  angleBille: number
  rayon: number
  hauteur: number
}

/** Fenêtre pendant laquelle on peut taper : la bille tourne encore vite sur la piste (part de la durée). */
export const FENETRE_TAPE = 0.45

export type Trajectoire = {
  duree: number
  /** Sens de la bille par rapport à la roue : 1 au lancement, inversé à chaque tape. */
  sens: 1 | -1
  /** Angle de la case visée dans le repère de la roue. */
  angleCase: number
  /** Vitesse angulaire de la roue à l'arrêt de la bille. */
  vitesseFinale: number
  /** Vitesse angulaire de la roue à l'instant t. */
  vitesseRoueA: (t: number) => number
  etatA: (t: number) => EtatBille
}

type Parametres = {
  /** Position de la case tirée dans `ORDRE_ROUE`. */
  indexCase: number
  graine: number
  /** Angle de la roue au lancement, pour garder une rotation continue. */
  angleRoueDepart: number
  duree?: number
  /** Vitesse de la roue au départ (pour rester continu après une tape). */
  vitesseRoue?: number
  /**
   * Tape : la bille repart depuis sa position actuelle (`relDepart`, relative à la roue), dans le sens
   * `sens`, avec `tours` tours de piste : plus fort que le lancement précédent.
   */
  reprise?: { relDepart: number; sens: 1 | -1; tours: number }
}

const lisse = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/** Hauteur de la cuvette à un rayon donné (la piste de la bille est inclinée). */
export function hauteurCuvette(r: number): number {
  if (r <= 1.0) return 0.05
  return 0.05 + Math.min(r - 1.0, 0.45) * 0.55
}

export function construireTrajectoire({
  indexCase, graine, angleRoueDepart, duree = 8, vitesseRoue = VITESSE_ROUE, reprise,
}: Parametres): Trajectoire {
  const alea = creerAlea(graine)
  const angleCase = indexCase * PAS_CASE
  const sens = reprise?.sens ?? 1
  let delta: number
  if (reprise) {
    // On part de la position actuelle de la bille : reste d'un tour pour s'aligner, plus des tours entiers.
    const alignement = (((sens * (reprise.relDepart - angleCase)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
    delta = alignement + 2 * Math.PI * Math.round(reprise.tours + alea())
  } else {
    delta = (5 + alea() * 3) * 2 * Math.PI // tours de piste parcourus par la bille, relativement à la roue
  }
  const tCapture = 0.78 * duree // la bille quitte la piste
  const tDescente = 0.6 * duree // la bille commence à glisser vers la roue
  const phaseSaut = alea() * 2 * Math.PI
  const sautsAmplitude = (1.4 + alea() * 1.6) * PAS_CASE // la bille saute par-dessus 1 à 3 cases

  const angleRoueA = (t: number) => {
    const u = t / duree
    return angleRoueDepart + vitesseRoue * duree * (u - 0.3 * u * u)
  }
  const vitesseRoueA = (t: number) => vitesseRoue * (1 - 0.6 * (t / duree))
  const vitesseFinale = vitesseRoue * 0.4

  const etatA = (tBrut: number): EtatBille => {
    const t = Math.min(Math.max(tBrut, 0), duree)
    const angleRoue = angleRoueA(t)

    // Angle de la bille relatif à la roue : il décroît jusqu'à la capture, puis la bille reste dans sa case.
    const reste = Math.max(0, 1 - t / tCapture)
    let rel = angleCase + sens * delta * Math.pow(reste, 2.2)
    let sautHauteur = 0
    if (t > tCapture) {
      const s = (t - tCapture) / (duree - tCapture)
      const env = Math.pow(1 - s, 2)
      rel += sautsAmplitude * env * Math.sin(9 * Math.PI * s + phaseSaut) * Math.sin(Math.PI * s)
      sautHauteur = 0.1 * env * Math.abs(Math.sin(7 * Math.PI * s))
    }

    let rayon = RAYON_PISTE
    if (t > tDescente) rayon = RAYON_PISTE + (0.95 - RAYON_PISTE) * lisse((t - tDescente) / (tCapture - tDescente))
    if (t > tCapture) rayon = 0.95 + (RAYON_ALVEOLES - 0.95) * lisse((t - tCapture) / 0.6)

    const hauteur = Math.max(hauteurCuvette(rayon), HAUTEUR_ALVEOLES) + 0.035 + sautHauteur
    return { angleRoue, angleBille: angleRoue + rel, rayon, hauteur }
  }

  return { duree, sens, angleCase, vitesseFinale, vitesseRoueA, etatA }
}
