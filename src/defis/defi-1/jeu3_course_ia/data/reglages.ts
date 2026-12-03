import type { Cheval } from "../types"

/** Les six partants, nommés d'après des œuvres pour faire le lien avec le musée. */
export const CHEVAUX: Cheval[] = [
  { id: "joconde", nom: "Joconde Express", casaque: "#facc15", robe: "#7a4a24", style: "regulier", vitesse: 0.62, endurance: 0.68, acceleration: 0.55 },
  { id: "penseur", nom: "Le Penseur", casaque: "#38bdf8", robe: "#2b2523", style: "finisseur", vitesse: 0.6, endurance: 0.74, acceleration: 0.68 },
  { id: "nuit-etoilee", nom: "Nuit Étoilée", casaque: "#a78bfa", robe: "#9a9ea6", style: "finisseur", vitesse: 0.62, endurance: 0.54, acceleration: 0.75 },
  { id: "venus", nom: "Vénus Véloce", casaque: "#f472b6", robe: "#d9c7a7", style: "fonceur", vitesse: 0.72, endurance: 0.45, acceleration: 0.6 },
  { id: "vague", nom: "La Grande Vague", casaque: "#34d399", robe: "#a4532a", style: "fonceur", vitesse: 0.58, endurance: 0.62, acceleration: 0.62 },
  { id: "cri", nom: "Le Cri", casaque: "#f87171", robe: "#4a2c1d", style: "regulier", vitesse: 0.54, endurance: 0.66, acceleration: 0.5 },
]

export const JETONS = {
  depart: 1000,
  miseMin: 10,
  recharge: 500,
  retour: 0.95,
} as const

export const COTES = {
  simulations: 5000,
  tailleLot: 60,
  coteMax: 20,
} as const

/** Hippodrome en anneau : deux lignes droites et deux virages. */
export const PISTE = {
  droite: 44,
  rayon: 17,
  /** Distance entre la ligne d'arrivée et l'entrée du premier virage. */
  apresArrivee: 9,
  demiLargeur: 4.6,
} as const

export const COURSE = {
  pas: 0.1,
  dureeMax: 60,
  vitesse: 7.6,
  places: 3,
  /** Encombrement d'un cheval : deux chevaux ne se chevauchent jamais. */
  longueurCheval: 2.9,
  largeurCheval: 1.15,
  /** Durée simulée après la dernière arrivée, pour que les chevaux continuent à galoper. */
  prolongation: 14,
  /** Écart d'arrivée (secondes) en dessous duquel on déclare une photo-finish. */
  ecartPhoto: 0.12,
} as const

export const ADAPTATION = {
  memoire: 20,
  parisPourConfiance: 5,
  force: 1,
} as const
