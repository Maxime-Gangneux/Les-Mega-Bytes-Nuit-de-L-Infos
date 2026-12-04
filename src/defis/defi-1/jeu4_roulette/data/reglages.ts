/** Réglages de la roulette (points de départ, à ajuster en testant). */

export const MISE_MIN = 10
/** Nombre maximal de jetons posés sur le tapis. */
export const JETONS_MAX = 60
/** Gain total d'une mise = montant × (36 ÷ nombre de numéros couverts) ; 36/38 ≈ 0,947 de retour. */
export const NUMERATEUR_COTE = 36

/** Nombre maximal de tapes sur la roulette par tour. */
export const TAPES_MAX = 3

/** Simulateur d'avenir (Monte-Carlo). */
export const SIMULATION = { sessions: 5000, tours: 50 } as const
