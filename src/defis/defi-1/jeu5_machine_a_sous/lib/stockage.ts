/** Seul module qui lit et écrit le localStorage. Solde partagé avec les autres jeux du défi 1. */
import { REGLAGES } from "../data/profils"
import type { ProfilId, Tour } from "../types"

const CLE_SOLDE = "ndi:defi-1:jetons"
const CLE_DONNEES = "ndi:defi-1:machine-a-sous"
const EVENEMENT = "ndi:defi-1:change"

export type LigneHistorique = { symboles: string; mise: number; variation: number }

export type Donnees = {
  profil: ProfilId
  serie: number
  pertes: number
  historique: LigneHistorique[]
  enCours: { mise: number; gain: number; symboles: string } | null
}

const memoire = new Map<string, string>()

function lire(cle: string): string | null {
  const secours = memoire.get(cle)
  if (secours !== undefined) return secours
  try {
    return localStorage.getItem(cle)
  } catch {
    return null
  }
}

function ecrire(cle: string, valeur: string) {
  try {
    localStorage.setItem(cle, valeur)
    memoire.delete(cle)
  } catch {
    memoire.set(cle, valeur)
  }
  window.dispatchEvent(new Event(EVENEMENT))
}

export function sAbonner(rappel: () => void) {
  window.addEventListener("storage", rappel)
  window.addEventListener(EVENEMENT, rappel)
  return () => {
    window.removeEventListener("storage", rappel)
    window.removeEventListener(EVENEMENT, rappel)
  }
}

export function lireSolde(): number {
  const brut = lire(CLE_SOLDE)
  const v = brut === null ? NaN : Number(brut)
  return Number.isInteger(v) && v >= 0 ? v : REGLAGES.soldeDepart
}

const ecrireSolde = (v: number) => ecrire(CLE_SOLDE, String(v))

export function lireDonnees(): Donnees {
  let d: Partial<Donnees> = {}
  try {
    d = (JSON.parse(lire(CLE_DONNEES) ?? "{}") ?? {}) as Partial<Donnees>
  } catch {
    // Donnée corrompue : valeurs par défaut.
  }
  const nombre = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0)
  const m = d.enCours
  return {
    profil: d.profil === "booster" ? "booster" : "normale",
    serie: nombre(d.serie),
    pertes: nombre(d.pertes),
    historique: Array.isArray(d.historique)
      ? d.historique.filter((l) => typeof l?.symboles === "string" && Number.isFinite(l.variation))
      : [],
    enCours: m && Number.isFinite(m.mise) && Number.isFinite(m.gain) && typeof m.symboles === "string" ? m : null,
  }
}

const ecrireDonnees = (d: Donnees) => ecrire(CLE_DONNEES, JSON.stringify(d))

export function choisirProfil(profil: ProfilId) {
  ecrireDonnees({ ...lireDonnees(), profil })
}

/** Débite la mise et enregistre le tour déjà tiré. */
export function ouvrirTour(mise: number, tirer: () => Tour, symboles: (t: Tour) => string): Tour | null {
  reglerTour()
  const solde = lireSolde()
  if (!Number.isInteger(mise) || mise < REGLAGES.miseMin || mise > solde) return null
  const tour = tirer()
  ecrireDonnees({ ...lireDonnees(), enCours: { mise, gain: tour.gain, symboles: symboles(tour) } })
  ecrireSolde(solde - mise)
  return tour
}

export type Reglement = { gain: number; variation: number; serie: number; pertes: number }

/** Crédite le gain une seule fois : sans effet s'il n'y a plus de tour en cours. */
export function reglerTour(): Reglement | null {
  const d = lireDonnees()
  const m = d.enCours
  if (!m) return null
  const variation = m.gain - m.mise
  const serie = variation > 0 ? d.serie + 1 : 0
  const pertes = m.gain === 0 ? d.pertes + 1 : 0
  const ligne = { symboles: m.symboles, mise: m.mise, variation }
  ecrireDonnees({ ...d, enCours: null, serie, pertes, historique: [ligne, ...d.historique].slice(0, 10) })
  if (m.gain > 0) ecrireSolde(lireSolde() + m.gain)
  return { gain: m.gain, variation, serie, pertes }
}

/** Bouton interdit : débit et gain immédiats, en une seule fois. */
export function appuyerInterdit(prix: number, gain: number): boolean {
  const solde = lireSolde()
  if (solde < prix) return false
  ecrireSolde(solde - prix + gain)
  return true
}

export function recharger() {
  if (lireSolde() < REGLAGES.miseMin && !lireDonnees().enCours) ecrireSolde(lireSolde() + REGLAGES.recharge)
}
