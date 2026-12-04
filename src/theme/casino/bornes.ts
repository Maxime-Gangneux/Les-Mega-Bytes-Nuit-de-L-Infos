/**
 * Bornes de jeu du Casino Chronos (scène 3D) : chaque borne ouvre un jeu du défi 1.
 * Les mêmes identifiants sont utilisés par la scène 3D (src/theme/jeu/src/rooms/casino/bornes.js).
 */
export const BORNES = {
  "trou-noir": {
    titre: "Black Hole Crash",
    accroche: "Encaisse avant l'effondrement du trou noir",
  },
  "course-agent": {
    titre: "Course de l'IA",
    accroche: "Devine le cheval vainqueur",
  },
  roulette: {
    titre: "Roulette",
    accroche: "Jette tes jetons, lance la bille",
  },
  "machine-a-sous": {
    titre: "Musée Jackpot",
    accroche: "Tire les rouleaux, tente le jackpot",
  },
  // Télé centrale de la salle de surveillance (jeu du défi 2).
  "laser-game": {
    titre: "Laser Game",
    accroche: "Explore le labyrinthe dans le noir",
  },
} as const

export type BorneId = keyof typeof BORNES

export function estBorne(id: string): id is BorneId {
  return id in BORNES
}

/**
 * Messages envoyés à la scène 3D (fenêtre parente).
 * - chargee : la page est prête, le jeu n'est pas encore lancé (il ne consomme rien) ;
 * - prete : le jeu est lancé et affiché (après le message « activer » de la scène).
 */
export type MessageBorne =
  | { source: "ndi-borne"; jeu: BorneId; type: "chargee" }
  | { source: "ndi-borne"; jeu: BorneId; type: "prete" }
  | { source: "ndi-borne"; jeu: BorneId; type: "quitter" }
  | { source: "ndi-borne"; jeu: BorneId; type: "partie"; gagne: boolean; variationJetons: number }
