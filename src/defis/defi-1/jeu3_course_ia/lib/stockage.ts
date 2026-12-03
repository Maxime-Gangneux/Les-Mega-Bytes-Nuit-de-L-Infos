/**
 * Seul module qui lit et écrit le localStorage.
 * La clé du solde (`ndi:defi-1:jetons`, entier) est partagée avec les autres jeux du défi 1.
 */
import { ADAPTATION, JETONS } from "../data/reglages"
import { calculerGain, miseValide, rechargePossible } from "./jetons"

export const CLE_SOLDE = "ndi:defi-1:jetons"
export const EVENEMENT_STOCKAGE = "ndi:defi-1:change"
const CLE_DONNEES = "ndi:defi-1:course-agent"

export type MancheEnCours = { mise: number; cote: number; gagne: boolean; vainqueur: string }

export type LigneHistorique = { vainqueur: string; mise: number; variation: number }

export type Donnees = {
  paris: string[]
  historique: LigneHistorique[]
  /** Nombre de tickets gagnants d'affilée (affichage seulement). */
  serie: number
  enCours: MancheEnCours | null
}

const VIDE: Donnees = { paris: [], historique: [], serie: 0, enCours: null }

/** Repli si le stockage est absent ou plein : le jeu reste jouable. */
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
  window.dispatchEvent(new Event(EVENEMENT_STOCKAGE))
}

export function sAbonner(rappel: () => void) {
  window.addEventListener("storage", rappel)
  window.addEventListener(EVENEMENT_STOCKAGE, rappel)
  return () => {
    window.removeEventListener("storage", rappel)
    window.removeEventListener(EVENEMENT_STOCKAGE, rappel)
  }
}

export function lireSolde(): number {
  const brut = lire(CLE_SOLDE)
  const valeur = brut === null ? NaN : Number(brut)
  return Number.isInteger(valeur) && valeur >= 0 ? valeur : JETONS.depart
}

const ecrireSolde = (solde: number) => ecrire(CLE_SOLDE, String(solde))

export function lireDonnees(): Donnees {
  try {
    const d = JSON.parse(lire(CLE_DONNEES) ?? "null") as Partial<Donnees> | null
    const m = d?.enCours
    return {
      paris: Array.isArray(d?.paris) ? d.paris.filter((p) => typeof p === "string") : [],
      historique: Array.isArray(d?.historique)
        ? d.historique.filter((l) => typeof l?.vainqueur === "string" && Number.isFinite(l.variation))
        : [],
      serie: Number.isInteger(d?.serie) ? Number(d?.serie) : 0,
      enCours:
        m && Number.isFinite(m.mise) && Number.isFinite(m.cote) && typeof m.vainqueur === "string" ? m : null,
    }
  } catch {
    return VIDE
  }
}

const ecrireDonnees = (d: Donnees) => ecrire(CLE_DONNEES, JSON.stringify(d))

/** Débite la mise et enregistre la course, déjà tirée, avant l'animation. */
export function ouvrirManche(manche: MancheEnCours, idPari: string): boolean {
  reglerManche()
  const solde = lireSolde()
  if (!miseValide(manche.mise, solde)) return false
  const d = lireDonnees()
  ecrireDonnees({ ...d, paris: [...d.paris, idPari].slice(-ADAPTATION.memoire), enCours: manche })
  ecrireSolde(solde - manche.mise)
  return true
}

export type Reglement = { gagne: boolean; gain: number; variation: number; serie: number }

/** Crédite le gain une seule fois : sans effet s'il n'y a plus de course en cours. */
export function reglerManche(): Reglement | null {
  const d = lireDonnees()
  const m = d.enCours
  if (!m) return null
  const gain = m.gagne ? calculerGain(m.mise, m.cote) : 0
  const variation = gain - m.mise
  const serie = m.gagne ? d.serie + 1 : 0
  const ligne = { vainqueur: m.vainqueur, mise: m.mise, variation }
  ecrireDonnees({ ...d, enCours: null, serie, historique: [ligne, ...d.historique].slice(0, 10) })
  if (gain > 0) ecrireSolde(lireSolde() + gain)
  return { gagne: m.gagne, gain, variation, serie }
}

export function recharger() {
  const solde = lireSolde()
  if (rechargePossible(solde) && !lireDonnees().enCours) ecrireSolde(solde + JETONS.recharge)
}
