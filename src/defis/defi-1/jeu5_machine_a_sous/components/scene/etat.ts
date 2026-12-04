import type { RefObject } from "react"

import type { EffetInterdit } from "../../data/evenements"
import type { Plan } from "../../lib/animation"
import type { Tour } from "../../types"

/** Ce que la 3D lit à chaque image. */
export type Spectacle = {
  angles: number[]
  /** Secondes écoulées depuis le lancement. */
  temps: number
  plan: Plan | null
  tour: Tour | null
  resultat: boolean
  effet: EffetInterdit | null
  /** Instant (`performance.now()`) du dernier appui sur le bouton interdit. */
  debutEffet: number
  secousse: number
}

export type SceneProps = {
  spectacle: RefObject<Spectacle>
  bande: string
  anime: boolean
  visible: boolean
}

/** Vrai si le tour affiché rapporte plus que la mise. */
export const estFete = (s: Spectacle) => s.resultat && !!s.tour && s.tour.gain > s.tour.mise

export const estGrosLot = (s: Spectacle) =>
  s.resultat && !!s.tour && s.tour.gainLigne >= s.tour.mise * 40

/** Durée d'un événement du bouton interdit, en millisecondes. */
export const DUREE_EFFET = 5200

/** Avancement de l'événement en cours, de 0 à 1 ; `null` hors événement. */
export const progresEffet = (s: Spectacle) => (s.effet ? Math.min(1, (performance.now() - s.debutEffet) / DUREE_EFFET) : null)

export const lisser = (x: number) => x * x * (3 - 2 * x)
