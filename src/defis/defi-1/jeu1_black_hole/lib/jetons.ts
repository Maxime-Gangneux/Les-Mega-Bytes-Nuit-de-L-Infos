import { useSyncExternalStore } from "react"

/** Solde de jetons fictifs, partagé entre les jeux via la même clé de stockage. */
const CLE = "ndi:defi-1:jetons"
/** Même événement que les autres jeux du défi 1 : le solde reste synchronisé dans la page. */
const EVENEMENT = "ndi:defi-1:change"

export const SOLDE_DEPART = 1000
export const RECHARGE = 500
export const SEUIL_RECHARGE = 10

const ecouteurs = new Set<() => void>()
/** Repli mémoire si le stockage est absent ou plein. */
let secours: number | null = null

function lireSolde(): number {
  try {
    const brut = window.localStorage.getItem(CLE)
    if (brut !== null) {
      const n = Number(brut)
      if (Number.isInteger(n) && n >= 0) return n
    }
  } catch {
    // stockage indisponible : on utilise le repli mémoire
  }
  return secours ?? SOLDE_DEPART
}

function ecrireSolde(valeur: number): void {
  secours = valeur
  try {
    window.localStorage.setItem(CLE, String(valeur))
  } catch {
    // stockage plein ou bloqué : le repli mémoire suffit
  }
  ecouteurs.forEach((ecouteur) => ecouteur())
  window.dispatchEvent(new Event(EVENEMENT))
}

function abonner(ecouteur: () => void): () => void {
  ecouteurs.add(ecouteur)
  const surStorage = (e: StorageEvent) => {
    if (e.key === CLE || e.key === null) ecouteur()
  }
  window.addEventListener("storage", surStorage)
  window.addEventListener(EVENEMENT, ecouteur)
  return () => {
    ecouteurs.delete(ecouteur)
    window.removeEventListener("storage", surStorage)
    window.removeEventListener(EVENEMENT, ecouteur)
  }
}

export function useJetons(): number {
  return useSyncExternalStore(abonner, lireSolde, () => SOLDE_DEPART)
}

export function soldeActuel(): number {
  return lireSolde()
}

/** Retire `montant` jetons ; refuse (false) si le solde est insuffisant. */
export function debiter(montant: number): boolean {
  if (!Number.isInteger(montant) || montant <= 0) return false
  const solde = lireSolde()
  if (montant > solde) return false
  ecrireSolde(solde - montant)
  return true
}

export function crediter(montant: number): void {
  if (!Number.isInteger(montant) || montant <= 0) return
  ecrireSolde(lireSolde() + montant)
}

/** Recharge gratuite, seulement quand le solde est sous le seuil. */
export function recharger(): boolean {
  if (lireSolde() >= SEUIL_RECHARGE) return false
  crediter(RECHARGE)
  return true
}
