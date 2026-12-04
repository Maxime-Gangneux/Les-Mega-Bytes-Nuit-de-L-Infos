/**
 * Le « Cours du Temps » : mini-jeu de retrait des distributeurs du casino.
 * Un marché instable est tiré au hasard à chaque trade : le prix monte, descend, remonte, avec des phases nerveuses,
 * des tendances qui changent et des sauts brusques. Chaque trade a une durée limitée (clôture automatique) et un
 * seuil de LIQUIDATION : si le prix tombe trop bas, la position est perdue (tout est perdu). On peut PRENDRE à
 * n'importe quel moment, puis RETIRER (fin) ou REMISER (nouveau trade, plus nerveux, jusqu'à trois).
 *
 * Le marché est une marche aléatoire sans avantage : le prix futur est tiré avant le trade mais jamais montré, et rien
 * dans la courbe ne permet de le prédire. Le jeu récompense le sang-froid, pas un calcul.
 *
 * Logique pure (aucun import) : vérifiée seule, hors du navigateur.
 */

export const CAPITAL_DEPART = 50
export const NB_TRADES = 3
export const PLAFOND = 500
/** Durée de chaque trade (secondes) : de plus en plus courte. */
export const DUREES = [22, 18, 15]
/** Nervosité du marché (écart-type par racine de seconde) : de plus en plus forte. */
export const SIGMAS = [0.15, 0.21, 0.28]
/** Seuil de liquidation : si le prix passe en dessous, la position est perdue. */
export const BARRIERES = [0.3, 0.35, 0.4]
/** Pas d'échantillonnage du marché (secondes). */
export const PAS = 1 / 20

const borner = (x, min, max) => Math.min(max, Math.max(min, x))

function gaussienne(alea) {
  return Math.sqrt(-2 * Math.log(1 - alea())) * Math.cos(2 * Math.PI * alea())
}

/**
 * Tire un marché complet pour le trade k (1 à 3) : prix échantillonné tous les PAS secondes, départ à 1.
 * Régimes qui changent toutes les 1,5 à 4 s (nervosité × 0,6 à 1,8, légère tendance), plus des sauts brusques.
 * La dérive compense la convexité : le prix est une martingale (sans avantage pour le joueur).
 */
export function genererMarche(k, alea = Math.random) {
  const duree = DUREES[k - 1]
  const sigma = SIGMAS[k - 1]
  const n = Math.round(duree / PAS)
  const prix = [1]
  let ln = 0
  let reste = 0
  let nervosite = 1
  let tendance = 0
  for (let i = 1; i <= n; i++) {
    if (reste <= 0) {
      reste = 1.5 + alea() * 2.5
      nervosite = 0.5 + alea() // 0,5 à 1,5 : phases calmes puis nerveuses
      tendance = (alea() - 0.5) * 0.7 * sigma
    }
    reste -= PAS
    const s = sigma * nervosite
    // 0,00136 : correction de convexité des sauts, pour que le prix reste sans avantage en moyenne
    let dln = (tendance - 0.5 * s * s - 0.00136) * PAS + s * Math.sqrt(PAS) * gaussienne(alea)
    if (alea() < 0.14 * PAS) dln += (alea() < 0.5 ? -1 : 1) * (0.07 + alea() * 0.13) // saut brusque
    ln += dln
    prix.push(Math.exp(ln))
  }
  return { prix, duree, barriere: BARRIERES[k - 1] }
}

/** Prix du marché au temps t (interpolation linéaire entre deux échantillons). */
export function prixA(marche, t) {
  const x = borner(t, 0, marche.duree) / PAS
  const i = Math.min(marche.prix.length - 2, Math.floor(x))
  const f = x - i
  return marche.prix[i] * (1 - f) + marche.prix[i + 1] * f
}

/** Les jetons à sortir de la fente : montant arrondi à la dizaine (jetons de 10 minimum). */
export function arrondirRetrait(valeur) {
  return Math.round(valeur / 10) * 10
}

/** Décompose un montant en jetons de 500, 100, 50 et 10 (plus petit nombre de jetons). */
export function composerJetons(montant) {
  const pile = []
  let reste = Math.floor(montant / 10) * 10
  for (const valeur of [500, 100, 50, 10]) {
    while (reste >= valeur && pile.length < 40) {
      pile.push(valeur)
      reste -= valeur
    }
  }
  return pile
}

export class Trading {
  /** @param {() => number} alea valeur dans [0, 1[ */
  constructor(alea = Math.random) {
    this.alea = alea
    /** intro | trade | choix | termine */
    this.etat = "intro"
    this.capital = CAPITAL_DEPART
    this.k = 1
    this.t = 0
    this.marche = null
    this.valeurPrise = 0
    /** Position liquidée (prix sous le seuil). */
    this.aKrache = false
    /** Trade clôturé par la fin du temps (et non par le joueur). */
    this.cloture = false
    /** Jetons à sortir à la fin (retrait ou lot de consolation). */
    this.gain = 0
  }

  #nouveauTrade() {
    this.t = 0
    this.marche = genererMarche(this.k, this.alea)
    this.cloture = false
    this.etat = "trade"
  }

  /** Ouvre la position de départ (premier trade). */
  ouvrir() {
    if (this.etat !== "intro") return
    this.capital = CAPITAL_DEPART
    this.k = 1
    this.#nouveauTrade()
  }

  get duree() {
    return this.marche?.duree ?? 0
  }

  get barriere() {
    return this.marche?.barriere ?? 0
  }

  /** Prix actuel (×1 au départ). */
  get prix() {
    return this.etat === "trade" ? prixA(this.marche, this.t) : 1
  }

  /** Valeur de la position à cet instant. */
  get valeur() {
    return Math.min(PLAFOND, Math.floor(this.capital * this.prix))
  }

  /** Variation du prix sur la dernière seconde (−1 à +∞) : sert à la flèche de tendance. */
  get tendance() {
    if (this.etat !== "trade") return 0
    return this.prix / prixA(this.marche, this.t - 1) - 1
  }

  mettreAJour(dt) {
    if (this.etat !== "trade") return
    this.t += dt
    if (prixA(this.marche, this.t) <= this.marche.barriere) {
      this.aKrache = true
      this.gain = 0
      this.etat = "termine"
    } else if (this.t >= this.marche.duree) {
      // Fin du temps : clôture automatique au dernier prix
      this.t = this.marche.duree
      this.cloture = true
      this.prendre()
    }
  }

  /** Encaisse la position. Renvoie sa valeur, ou null si ce n'est pas possible. */
  prendre() {
    if (this.etat !== "trade") return null
    this.valeurPrise = this.valeur
    this.etat = "choix"
    return this.valeurPrise
  }

  get peutRemiser() {
    return this.etat === "choix" && this.k < NB_TRADES && this.valeurPrise < PLAFOND
  }

  /** Réinvestit la valeur encaissée dans un nouveau trade, plus nerveux. */
  remiser() {
    if (!this.peutRemiser) return false
    this.capital = this.valeurPrise
    this.k += 1
    this.#nouveauTrade()
    return true
  }

  /** Termine : renvoie le nombre de jetons à sortir. */
  retirer() {
    if (this.etat !== "choix") return 0
    this.gain = arrondirRetrait(this.valeurPrise)
    this.etat = "termine"
    return this.gain
  }
}
