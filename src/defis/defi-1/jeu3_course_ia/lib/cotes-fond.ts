import type { Cote, Partant } from "../types"
import { estimerCotes } from "./cotes"

type Options = { signal: AbortSignal; surProgres: (fraction: number) => void }

/** Cotes calculées dans un Web Worker, avec repli sur le fil principal s'il est indisponible. */
export function estimerCotesEnFond(partants: Partant[], graine: number, options: Options): Promise<Cote[]> {
  let ouvrier: Worker
  try {
    ouvrier = new Worker(new URL("./cotes.worker.ts", import.meta.url))
  } catch {
    return estimerCotes(partants, graine, options)
  }
  return new Promise<Cote[]>((resoudre, rejeter) => {
    const finir = () => {
      ouvrier.terminate()
      options.signal.removeEventListener("abort", annuler)
    }
    const annuler = () => {
      finir()
      rejeter(options.signal.reason)
    }
    if (options.signal.aborted) return annuler()
    options.signal.addEventListener("abort", annuler)
    ouvrier.onmessage = ({ data }: MessageEvent<{ progres?: number; cotes?: Cote[] }>) => {
      if (data.progres !== undefined) options.surProgres(data.progres)
      if (data.cotes) {
        finir()
        resoudre(data.cotes)
      }
    }
    ouvrier.onerror = () => {
      finir()
      estimerCotes(partants, graine, options).then(resoudre, rejeter)
    }
    ouvrier.postMessage({ partants, graine })
  })
}
