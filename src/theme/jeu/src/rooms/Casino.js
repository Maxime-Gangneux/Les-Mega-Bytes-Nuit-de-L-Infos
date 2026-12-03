import { Room } from "./Room.js"
import { construireSalleProvisoire } from "./salle-provisoire.js"

/** Casino : salle provisoire, développée à l'étape 2. */
export default class Casino extends Room {
  static modeles = []

  constructor(ctx) {
    super(ctx)
    this.nom = "Casino"
  }

  async construire() {
    construireSalleProvisoire(this, {
      couleur: "#ff5a6e",
      sol: "#5a1a2a",
      ciel: { haut: "#2a0b1a", horizon: "#7a2350", nebuleuseA: "#ff5a6e" },
      message: "Casino : ouverture à l'étape 2",
      retour: "retourCasino",
    })
  }
}
