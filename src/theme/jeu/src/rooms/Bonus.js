import { Room } from "./Room.js"
import { construireSalleProvisoire } from "./salle-provisoire.js"

/** Salle bonus : salle provisoire, développée à l'étape 4. */
export default class Bonus extends Room {
  static modeles = []

  constructor(ctx) {
    super(ctx)
    this.nom = "Salle bonus"
  }

  async construire() {
    construireSalleProvisoire(this, {
      couleur: "#9dff7a",
      sol: "#2f5a3a",
      ciel: { haut: "#0f2a2a", horizon: "#2f7a6a", nebuleuseA: "#9dff7a" },
      message: "Salle bonus : ouverture à l'étape 4",
      retour: "retourBonus",
    })
  }
}
