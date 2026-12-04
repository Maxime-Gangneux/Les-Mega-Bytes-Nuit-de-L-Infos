import type { Alea } from "./aleatoire"
import { EMPLACEMENTS } from "./emplacements"
import { tirerAlveoleBloquee } from "./blocage"
import { resoudre, tirerNumero } from "./roulette"
import type { Mise } from "./mises"

export type StatsEmplacement = {
  id: string
  tours: number
  gagnes: number
  /** Fréquence de gain observée. */
  frequence: number
  /** Retour observé : gains versés ÷ mises. */
  retour: number
}

/**
 * Joue `nbTours` tours en misant 100 jetons sur CHAQUE emplacement, séparément,
 * avec le même simulateur que la vraie manche. Sert à vérifier fréquences et retours.
 */
export function simulerEmplacements(alea: Alea, nbTours: number, avecJeton = false): StatsEmplacement[] {
  const mises: Mise[] = EMPLACEMENTS.map((e) => ({ emplacement: e.id, jetons: [100] }))
  const gagnes = new Array<number>(EMPLACEMENTS.length).fill(0)
  const gains = new Array<number>(EMPLACEMENTS.length).fill(0)
  for (let t = 0; t < nbTours; t++) {
    const bloque = avecJeton ? tirerAlveoleBloquee(alea) : null
    const r = resoudre(mises, tirerNumero(alea, bloque))
    r.lignes.forEach((l, i) => {
      if (l.gagne) gagnes[i]++
      gains[i] += l.gain
    })
  }
  return EMPLACEMENTS.map((e, i) => ({
    id: e.id,
    tours: nbTours,
    gagnes: gagnes[i],
    frequence: gagnes[i] / nbTours,
    retour: gains[i] / (nbTours * 100),
  }))
}

export type ResumeSessions = {
  sessions: number
  tours: number
  soldeMedian: number
  /** Solde atteint ou dépassé dans 95 % des sessions. */
  pireCas5: number
  /** Solde atteint ou dépassé dans 5 % des sessions. */
  meilleurCas5: number
  /** Part des sessions terminées avec un solde supérieur au solde de départ. */
  probabiliteGain: number
}

/**
 * Simulateur d'avenir : rejoue la même grille de mises sur `tours` tours, `sessions` fois.
 * Un jeton jeté sur la roue éventuel est payé à chaque tour et retombe au hasard. Une session s'arrête quand le solde ne permet plus
 * de rejouer la grille entière.
 */
export function simulerSessions(
  alea: Alea,
  mises: readonly Mise[],
  soldeDepart: number,
  sessions: number,
  tours: number,
  valeurJeton: number | null = null
): ResumeSessions {
  const finals: number[] = []
  const totalGrille = mises.reduce((a, m) => a + m.jetons.reduce((x, y) => x + y, 0), 0) + (valeurJeton ?? 0)
  for (let s = 0; s < sessions; s++) {
    let solde = soldeDepart
    for (let t = 0; t < tours && solde >= totalGrille && totalGrille > 0; t++) {
      const bloque = valeurJeton !== null ? tirerAlveoleBloquee(alea) : null
      solde += resoudre(mises, tirerNumero(alea, bloque)).variation - (valeurJeton ?? 0)
    }
    finals.push(solde)
  }
  finals.sort((a, b) => a - b)
  const quantile = (p: number) => finals[Math.min(finals.length - 1, Math.floor(p * finals.length))]
  return {
    sessions,
    tours,
    soldeMedian: quantile(0.5),
    pireCas5: quantile(0.05),
    meilleurCas5: quantile(0.95),
    probabiliteGain: finals.filter((f) => f > soldeDepart).length / finals.length,
  }
}
