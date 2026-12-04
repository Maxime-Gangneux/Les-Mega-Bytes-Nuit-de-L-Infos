import { VALEURS_JETONS } from "../../components/pile"
import { JETONS_MAX, MISE_MIN } from "../data/reglages"
import { EMPLACEMENT_PAR_ID } from "./emplacements"

/** Jetons posés sur un emplacement du tapis (valeurs des jetons, dans l'ordre de pose). */
export type Mise = {
  emplacement: string
  jetons: number[]
}

export const montantMise = (mise: Mise): number => mise.jetons.reduce((a, b) => a + b, 0)

export const totalMises = (mises: readonly Mise[]): number => mises.reduce((a, m) => a + montantMise(m), 0)

export const nombreJetons = (mises: readonly Mise[]): number => mises.reduce((a, m) => a + m.jetons.length, 0)

export type Validation = { valide: true } | { valide: false; erreur: string }

/** Vérifie les mises avant le lancement (mises entières, emplacements connus, solde suffisant). */
export function validerMises(mises: readonly Mise[], solde: number): Validation {
  if (mises.length === 0) return { valide: false, erreur: "Posez au moins un jeton sur le tapis." }
  const vus = new Set<string>()
  for (const mise of mises) {
    if (!EMPLACEMENT_PAR_ID.has(mise.emplacement)) return { valide: false, erreur: "Emplacement de mise inconnu." }
    if (vus.has(mise.emplacement)) return { valide: false, erreur: "Un emplacement ne peut apparaître qu'une fois." }
    vus.add(mise.emplacement)
    if (mise.jetons.some((j) => !(VALEURS_JETONS as readonly number[]).includes(j))) {
      return { valide: false, erreur: "Jeton de valeur inconnue." }
    }
    if (montantMise(mise) < MISE_MIN) return { valide: false, erreur: `La mise minimale est de ${MISE_MIN} jetons.` }
  }
  if (nombreJetons(mises) > JETONS_MAX) return { valide: false, erreur: `Pas plus de ${JETONS_MAX} jetons sur le tapis.` }
  if (totalMises(mises) > solde) return { valide: false, erreur: "Vous n'avez pas assez de jetons." }
  return { valide: true }
}
