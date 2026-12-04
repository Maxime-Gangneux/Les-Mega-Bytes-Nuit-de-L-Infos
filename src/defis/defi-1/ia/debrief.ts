/**
 * Débrief IA du casino (commun aux 4 jeux du défi 1) : données partagées client / serveur.
 *
 * Principe : les algorithmes locaux de chaque jeu calculent les VRAIS chiffres (probabilités exactes,
 * Monte-Carlo, habitudes du joueur). Le client n'envoie que des nombres et des identifiants de
 * signaux pris dans les listes ci-dessous : aucun texte libre n'atteint le modèle (pas d'injection).
 * Le serveur met ces faits en phrases, puis le modèle (qwen) les explique ; s'il est indisponible,
 * ou s'il cite un chiffre absent des faits, on renvoie le texte local.
 */

export const JEUX_DEBRIEF = ["trou-noir", "course", "roulette", "machine-a-sous"] as const
export type JeuDebrief = (typeof JEUX_DEBRIEF)[number]

/** « solde » : variation signée (+/−) ; « jetons » : montant positif. */
export type Unite = "solde" | "jetons" | "pct" | "x" | "nombre"
export type DefChiffre = { libelle: string; unite: Unite }

export const NOMS_JEUX: Record<JeuDebrief, string> = {
  "trou-noir": "Trou noir (jeu de crash)",
  course: "Course IA (paris hippiques simulés)",
  roulette: "Roulette américaine (38 cases)",
  "machine-a-sous": "Machine à sous Musée Jackpot",
}

/** Retour théorique de chaque jeu (part des mises rendue en moyenne). */
export const RETOURS: Record<JeuDebrief, number> = {
  "trou-noir": 0.95,
  course: 0.95,
  roulette: 36 / 38,
  "machine-a-sous": 0.95,
}

/** Chiffres acceptés pour chaque jeu (toute autre clé est ignorée par le serveur). */
export const CHIFFRES: Record<JeuDebrief, Record<string, DefChiffre>> = {
  "trou-noir": {
    manches: { libelle: "Manches analysées", unite: "nombre" },
    seuilMoyen: { libelle: "Seuil d'encaissement moyen visé", unite: "x" },
    tauxReussite: { libelle: "Part des manches gagnées", unite: "pct" },
    tauxAttendu: { libelle: "Part des manches gagnées attendue par la théorie", unite: "pct" },
    bilan: { libelle: "Bilan sur ces manches", unite: "solde" },
  },
  course: {
    courses: { libelle: "Courses jouées", unite: "nombre" },
    bilan: { libelle: "Bilan sur ces courses", unite: "solde" },
    perteAttendue: { libelle: "Perte attendue par la théorie sur ces mises", unite: "jetons" },
    partFavori: { libelle: "Part des paris sur le cheval le plus joué", unite: "pct" },
    marquage: { libelle: "Marquage de ce cheval par les jockeys IA", unite: "pct" },
  },
  roulette: {
    tours: { libelle: "Tours analysés", unite: "nombre" },
    bilan: { libelle: "Bilan sur ces tours", unite: "solde" },
    perteAttendue: { libelle: "Perte attendue par la théorie sur ces mises", unite: "jetons" },
    chanceTour: { libelle: "Chance que la grille posée gagne au moins une mise par tour", unite: "pct" },
    chanceBenefice: { libelle: "Chance de finir en bénéfice en rejouant cette grille 50 fois (Monte-Carlo)", unite: "pct" },
    chanceRuine: { libelle: "Chance de ne plus pouvoir payer la grille avant la fin (Monte-Carlo)", unite: "pct" },
  },
  "machine-a-sous": {
    tours: { libelle: "Tours analysés", unite: "nombre" },
    bilan: { libelle: "Bilan sur ces tours", unite: "solde" },
    perteAttendue: { libelle: "Perte attendue par la théorie sur ces mises", unite: "jetons" },
    tauxGain: { libelle: "Part des tours qui rapportent plus que la mise (calcul exact)", unite: "pct" },
    chanceBenefice: { libelle: "Chance de finir en bénéfice après 100 tours à cette mise (Monte-Carlo)", unite: "pct" },
    chanceRuine: { libelle: "Chance de vider le solde avant 100 tours à cette mise (Monte-Carlo)", unite: "pct" },
  },
}

/** Signaux repérés par les algorithmes locaux, traduits en faits par le serveur. */
export const SIGNAUX = {
  poursuite: "Le joueur augmente sa mise après une perte (il cherche à « se refaire »).",
  martingale: "Le joueur double sa mise après une perte : c'est la martingale.",
  "vise-haut": "Après une perte, le joueur vise un multiplicateur plus élevé.",
  "pertes-suite": "Le joueur vient d'enchaîner au moins trois pertes.",
  chanceux: "Le joueur a gagné plus que ce que prévoit la théorie : de la chance passagère.",
  malchanceux: "Le joueur a perdu plus que ce que prévoit la théorie : de la malchance, le jeu ne se « rattrape » pas.",
  "serie-couleur": "Une même couleur vient de sortir plusieurs fois de suite ; la bille n'a pas de mémoire.",
  tapis: "Le joueur a déjà misé tout son solde d'un coup.",
  booster: "Le joueur utilise le mode Booster : gains plus rares mais plus gros, même retour moyen.",
  "presque-gagne": "Le joueur a vu des « presque gagnés » ; ils sont prévus par la bande et n'annoncent aucun gain.",
  "favori-marque": "Le joueur parie souvent sur le même cheval, et les jockeys IA le marquent davantage.",
} as const
export type Signal = keyof typeof SIGNAUX

export type DemandeDebrief = { jeu: JeuDebrief; chiffres: Record<string, number>; signaux: Signal[] }

export type ReponseDebrief = {
  texte: string
  /** « ia » : texte du modèle, vérifié ; « local » : texte de repli construit sans IA. */
  source: "ia" | "local"
  /** Faits transmis au modèle (affichés pour la transparence). */
  faits: string[]
  notice?: string
  ms: number
}
