/**
 * Types du jeu 4 (Roulette).
 * `JeuId`, `ResultatPartie` et `JeuProps` reprennent le contrat de DEFI1.md §7.2.
 */

export type JeuId = "trou-noir" | "population" | "course-agent" | "roulette" | "machine-a-sous"

export type ResultatPartie = {
  jeu: JeuId
  gagne: boolean
  /** Variation du solde de jetons (négative en cas de perte). */
  variationJetons: number
}

export type JeuProps = {
  className?: string
  /** Appelé à la fin de chaque partie. */
  onPartieTerminee?: (resultat: ResultatPartie) => void
  /** Appelé quand le joueur veut quitter le jeu (ex. : s'éloigner de la borne). */
  onQuitter?: () => void
}

/** Phases d'une manche : `attente` (mises) → `en-cours` (bille) → `resultat`. */
export type PhaseManche = "attente" | "en-cours" | "resultat"
