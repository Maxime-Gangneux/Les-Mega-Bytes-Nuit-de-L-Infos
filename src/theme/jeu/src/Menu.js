import { detecterQualite, NIVEAUX } from "./Quality.js"

const FORMATS = {
  sensibilite: (v) => `×${Number(v).toFixed(2)}`,
  champVision: (v) => `${v}°`,
  volume: (v) => `${Math.round(v * 100)} %`,
  distanceBip: (v) => `${Number(v).toFixed(1).replace(".", ",")} m`,
}

const DEFAUTS = {
  sensibilite: 1,
  inverserY: false,
  champVision: 70,
  qualite: null,
  afficherFps: false,
  volume: 0.7,
  muet: false,
  guideBavard: true,
  distanceBip: 2,
}

/**
 * Menu pause : reprendre et régler le jeu. Chaque réglage est sauvegardé et appliqué tout de suite.
 */
export class Menu {
  /**
   * @param {{ sauvegarde: import("./Save.js").sauvegarde, appliquer: (nom: string, valeur: unknown) => void,
   *           surOuverture: () => void, surFermeture: () => void }} options
   */
  constructor({ sauvegarde, appliquer, surOuverture, surFermeture }) {
    this.sauvegarde = sauvegarde
    this.appliquer = appliquer
    this.surOuverture = surOuverture
    this.surFermeture = surFermeture
    this.ecran = document.getElementById("menu-pause")
    this.form = document.getElementById("reglages")
    this.ouvert = false

    // Libellé de l'option « Automatique » avec la qualité détectée
    const auto = this.form.elements.namedItem("qualite").querySelector('option[value="auto"]')
    auto.textContent = `Automatique (${NIVEAUX[detecterQualite()].nom.toLowerCase()})`

    this.form.addEventListener("input", (e) => this.#changer(e.target))
    document.getElementById("pause-reprendre").addEventListener("click", () => this.fermer())
    document.getElementById("reglages-defaut").addEventListener("click", () => this.#reinitialiser())
    document.getElementById("bouton-pause").addEventListener("click", () => this.ouvrir())
    this.#remplir()
  }

  ouvrir() {
    if (this.ouvert) return
    this.ouvert = true
    this.#remplir()
    this.ecran.classList.add("visible")
    this.surOuverture?.()
  }

  fermer() {
    if (!this.ouvert) return
    this.ouvert = false
    this.ecran.classList.remove("visible")
    this.surFermeture?.()
  }

  basculer() {
    if (this.ouvert) this.fermer()
    else this.ouvrir()
  }

  #remplir() {
    for (const nom of Object.keys(DEFAUTS)) {
      const champ = this.form.elements.namedItem(nom)
      if (!champ) continue
      const valeur = this.sauvegarde.reglage(nom)
      if (champ.type === "checkbox") champ.checked = Boolean(valeur)
      else if (nom === "qualite") champ.value = valeur ?? "auto"
      else champ.value = String(valeur)
      this.#afficherValeur(nom, champ.value)
    }
  }

  #afficherValeur(nom, valeur) {
    const sortie = this.form.querySelector(`output[data-pour="${nom}"]`)
    if (sortie) sortie.textContent = FORMATS[nom] ? FORMATS[nom](valeur) : String(valeur)
  }

  #changer(champ) {
    const nom = champ.name
    if (!(nom in DEFAUTS)) return
    let valeur
    if (champ.type === "checkbox") valeur = champ.checked
    else if (champ.type === "range") valeur = Number(champ.value)
    else if (nom === "qualite") valeur = champ.value === "auto" ? null : champ.value
    else valeur = champ.value
    this.#afficherValeur(nom, champ.value)
    this.sauvegarde.changerReglage(nom, valeur)
    this.appliquer(nom, valeur)
  }

  #reinitialiser() {
    for (const [nom, valeur] of Object.entries(DEFAUTS)) {
      const avant = this.sauvegarde.reglage(nom)
      this.sauvegarde.changerReglage(nom, valeur)
      if (avant !== valeur) this.appliquer(nom, valeur)
    }
    this.#remplir()
  }
}
