import { useSyncExternalStore } from "react"

/** Historique des tirages : seul module qui lit et écrit `ndi:defi-1:roulette` (sert aussi au croupier). */
const CLE = "ndi:defi-1:roulette"
const MAX = 50

export type Tirage = {
  numero: number
  /** Alvéole bloquée par un jeton ce tour-là, sinon `null`. */
  bloque: number | null
  totalMise: number
  variation: number
  /** Types de mises jouées (pour repérer martingale, poursuite des pertes…). */
  emplacements: string[]
}

const VIDE: Tirage[] = []
const ecouteurs = new Set<() => void>()
let dernierBrut: string | null = null
let dernierParse: Tirage[] = VIDE

const estTirage = (x: unknown): x is Tirage => {
  if (typeof x !== "object" || x === null) return false
  const t = x as Record<string, unknown>
  return (
    typeof t.numero === "number" &&
    (t.bloque === null || typeof t.bloque === "number") &&
    typeof t.totalMise === "number" &&
    typeof t.variation === "number" &&
    Array.isArray(t.emplacements)
  )
}

/** Instantané stable : même référence tant que le contenu stocké ne change pas. */
function lire(): Tirage[] {
  let brut: string | null
  try {
    brut = window.localStorage.getItem(CLE)
  } catch {
    return dernierParse
  }
  if (brut === dernierBrut) return dernierParse
  dernierBrut = brut
  try {
    const donnees: unknown = brut ? JSON.parse(brut) : []
    dernierParse = Array.isArray(donnees) ? donnees.filter(estTirage) : VIDE
  } catch {
    dernierParse = VIDE
  }
  return dernierParse
}

function abonner(ecouteur: () => void): () => void {
  ecouteurs.add(ecouteur)
  const surStorage = (e: StorageEvent) => {
    if (e.key === CLE || e.key === null) ecouteur()
  }
  window.addEventListener("storage", surStorage)
  return () => {
    ecouteurs.delete(ecouteur)
    window.removeEventListener("storage", surStorage)
  }
}

/** Tirages terminés, du plus ancien au plus récent. */
export function useTirages(): Tirage[] {
  return useSyncExternalStore(abonner, lire, () => VIDE)
}

export function ajouterTirage(tirage: Tirage): void {
  const suivant = [...lire(), tirage].slice(-MAX)
  try {
    window.localStorage.setItem(CLE, JSON.stringify(suivant))
  } catch {
    // stockage plein ou bloqué : repli mémoire
    dernierBrut = null
    dernierParse = suivant
  }
  ecouteurs.forEach((ecouteur) => ecouteur())
}
