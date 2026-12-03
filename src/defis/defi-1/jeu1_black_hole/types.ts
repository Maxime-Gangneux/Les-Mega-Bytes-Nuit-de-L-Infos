/**
 * Types du jeu 1 (Black Hole Crash).
 * `JeuId`, `ResultatPartie` et `JeuProps` reprennent exactement le contrat de DEFI1.md §7.2 :
 * à remplacer par un import de `../types` quand ce fichier commun existera.
 */

export type JeuId = "trou-noir" | "population" | "course-agent"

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

/** Phases d'une manche (DEFI1.md §4.1, la phase « mise » est la saisie du formulaire). */
export type PhaseManche = "attente" | "en-cours" | "resultat"

/** Une manche terminée, conservée dans l'historique du joueur. */
export type MancheHistorique = {
  mise: number
  /** Multiplicateur d'encaissement (ou seuil automatique visé en cas de perte), `null` si inconnu. */
  cible: number | null
  /** Multiplicateur d'effondrement, révélé après la manche. */
  effondrement: number
  gagne: boolean
  variationJetons: number
}
