/** Chiffres exacts d'un profil, par énumération des 20³ = 8000 arrêts possibles. */
import { REGLAGES } from "../data/profils"
import type { Profil } from "../types"
import { evaluer } from "./gains"

export function analyser(profil: Profil) {
  const { bande } = profil
  let retourLigne = 0
  let payants = 0
  let gagnants = 0
  let total = 0
  for (const a of bande) {
    for (const b of bande) {
      for (const c of bande) {
        const cote = evaluer([a, b, c], profil)?.cote ?? 0
        retourLigne += cote
        if (cote > 0) payants++
        if (cote > 1) gagnants++
        total++
      }
    }
  }
  retourLigne /= total
  const retour = retourLigne + REGLAGES.chanceFantome * REGLAGES.cadeauFantome
  return { retourLigne, retour, tauxPayant: payants / total, tauxGain: gagnants / total }
}
