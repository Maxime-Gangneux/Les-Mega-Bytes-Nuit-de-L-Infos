/** Calcul des cotes hors du fil d'affichage : aucune saccade pendant que les chevaux galopent. */
import type { Partant } from "../types"
import { estimerCotes } from "./cotes"

self.onmessage = async ({ data }: MessageEvent<{ partants: Partant[]; graine: number }>) => {
  const cotes = await estimerCotes(data.partants, data.graine, {
    surProgres: (progres) => self.postMessage({ progres }),
  })
  self.postMessage({ cotes })
}
