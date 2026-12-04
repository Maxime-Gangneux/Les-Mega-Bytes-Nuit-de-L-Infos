/**
 * Croupier-statisticien (composante IA de la roulette) : un algorithme local, sans modèle externe.
 *  1. Il simule l'avenir de la grille posée (Monte-Carlo, même tirage que la vraie manche).
 *  2. Il lit l'historique du joueur pour repérer les pièges classiques (biais du joueur, martingale,
 *     poursuite des pertes) et les explique avec les vraies probabilités.
 * Honnête par construction : il ne connaît jamais le prochain numéro et ne le prétend pas.
 * Fonctions pures, aléa injectable : vérifiables hors navigateur.
 */
import { NB_CASES, couleurDe } from "../data/roue"
import { NUMERATEUR_COTE, SIMULATION } from "../data/reglages"
import type { Signal } from "../../ia/debrief"
import type { Alea } from "./aleatoire"
import { EMPLACEMENT_PAR_ID } from "./emplacements"
import { formaterJetons, formaterPourcentage } from "./format"
import { totalMises, type Mise } from "./mises"
import { resoudre, tirerNumero } from "./roulette"
import type { Tirage } from "./stockage"

/** Retour théorique de toutes les mises : 36/38. */
export const RETOUR_THEORIQUE = NUMERATEUR_COTE / NB_CASES

export type AvenirGrille = {
  tours: number
  sessions: number
  /** Chance de gagner au moins une mise sur un tour. */
  chanceTour: number
  /** Perte moyenne attendue sur un tour. */
  perteMoyenneTour: number
  /** Part des sessions qui finissent en bénéfice. */
  chanceBenefice: number
  /** Part des sessions où le solde ne suffit plus pour rejouer la grille. */
  chanceRuine: number
  /** Solde final médian. */
  soldeMedian: number
}

/**
 * Rejoue la même grille `tours` fois, sur `sessions` sessions indépendantes, depuis le solde actuel.
 * Une session s'arrête quand le solde ne permet plus de payer la grille.
 */
export function simulerAvenir(mises: readonly Mise[], solde: number, alea: Alea, sessions: number = SIMULATION.sessions, tours: number = SIMULATION.tours): AvenirGrille | null {
  const mise = totalMises(mises)
  if (mise <= 0) return null
  const couverts = new Set<number>()
  for (const m of mises) EMPLACEMENT_PAR_ID.get(m.emplacement)?.numeros.forEach((n) => couverts.add(n))
  // Éco-conception (GreenSkill) : la grille ne change pas pendant la simulation, donc chaque numéro donne
  // toujours le même résultat. On le calcule une fois pour les 38 cases au lieu de 250 000 fois.
  const variationParNumero = Array.from({ length: NB_CASES }, (_, numero) => resoudre(mises, numero).variation)

  const finals: number[] = []
  let benefices = 0
  let ruines = 0
  for (let s = 0; s < sessions; s++) {
    let argent = solde
    for (let t = 0; t < tours; t++) {
      if (argent < mise) {
        ruines++
        break
      }
      argent += variationParNumero[tirerNumero(alea)]
    }
    if (argent > solde) benefices++
    finals.push(argent)
  }
  finals.sort((a, b) => a - b)
  return {
    tours,
    sessions,
    chanceTour: couverts.size / NB_CASES,
    perteMoyenneTour: mise * (1 - RETOUR_THEORIQUE),
    chanceBenefice: benefices / sessions,
    chanceRuine: ruines / sessions,
    soldeMedian: finals[Math.floor(sessions / 2)],
  }
}

export type Remarque = { id: string; texte: string }

/** Plus longue série de la même couleur à la fin de l'historique. */
function serieCouleur(tirages: readonly Tirage[]): { couleur: string; longueur: number } | null {
  if (tirages.length === 0) return null
  const derniere = couleurDe(tirages[tirages.length - 1].numero)
  if (derniere === "vert") return null
  let longueur = 0
  for (let i = tirages.length - 1; i >= 0 && couleurDe(tirages[i].numero) === derniere; i--) longueur++
  return { couleur: derniere, longueur }
}

/** Observe les habitudes du joueur et les explique. Ne dit jamais quoi jouer. */
export function observerJoueur(tirages: readonly Tirage[]): Remarque[] {
  const remarques: Remarque[] = []
  const serie = serieCouleur(tirages)
  if (serie && serie.longueur >= 3) {
    remarques.push({
      id: "serie",
      texte: `Le ${serie.couleur} vient de sortir ${serie.longueur} fois de suite. La bille n'a pas de mémoire : au prochain tour, le ${serie.couleur} a toujours ${formaterPourcentage(18 / NB_CASES)} de chances, ni plus ni moins (c'est le « biais du joueur »).`,
    })
  }

  // Martingale ou poursuite des pertes : mise augmentée juste après un tour perdant.
  let relances = 0
  let pertes = 0
  for (let i = 1; i < tirages.length; i++) {
    if (tirages[i - 1].variation < 0) {
      pertes++
      if (tirages[i].totalMise >= tirages[i - 1].totalMise * 1.8) relances++
    }
  }
  if (relances >= 2 && relances >= pertes / 2) {
    remarques.push({
      id: "martingale",
      texte: `Vous avez doublé votre mise après une perte ${relances} fois : c'est la martingale. Elle gagne souvent un peu, mais une série de pertes (fréquente sur 50 tours) vide le solde d'un coup. Le retour reste ${formaterPourcentage(RETOUR_THEORIQUE)}, quelle que soit la méthode.`,
    })
  }

  const recents = tirages.slice(-10)
  if (recents.length >= 5) {
    const bilan = recents.reduce((a, t) => a + t.variation, 0)
    const mise = recents.reduce((a, t) => a + t.totalMise, 0)
    const attendu = -mise * (1 - RETOUR_THEORIQUE)
    remarques.push({
      id: "bilan",
      texte: `Sur vos ${recents.length} derniers tours : ${bilan >= 0 ? "+" : "−"}${formaterJetons(Math.abs(bilan))} jetons, pour ${formaterJetons(Math.round(-attendu))} de perte attendue par la théorie. ${bilan > attendu ? "Vous avez eu de la chance : ça ne dure pas." : "C'est la part de la banque, plus un peu de malchance."}`,
    })
  }
  return remarques
}

/**
 * Résumé chiffré pour le débrief IA commun du casino (`components/debrief-ia.tsx`) :
 * nombres et identifiants de signaux seulement, aucun texte libre.
 */
export function resumerPourDebrief(tirages: readonly Tirage[], avenir: AvenirGrille | null, remarques: readonly Remarque[]): { chiffres: Record<string, number>; signaux: Signal[] } {
  const chiffres: Record<string, number> = {}
  const signaux: Signal[] = []
  const recents = tirages.slice(-10)
  if (recents.length > 0) {
    const bilan = recents.reduce((a, t) => a + t.variation, 0)
    const perteAttendue = Math.round(recents.reduce((a, t) => a + t.totalMise, 0) * (1 - RETOUR_THEORIQUE))
    chiffres.tours = recents.length
    chiffres.bilan = bilan
    chiffres.perteAttendue = perteAttendue
    if (recents.length >= 5) signaux.push(bilan > -perteAttendue ? "chanceux" : "malchanceux")
  }
  if (avenir) {
    chiffres.chanceTour = avenir.chanceTour
    chiffres.chanceBenefice = avenir.chanceBenefice
    chiffres.chanceRuine = avenir.chanceRuine
  }
  if (remarques.some((r) => r.id === "serie")) signaux.push("serie-couleur")
  if (remarques.some((r) => r.id === "martingale")) signaux.push("martingale")
  return { chiffres, signaux }
}
