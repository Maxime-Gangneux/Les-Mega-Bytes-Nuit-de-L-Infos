/** Types propres au jeu 3 (Black Hole Crash). */

export type PhaseCrash = "attente" | "en-cours" | "effondre" | "encaisse"

/** Même forme que le contrat de DEFI1.md §7.2, pour s'aligner sur types.ts plus tard. */
export type ResultatPartie = {
  jeu: string
  gagne: boolean
  /** Variation du solde de jetons (négative en cas de perte). */
  variationJetons: number
}

export type JeuProps = {
  className?: string
  /** Appelé à la fin de chaque partie. */
  onPartieTerminee?: (resultat: ResultatPartie) => void
  /** Appelé quand le joueur veut quitter le jeu. */
  onQuitter?: () => void
}

export type PartieHistorique = {
  id: number
  mise: number
  multiplicateur: number
  gagne: boolean
  variation: number
}
