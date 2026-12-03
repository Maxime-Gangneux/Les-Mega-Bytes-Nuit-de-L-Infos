/** Props communes aux jeux du défi 1 (contrat de livraison, DEFI1.md section 7.2). */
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

/* Types propres à la Course de l'IA */

export type Style = "fonceur" | "regulier" | "finisseur"

export type Cheval = {
  id: string
  nom: string
  /** Couleur de la casaque du jockey. */
  casaque: string
  robe: string
  style: Style
  /** Caractéristiques de 0 à 1. */
  vitesse: number
  endurance: number
  acceleration: number
}

export type Partant = Cheval & {
  numero: number
  /** Forme du jour, de -1 à 1. */
  forme: number
  /** Gêne ajoutée par les jockeys rivaux (comportement adaptatif), de 0 à 1. */
  marquage: number
  couloirDepart: number
}

export type EtatCheval = { s: number; couloir: number; v: number }

export type Evenement = {
  t: number
  type: "depart" | "tete" | "acceleration" | "faux-pas" | "mi-course" | "ligne-droite" | "arrivee"
  cheval: number
}

export type Course = {
  /** Une image toutes les `COURSE.pas` secondes, un état par cheval. */
  images: EtatCheval[][]
  /** Indices des chevaux, du premier au dernier. */
  ordre: number[]
  /** Temps d'arrivée de chaque cheval, en secondes. */
  temps: number[]
  evenements: Evenement[]
}

export type Cote = {
  probabilite: number
  cote: number
}

