/** Tout le tirage d'un tour, fait avant la moindre animation. */
import { EVENEMENTS, type Evenement } from "../data/evenements"
import { PROFILS, REGLAGES } from "../data/profils"
import type { Ligne, ProfilId, Tour } from "../types"
import type { Alea } from "./aleatoire"
import { calculerGain, evaluer } from "./gains"

export function tirerTour(profilId: ProfilId, mise: number, alea: Alea): Tour {
  const profil = PROFILS[profilId]
  const n = profil.bande.length
  const arret = () => Math.floor(alea() * n)
  const arrets: [number, number, number] = [arret(), arret(), arret()]
  const combinaison = evaluer(arrets.map((i) => profil.bande[i]) as Ligne, profil)
  const gainLigne = combinaison ? calculerGain(mise, combinaison.cote) : 0
  const fantome = alea() < REGLAGES.chanceFantome
  const cadeauFantome = fantome ? calculerGain(mise, REGLAGES.cadeauFantome) : 0
  const gravite = alea() < REGLAGES.chanceGravite
  const rebelle = alea() < REGLAGES.chanceRebelle ? (Math.floor(alea() * 3) as 0 | 1 | 2) : null
  return {
    profil: profilId,
    mise,
    arrets,
    combinaison,
    gainLigne,
    fantome,
    cadeauFantome,
    gravite,
    rebelle,
    gain: gainLigne + cadeauFantome,
  }
}

export function tirerEvenement(alea: Alea): Evenement {
  let reste = alea() * 100
  return EVENEMENTS.find((e) => (reste -= e.chance) < 0) ?? EVENEMENTS[EVENEMENTS.length - 1]
}
