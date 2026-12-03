/**
 * Solde de jetons fictifs, stocké dans localStorage (clé partagée entre les jeux du défi 1).
 * Seul module du jeu 3 qui lit/écrit le stockage.
 */
import { useSyncExternalStore } from "react"

const CLE = "ndi:defi-1:jetons"
export const SOLDE_INITIAL = 1000
export const RECOMPENSE_SOLDE_VIDE = 500

const ecouteurs = new Set<() => void>()

function lire(): number {
  try {
    const brut = window.localStorage.getItem(CLE)
    if (brut === null) return SOLDE_INITIAL
    const n = Number(brut)
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : SOLDE_INITIAL
  } catch {
    return SOLDE_INITIAL
  }
}

function ecrire(valeur: number) {
  try {
    window.localStorage.setItem(CLE, String(Math.max(0, Math.floor(valeur))))
  } catch {
    // stockage plein ou indisponible : on garde le jeu jouable sans persistance
  }
  ecouteurs.forEach((fn) => fn())
}

function abonner(fn: () => void) {
  ecouteurs.add(fn)
  const surStorage = (e: StorageEvent) => {
    if (e.key === CLE || e.key === null) fn()
  }
  window.addEventListener("storage", surStorage)
  return () => {
    ecouteurs.delete(fn)
    window.removeEventListener("storage", surStorage)
  }
}

export function useJetons(): number {
  return useSyncExternalStore(abonner, lire, () => SOLDE_INITIAL)
}

/** Ajoute (ou retire) des jetons ; le solde ne devient jamais négatif. */
export function ajouterJetons(delta: number) {
  ecrire(lire() + delta)
}

/** Redonne des jetons uniquement si le solde est vide. */
export function recevoirJetonsSiVide(): boolean {
  if (lire() > 0) return false
  ecrire(RECOMPENSE_SOLDE_VIDE)
  return true
}
