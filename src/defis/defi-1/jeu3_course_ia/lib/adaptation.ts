/**
 * Comportement intelligent : les jockeys rivaux étudient les paris PASSÉS et « marquent » les
 * chevaux souvent joués. Le pari de la course en cours n'est jamais transmis à ce module.
 */
import { ADAPTATION, CHEVAUX } from "../data/reglages"

export type Adaptation = {
  /** Marquage de 0 à 1 par identifiant de cheval. */
  marquages: Record<string, number>
  favori: { id: string; part: number; marquage: number } | null
  nombreParis: number
}

export function adapter(parisPasses: string[]): Adaptation {
  const recents = parisPasses.slice(-ADAPTATION.memoire).filter((id) => CHEVAUX.some((c) => c.id === id))
  const n = recents.length
  const confiance = Math.min(1, n / ADAPTATION.parisPourConfiance)
  const hasard = 1 / CHEVAUX.length
  const marquages: Record<string, number> = {}
  let favori: Adaptation["favori"] = null
  for (const { id } of CHEVAUX) {
    const part = n ? recents.filter((p) => p === id).length / n : 0
    const marquage = Math.max(0, ((part - hasard) / (1 - hasard)) * confiance * ADAPTATION.force)
    marquages[id] = marquage
    if (marquage > 0.1 && (!favori || part > favori.part)) favori = { id, part, marquage }
  }
  return { marquages, favori, nombreParis: n }
}
