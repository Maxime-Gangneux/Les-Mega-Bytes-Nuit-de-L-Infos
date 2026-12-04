import type { MancheHistorique } from "../types"
import type { Signal } from "../../ia/debrief"
import { probabiliteAtteindre } from "./crash"

const FENETRE = 20
const MANCHES_MIN = 3

export type AnalyseCoach = {
  manches: number
  seuilMoyen: number | null
  tauxReussite: number | null
  observations: string[]
}

const fr = (n: number, d = 2) => n.toFixed(d).replace(".", ",")
const pct = (p: number) => `${fr(p * 100, p < 0.1 ? 1 : 0)} %`
const moyenne = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

/**
 * Coach local : analyse les dernières manches du joueur (seuils d'encaissement,
 * réaction aux pertes) et l'explique avec les vraies probabilités.
 * Il ne prédit jamais l'effondrement : chaque manche est indépendante.
 */
export function analyserHabitudes(historique: MancheHistorique[]): AnalyseCoach {
  const h = historique.slice(-FENETRE)
  const rappel =
    "Rappel : le retour théorique est de 95 % quel que soit le seuil. Viser plus haut ne change pas l'espérance, seulement la fréquence des gains."

  if (h.length < MANCHES_MIN) {
    return {
      manches: h.length,
      seuilMoyen: null,
      tauxReussite: null,
      observations: [
        `Jouez au moins ${MANCHES_MIN} manches : le coach analysera alors vos habitudes.`,
        rappel,
      ],
    }
  }

  const observations: string[] = []
  const cibles = h.flatMap((m) => (m.cible !== null ? [m.cible] : []))
  const seuilMoyen = cibles.length > 0 ? moyenne(cibles) : null
  const tauxReussite = h.filter((m) => m.gagne).length / h.length

  if (seuilMoyen !== null) {
    const p = probabiliteAtteindre(seuilMoyen)
    observations.push(
      `Votre seuil moyen est ×${fr(seuilMoyen)} : atteindre ×${fr(seuilMoyen)} arrive environ ${pct(p)} du temps (0,95 ÷ ${fr(seuilMoyen)}).`
    )
    const attendu = moyenne(cibles.map(probabiliteAtteindre))
    const ecart = tauxReussite - attendu
    if (h.length >= 8 && Math.abs(ecart) > 0.2) {
      observations.push(
        ecart > 0
          ? `Vous avez gagné ${pct(tauxReussite)} de vos manches pour ${pct(attendu)} attendus : de la chance, qui ne durera pas forcément.`
          : `Vous avez gagné ${pct(tauxReussite)} de vos manches pour ${pct(attendu)} attendus : un manque de chance, pas un signe que le jeu se « rattrape ».`
      )
    }
    if (seuilMoyen >= 5) {
      observations.push(
        `À ×${fr(seuilMoyen)}, vous gagnez rarement mais fort. Un seuil plus bas (×2 : ${pct(probabiliteAtteindre(2))}) rend les gains plus fréquents.`
      )
    } else if (seuilMoyen <= 1.3) {
      observations.push(
        `À ×${fr(seuilMoyen)}, les gains sont fréquents mais minces : la variation de jetons reste faible.`
      )
    }
  }

  const apresPerte: MancheHistorique[] = []
  const apresGain: MancheHistorique[] = []
  for (let i = 1; i < h.length; i++) {
    ;(h[i - 1].gagne ? apresGain : apresPerte).push(h[i])
  }
  if (apresPerte.length >= 2 && apresGain.length >= 2) {
    const miseP = moyenne(apresPerte.map((m) => m.mise))
    const miseG = moyenne(apresGain.map((m) => m.mise))
    if (miseP > miseG * 1.5) {
      observations.push(
        `Après une perte, vous misez plus (${Math.round(miseP)} contre ${Math.round(miseG)} jetons après un gain). Perdre ne rend pas une victoire plus probable : chaque manche est indépendante.`
      )
    }
    const ciblesP = apresPerte.flatMap((m) => (m.cible !== null ? [m.cible] : []))
    const ciblesG = apresGain.flatMap((m) => (m.cible !== null ? [m.cible] : []))
    if (ciblesP.length >= 2 && ciblesG.length >= 2) {
      const cP = moyenne(ciblesP)
      const cG = moyenne(ciblesG)
      if (cP > cG * 1.5) {
        observations.push(
          `Après une perte, vous visez plus haut (×${fr(cP)} contre ×${fr(cG)}) : c'est une prise de risque pour « se refaire ».`
        )
      }
    }
  }

  const dernieres = h.slice(-3)
  if (dernieres.length === 3 && dernieres.every((m) => !m.gagne)) {
    observations.push("Trois pertes de suite : une pause ou une mise réduite est une bonne idée.")
  }

  if (observations.length === 0) {
    observations.push("Rien d'inhabituel dans vos dernières manches.")
  }
  observations.push(rappel)
  return { manches: h.length, seuilMoyen, tauxReussite, observations }
}

/**
 * Résumé chiffré pour le débrief IA commun du casino (`components/debrief-ia.tsx`) :
 * les mêmes calculs que le coach, en nombres et identifiants de signaux (aucun texte libre).
 */
export function resumerPourDebrief(historique: MancheHistorique[]): { chiffres: Record<string, number>; signaux: Signal[] } {
  const h = historique.slice(-FENETRE)
  const chiffres: Record<string, number> = {}
  const signaux: Signal[] = []
  if (h.length === 0) return { chiffres, signaux }
  chiffres.manches = h.length
  chiffres.bilan = h.reduce((a, m) => a + m.variationJetons, 0)
  chiffres.tauxReussite = h.filter((m) => m.gagne).length / h.length
  const cibles = h.flatMap((m) => (m.cible !== null ? [m.cible] : []))
  if (cibles.length > 0) {
    chiffres.seuilMoyen = moyenne(cibles)
    const attendu = moyenne(cibles.map(probabiliteAtteindre))
    chiffres.tauxAttendu = attendu
    const ecart = chiffres.tauxReussite - attendu
    if (h.length >= 8 && Math.abs(ecart) > 0.2) signaux.push(ecart > 0 ? "chanceux" : "malchanceux")
  }
  const apresPerte: MancheHistorique[] = []
  const apresGain: MancheHistorique[] = []
  for (let i = 1; i < h.length; i++) (h[i - 1].gagne ? apresGain : apresPerte).push(h[i])
  if (apresPerte.length >= 2 && apresGain.length >= 2) {
    if (moyenne(apresPerte.map((m) => m.mise)) > moyenne(apresGain.map((m) => m.mise)) * 1.5) signaux.push("poursuite")
    const cP = apresPerte.flatMap((m) => (m.cible !== null ? [m.cible] : []))
    const cG = apresGain.flatMap((m) => (m.cible !== null ? [m.cible] : []))
    if (cP.length >= 2 && cG.length >= 2 && moyenne(cP) > moyenne(cG) * 1.5) signaux.push("vise-haut")
  }
  const dernieres = h.slice(-3)
  if (dernieres.length === 3 && dernieres.every((m) => !m.gagne)) signaux.push("pertes-suite")
  return { chiffres, signaux }
}
