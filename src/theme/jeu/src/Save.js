/**
 * Sauvegarde automatique dans le localStorage : jetons, meilleurs scores et réglages.
 */
const CLE = "bip-musee-des-etoiles:v1"

const DEFAUT = {
  jetons: 100,
  meilleursScores: {},
  /** Étoiles de visite gagnées : { "objet:Museum:Le smartphone": 1, "salle:casino": 1, "complete:Museum": 3 } */
  etoiles: {},
  reglages: {
    volume: 0.7,
    muet: false,
    sensibilite: 1,
    inverserY: false,
    champVision: 70,
    qualite: null, // null = automatique
    afficherFps: false,
    guideBavard: true,
    distanceBip: 2,
  },
}

function lire() {
  try {
    const brut = localStorage.getItem(CLE)
    if (!brut) return structuredClone(DEFAUT)
    const data = JSON.parse(brut)
    return {
      ...structuredClone(DEFAUT),
      ...data,
      reglages: { ...DEFAUT.reglages, ...(data.reglages ?? {}) },
      meilleursScores: { ...(data.meilleursScores ?? {}) },
      etoiles: { ...(data.etoiles ?? {}) },
    }
  } catch {
    return structuredClone(DEFAUT)
  }
}

class Sauvegarde {
  constructor() {
    this.data = lire()
    this.ecouteurs = new Set()
  }

  get jetons() {
    return this.data.jetons
  }

  set jetons(valeur) {
    this.data.jetons = Math.max(0, Math.round(valeur))
    this.enregistrer()
  }

  meilleurScore(jeu) {
    return this.data.meilleursScores[jeu] ?? 0
  }

  /** Retourne true si c'est un nouveau record. */
  proposerScore(jeu, score) {
    if (score <= this.meilleurScore(jeu)) return false
    this.data.meilleursScores[jeu] = score
    this.enregistrer()
    return true
  }

  /** Total des étoiles de visite. */
  get etoiles() {
    return Object.values(this.data.etoiles).reduce((a, b) => a + b, 0)
  }

  /** Gagne `n` étoiles pour `cle` (une seule fois) ; retourne true si c'est nouveau. */
  gagnerEtoiles(cle, n = 1) {
    if (this.data.etoiles[cle]) return false
    this.data.etoiles[cle] = n
    this.enregistrer()
    return true
  }

  aEtoile(cle) {
    return Boolean(this.data.etoiles[cle])
  }

  reglage(nom) {
    return this.data.reglages[nom]
  }

  changerReglage(nom, valeur) {
    this.data.reglages[nom] = valeur
    this.enregistrer()
  }

  surChangement(fn) {
    this.ecouteurs.add(fn)
    return () => this.ecouteurs.delete(fn)
  }

  enregistrer() {
    try {
      localStorage.setItem(CLE, JSON.stringify(this.data))
    } catch {
      // Stockage indisponible (navigation privée…) : on continue sans sauvegarder.
    }
    for (const fn of this.ecouteurs) fn(this.data)
  }
}

export const sauvegarde = new Sauvegarde()
