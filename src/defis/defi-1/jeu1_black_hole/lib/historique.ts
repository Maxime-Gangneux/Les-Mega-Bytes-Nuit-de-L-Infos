import { useSyncExternalStore } from "react"

import type { MancheHistorique } from "../types"

const CLE = "ndi:defi-1:trou-noir:historique"
const MAX_CONSERVEES = 50

const VIDE: MancheHistorique[] = []
const ecouteurs = new Set<() => void>()

let dernierBrut: string | null = null
let dernierParse: MancheHistorique[] = VIDE
let secours: MancheHistorique[] | null = null

function estManche(x: unknown): x is MancheHistorique {
  if (typeof x !== "object" || x === null) return false
  const m = x as Record<string, unknown>
  return (
    typeof m.mise === "number" &&
    (m.cible === null || typeof m.cible === "number") &&
    typeof m.effondrement === "number" &&
    typeof m.gagne === "boolean" &&
    typeof m.variationJetons === "number"
  )
}

/** Instantané stable : même référence tant que le contenu stocké ne change pas. */
function lire(): MancheHistorique[] {
  let brut: string | null = null
  try {
    brut = window.localStorage.getItem(CLE)
  } catch {
    return secours ?? VIDE
  }
  if (brut === dernierBrut) return dernierParse
  dernierBrut = brut
  try {
    const donnees: unknown = brut ? JSON.parse(brut) : []
    dernierParse = Array.isArray(donnees) ? donnees.filter(estManche) : VIDE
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

/** Manches terminées, de la plus ancienne à la plus récente. */
export function useHistorique(): MancheHistorique[] {
  return useSyncExternalStore(abonner, lire, () => VIDE)
}

export function ajouterManche(manche: MancheHistorique): void {
  const suivant = [...lire(), manche].slice(-MAX_CONSERVEES)
  secours = suivant
  try {
    window.localStorage.setItem(CLE, JSON.stringify(suivant))
  } catch {
    // stockage indisponible : repli mémoire
    dernierBrut = null
    dernierParse = suivant
  }
  ecouteurs.forEach((ecouteur) => ecouteur())
}
