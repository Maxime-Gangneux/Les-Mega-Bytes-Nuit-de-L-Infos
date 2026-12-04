/**
 * Résumé chiffré de la session pour le débrief IA commun du casino (`components/debrief-ia.tsx`) :
 * nombres et identifiants de signaux seulement, aucun texte libre. Fonction pure.
 */
import type { Signal } from "../../ia/debrief"
import { JETONS } from "../data/reglages"
import type { Adaptation } from "./adaptation"
import type { LigneHistorique } from "./stockage"

export function resumerPourDebrief(historique: readonly LigneHistorique[], adaptation: Adaptation | undefined): { chiffres: Record<string, number>; signaux: Signal[] } {
  const chiffres: Record<string, number> = {}
  const signaux: Signal[] = []
  const h = [...historique].reverse() // du plus ancien au plus récent
  if (h.length > 0) {
    const bilan = h.reduce((a, l) => a + l.variation, 0)
    const perteAttendue = Math.round(h.reduce((a, l) => a + l.mise, 0) * (1 - JETONS.retour))
    chiffres.courses = h.length
    chiffres.bilan = bilan
    chiffres.perteAttendue = perteAttendue
    if (h.length >= 5) signaux.push(bilan > -perteAttendue ? "chanceux" : "malchanceux")
    let relances = 0
    for (let i = 1; i < h.length; i++) if (h[i - 1].variation < 0 && h[i].mise > h[i - 1].mise) relances++
    if (relances >= 2) signaux.push("poursuite")
    const dernieres = h.slice(-3)
    if (dernieres.length === 3 && dernieres.every((l) => l.variation < 0)) signaux.push("pertes-suite")
  }
  if (adaptation?.favori) {
    chiffres.partFavori = adaptation.favori.part
    chiffres.marquage = Math.min(1, adaptation.favori.marquage)
    signaux.push("favori-marque")
  }
  return { chiffres, signaux }
}
