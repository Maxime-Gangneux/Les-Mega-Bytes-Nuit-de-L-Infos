import { Room } from "./Room.js"
import { construireSalleProvisoire } from "./salle-provisoire.js"

/** Laser Game : salle provisoire, développée à l'étape 3. */
export default class LaserGame extends Room {
  static modeles = []

  constructor(ctx) {
    super(ctx)
    this.nom = "Laser Game"
  }

  async construire() {
    construireSalleProvisoire(this, {
      couleur: "#59d6ff",
      sol: "#16163a",
      ciel: { haut: "#0a0b26", horizon: "#2a2a7a", nebuleuseA: "#59d6ff" },
      message: "Laser Game : ouverture à l'étape 3",
      retour: "retourLaser",
    })
  }
}
