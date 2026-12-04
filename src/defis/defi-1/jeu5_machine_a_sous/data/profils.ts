import type { Profil, ProfilId, Symbole } from "../types"

/** Répartit les symboles sur la bande sans les regrouper (l'ordre ne change pas les probabilités). */
function bande(texte: string): Symbole[] {
  return texte.split("") as Symbole[]
}

/**
 * Cotes calibrées par énumération exacte (lib/retour.ts) : retour de ligne ≈ 0,925 pour les deux
 * modes, complété par le tour fantôme (0,025), soit ≈ 0,95.
 */
export const PROFILS: Record<ProfilId, Profil> = {
  normale: {
    id: "normale",
    nom: "Normal",
    resume: "Le jeu classique",
    bande: bande("AEDXBECDEXCWEDBEECDE"),
    triple: { A: 60, B: 35, C: 14, D: 6, E: 4 },
    paire: { A: 4, B: 2.5, C: 2, D: 1.5, E: 1 },
  },
  booster: {
    id: "booster",
    nom: "🚀 Booster",
    resume: "Plus dur, gains énormes",
    bande: bande("AXBXXEXDXWXBXXCXDXEX"),
    triple: { A: 350, B: 60, C: 35, D: 20, E: 12 },
    paire: { A: 7, B: 4.5, C: 4, D: 3, E: 2 },
  },
}

export const REGLAGES = {
  mises: [10, 50, 100, 500],
  miseMin: 10,
  soldeDepart: 1000,
  recharge: 500,
  chanceFantome: 1 / 20,
  cadeauFantome: 0.5,
  chanceGravite: 1 / 9,
  chanceRebelle: 1 / 3,
} as const
