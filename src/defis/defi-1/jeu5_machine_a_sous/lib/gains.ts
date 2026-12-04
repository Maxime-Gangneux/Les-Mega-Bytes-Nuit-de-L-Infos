import type { Combinaison, Ligne, Oeuvre, Profil } from "../types"

const OEUVRES: Oeuvre[] = ["A", "B", "C", "D", "E"]

/** Meilleure combinaison de la ligne. Le joker remplace tout trésor, jamais un déchet. */
export function evaluer(ligne: Ligne, profil: Profil): Combinaison | null {
  let meilleure: Combinaison | null = null
  for (const oeuvre of OEUVRES) {
    const [a, b, c] = ligne.map((s) => s === oeuvre || s === "W")
    if (!a || !b) continue
    const nombre = c ? 3 : 2
    const cote = c ? profil.triple[oeuvre] : profil.paire[oeuvre]
    if (cote > 0 && (!meilleure || cote > meilleure.cote)) meilleure = { oeuvre, nombre, cote }
  }
  return meilleure
}

export const calculerGain = (mise: number, cote: number) => Math.floor(mise * cote + 1e-9)
