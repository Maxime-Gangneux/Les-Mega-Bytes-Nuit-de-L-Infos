import { NB_CASES } from "../data/roue"
import type { Alea } from "./aleatoire"
import { EMPLACEMENT_PAR_ID } from "./emplacements"
import { montantMise, type Mise } from "./mises"

/**
 * Tire la case gagnante : uniforme parmi les cases possibles (0 à 36, et 37 pour le « 00 »).
 * Une alvéole bloquée par un jeton ne peut pas être tirée : il reste alors 37 cases.
 */
export function tirerNumero(alea: Alea, bloque: number | null = null): number {
  if (bloque === null) return Math.floor(alea() * NB_CASES)
  const n = Math.floor(alea() * (NB_CASES - 1))
  return n >= bloque ? n + 1 : n
}

export type LigneResolue = {
  emplacement: string
  montant: number
  gagne: boolean
  /** Gain versé, mise comprise (0 si perdue). */
  gain: number
}

export type Resolution = {
  numero: number
  lignes: LigneResolue[]
  totalMise: number
  totalGain: number
  /** Variation du solde : gains − mises (le jeton de blocage éventuel n'est pas compté ici). */
  variation: number
}

/** Gain versé : `Math.floor(mise × cote)`, avec une marge pour l'imprécision des flottants. */
export const gainPour = (montant: number, cote: number): number => Math.floor(montant * cote + 1e-9)

/** Règle toutes les mises d'un tour pour le numéro tiré. */
export function resoudre(mises: readonly Mise[], numero: number): Resolution {
  let totalMise = 0
  let totalGain = 0
  const lignes: LigneResolue[] = []
  for (const mise of mises) {
    const emplacement = EMPLACEMENT_PAR_ID.get(mise.emplacement)
    if (!emplacement) continue
    const montant = montantMise(mise)
    const gagne = emplacement.numeros.includes(numero)
    const gain = gagne ? gainPour(montant, emplacement.cote) : 0
    totalMise += montant
    totalGain += gain
    lignes.push({ emplacement: mise.emplacement, montant, gagne, gain })
  }
  return { numero, lignes, totalMise, totalGain, variation: totalGain - totalMise }
}
