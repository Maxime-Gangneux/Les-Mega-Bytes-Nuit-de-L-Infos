import * as THREE from "three"

/** Distance (en plus du rayon d'interaction) à laquelle le petit point apparaît sur un objet. */
const PORTEE_POINT = 4
const MAX_INVITES = 8

/**
 * Invites d'interaction posées sur les objets, comme dans les jeux récents :
 *  - de loin, un petit point discret signale qu'un objet est interactif ;
 *  - assez près et en le regardant, le point s'ouvre en carte : touche, action et nom de l'objet.
 * Les invites sont placées un peu sous le regard (pas au-dessus de l'objet) et restent dans l'écran.
 */
export class Invites {
  /** @param {{ mobile: boolean, surToucher: () => void }} options */
  constructor({ mobile, surToucher }) {
    this.mobile = mobile
    this.conteneur = document.getElementById("invites")
    this.elements = []
    this.projection = new THREE.Vector3()
    this.regard = new THREE.Vector3()
    // Réutilisés à chaque image (pas d'allocation dans la boucle de jeu)
    this.candidats = []
    this.utilises = new Set()
    for (let i = 0; i < MAX_INVITES; i++) this.elements.push(this.#creer(surToucher))
  }

  #creer(surToucher) {
    const el = document.createElement("div")
    el.className = "invite"
    el.innerHTML = `
      <span class="invite-point" aria-hidden="true"></span>
      <button class="invite-carte" type="button" tabindex="-1">
        <span class="invite-touche" aria-hidden="true"><kbd>${this.mobile ? "●" : "E"}</kbd></span>
        <span class="invite-textes">
          <span class="invite-action"></span>
          <span class="invite-nom"></span>
        </span>
      </button>`
    // Sur mobile, toucher la carte suffit pour interagir
    el.querySelector(".invite-carte").addEventListener("pointerdown", (e) => {
      e.preventDefault()
      e.stopPropagation()
      surToucher()
    })
    this.conteneur.append(el)
    return {
      el,
      action: el.querySelector(".invite-action"),
      nom: el.querySelector(".invite-nom"),
      objet: null,
      etat: "",
      transform: "",
      attenuation: "",
    }
  }

  /** Petit effet « touche enfoncée » sur l'invite active. */
  appuyer() {
    const actif = this.elements.find((e) => e.etat === "proche")
    if (!actif) return
    actif.el.classList.remove("appui")
    void actif.el.offsetWidth
    actif.el.classList.add("appui")
  }

  cacher() {
    for (const e of this.elements) this.#etat(e, "")
  }

  /**
   * @param {object[]} interactifs objets de la salle ({ position, rayon, hauteur, texte, nom })
   * @param {object|null} actif l'objet avec lequel on peut interagir maintenant
   * @param {THREE.Camera} camera
   * @param {THREE.Vector3} position position du visiteur
   * @param {number} lacet direction du regard
   */
  update(interactifs, actif, camera, position, lacet) {
    this.regard.set(-Math.sin(lacet), 0, -Math.cos(lacet))
    const largeur = window.innerWidth
    const hauteur = window.innerHeight

    // Les objets proches et devant nous (l'objet actif en premier)
    const candidats = this.candidats
    candidats.length = 0
    for (const it of interactifs) {
      const dx = it.position.x - position.x
      const dz = it.position.z - position.z
      const d = Math.hypot(dx, dz)
      if (it !== actif) {
        if (d > it.rayon + PORTEE_POINT) continue
        if (d > 0.5 && (dx * this.regard.x + dz * this.regard.z) / d < 0.35) continue
      }
      candidats.push({ it, d })
    }
    candidats.sort((a, b) => (a.it === actif ? -1 : b.it === actif ? 1 : a.d - b.d))

    const utilises = this.utilises
    utilises.clear()
    for (let i = 0; i < Math.min(candidats.length, MAX_INVITES); i++) {
      const { it, d } = candidats[i]
      // Garde le même élément pour le même objet (transitions fluides)
      let e = this.elements.find((x) => x.objet === it && !utilises.has(x))
      if (!e) e = this.elements.find((x) => !x.objet && !utilises.has(x)) ?? this.elements.find((x) => !utilises.has(x))
      utilises.add(e)

      // Ancre un peu sous le regard : au niveau de l'objet, jamais tout en haut
      this.projection.set(it.position.x, THREE.MathUtils.clamp((it.hauteur ?? 2) - 0.6, 0.9, 1.45), it.position.z)
      this.projection.project(camera)
      if (this.projection.z >= 1) {
        this.#etat(e, "")
        continue
      }
      const marge = it === actif ? 150 : 30
      const x = THREE.MathUtils.clamp((this.projection.x * 0.5 + 0.5) * largeur, marge, largeur - marge)
      const y = THREE.MathUtils.clamp((-this.projection.y * 0.5 + 0.5) * hauteur, hauteur * 0.3, hauteur * 0.74)
      // Styles écrits seulement s'ils changent (moins de recalculs de style à chaque image)
      const transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      if (transform !== e.transform) {
        e.transform = transform
        e.el.style.transform = transform
      }

      if (e.objet !== it) {
        e.objet = it
        e.action.textContent = it.texte ?? "Interagir"
        e.nom.textContent = it.nom ?? ""
        e.nom.hidden = !it.nom
      }
      // Le point s'estompe en s'éloignant
      const loin = THREE.MathUtils.clamp((d - it.rayon) / PORTEE_POINT, 0, 1)
      const attenuation = (1 - loin * 0.4).toFixed(2)
      if (attenuation !== e.attenuation) {
        e.attenuation = attenuation
        e.el.style.setProperty("--attenuation", attenuation)
      }
      this.#etat(e, it === actif ? "proche" : "loin")
    }
    for (const e of this.elements) {
      if (!utilises.has(e)) {
        this.#etat(e, "")
        e.objet = null
      }
    }
  }

  #etat(e, etat) {
    if (e.etat === etat) return
    e.etat = etat
    e.el.classList.toggle("visible", etat !== "")
    e.el.classList.toggle("proche", etat === "proche")
  }
}
