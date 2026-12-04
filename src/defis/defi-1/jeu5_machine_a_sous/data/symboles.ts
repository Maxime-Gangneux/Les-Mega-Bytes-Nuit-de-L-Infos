import type { Symbole } from "../types"

export type Fiche = { nom: string; etoiles: number; phrase: string; couleur: string }

/** Cinq trésors du musée, du plus précieux au plus modeste, un joker et des déchets. */
export const SYMBOLES: Record<Symbole, Fiche> = {
  A: { nom: "Couronne royale", etoiles: 5, phrase: "La pièce la plus précieuse de la collection.", couleur: "#fbbf24" },
  B: { nom: "Masque d'or", etoiles: 4, phrase: "Un trésor très rare.", couleur: "#f59e0b" },
  C: { nom: "Lingots d'or", etoiles: 3, phrase: "La réserve du coffre.", couleur: "#eab308" },
  D: { nom: "Vase précieux", etoiles: 2, phrase: "Fragile, mais recherché.", couleur: "#38bdf8" },
  E: { nom: "Pièce antique", etoiles: 1, phrase: "Modeste, mais elle compte.", couleur: "#d6a05c" },
  W: { nom: "Joker", etoiles: 0, phrase: "Remplace n'importe quel trésor.", couleur: "#e879f9" },
  X: { nom: "Déchet", etoiles: 0, phrase: "Ne vaut rien et bloque le gain.", couleur: "#6b7280" },
}
