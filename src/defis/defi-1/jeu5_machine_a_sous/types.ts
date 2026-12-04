export type JeuId = "machine-a-sous"

export type ResultatPartie = { jeu: JeuId; gagne: boolean; variationJetons: number }

/** Props communes aux jeux du défi 1 (contrat de livraison, DEFI1.md section 7.2). */
export type JeuProps = {
  className?: string
  onPartieTerminee?: (resultat: ResultatPartie) => void
  onQuitter?: () => void
}

/** A à E : trésors, du plus précieux au plus commun ; W : joker ; X : déchet. */
export type Symbole = "A" | "B" | "C" | "D" | "E" | "W" | "X"
export type Oeuvre = Exclude<Symbole, "W" | "X">

export type ProfilId = "normale" | "booster"

export type Profil = {
  id: ProfilId
  nom: string
  resume: string
  /** Bande de 20 positions, identique sur les trois rouleaux. */
  bande: Symbole[]
  /** Cote pour trois symboles (gain total, mise comprise). */
  triple: Record<Oeuvre, number>
  /** Cote pour deux symboles sur les rouleaux 1 et 2. */
  paire: Record<Oeuvre, number>
}

export type Ligne = [Symbole, Symbole, Symbole]
export type Combinaison = { oeuvre: Oeuvre; nombre: 2 | 3; cote: number }

export type Tour = {
  profil: ProfilId
  mise: number
  /** Position d'arrêt de chaque rouleau sur la bande. */
  arrets: [number, number, number]
  combinaison: Combinaison | null
  gainLigne: number
  /** Cadeau du tour hanté (0 hors tour fantôme). */
  cadeauFantome: number
  fantome: boolean
  /** Effets purement visuels, tirés avec le tour. */
  gravite: boolean
  rebelle: 0 | 1 | 2 | null
  gain: number
}
