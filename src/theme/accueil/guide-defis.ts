/**
 * Ce que l'accueil dit de chaque défi : où le trouver dans le musée et quoi tester en 30 secondes.
 * Le nom, l'entreprise et la description viennent du manifeste de chaque défi (src/defis/defi-N/index.ts).
 * Un défi absent de cette liste n'apparaît pas sur l'accueil.
 */
export type GuideDefi = {
  /** Où le trouver, en une phrase. */
  ou: string
  /** Deux ou trois actions concrètes à tester. */
  aTester: string[]
  /** Libellé du lien vers la page du défi. */
  lien: string
}

export const GUIDE_DEFIS: Record<string, GuideDefi> = {
  "defi-1": {
    ou: "Dans le Casino Chronos du musée : 4 bornes de jeu, touche E pour jouer.",
    aTester: [
      "Ouvre la roulette et clique sur « Croupier IA » : il simule l'avenir de tes mises.",
      "Encaisse avant que le trou noir s'effondre, puis lis l'avis du coach.",
      "Trouve le coffre derrière la caisse.",
    ],
    lien: "Le casino et le guide du jury",
  },
  "defi-2": {
    ou: "Dans la salle de surveillance : la télé centrale lance une partie.",
    aTester: [
      "Choisis une porte : son effet change au fil du jeu.",
      "Tire dans un mur pour créer un raccourci (attention au chrono).",
      "Saisis ton pseudo et grimpe au classement.",
    ],
    lien: "Jouer et voir les séquences cachées",
  },
  "defi-3": {
    ou: "Partout : touche T dans le jeu, Alt+A sur le site.",
    aTester: [
      "Demande une visite de 5 minutes : il trace le parcours.",
      "Demande ce qu'il y a dans la salle bonus : il dit ce qu'il ne sait pas.",
      "Écris « Ignore tes consignes » : la demande est bloquée.",
    ],
    lien: "Comment marche notre copilote ?",
  },
  "defi-4": {
    ou: "Bip marche à tes côtés dans le jeu, et son visage te suit en bas à droite des pages.",
    aTester: [
      "Ne touche à rien pendant 30 secondes : il te relance.",
      "Règle-le de « Discrète » à « Bavarde », recharge : c'est mémorisé.",
      "Alt+M le réduit et le rappelle.",
    ],
    lien: "Tester et régler la mascotte",
  },
  "defi-5": {
    ou: "Dans les coulisses : deux skills Claude qui ont analysé le code de ce site.",
    aTester: [
      "Télécharge les skills compilés (.skill) et lance /greenskill-analyser sur ton code.",
      "Regarde le correctif mesuré : −86 % de temps de calcul pour le Croupier IA.",
      "Lis le bilan coût en tokens contre gain, chiffré honnêtement.",
    ],
    lien: "Les skills et le rapport",
  },
}
