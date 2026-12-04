import * as THREE from "three"

const HAUTEUR_YEUX = 1.6
const TANGAGE_MAX = 1.35

/**
 * Caméra à la première personne : le regard du visiteur.
 * `lacet` = angle horizontal, `tangage` = regard vers le bas (positif) ou le haut (négatif).
 */
export class CameraRig {
  /** @param {THREE.PerspectiveCamera} camera */
  constructor(camera) {
    this.camera = camera
    this.camera.rotation.order = "YXZ"
    this.lacet = 0
    this.tangage = 0.08
    this.phasePas = 0
    this.balancement = 0
    /** Appelée à chaque pas (pour le son de pas). */
    this.surPas = null
  }

  tourner(dx, dy) {
    this.lacet -= dx
    this.tangage = THREE.MathUtils.clamp(this.tangage + dy, -TANGAGE_MAX, TANGAGE_MAX)
  }

  /** Oriente le regard selon l'orientation d'arrivée (le visiteur regarde vers +Z local tourné de `orientation`). */
  recaler(position, orientation) {
    this.lacet = orientation + Math.PI
    this.tangage = 0.08
    this.balancement = 0
    this.#appliquer(position)
  }

  /**
   * @param {number} dt
   * @param {THREE.Vector3} position position du visiteur (au sol)
   * @param {unknown} _bloqueurs inutilisé en première personne (compatibilité)
   * @param {number} [allure] 0..1, vitesse de marche pour le balancement
   */
  update(dt, position, _bloqueurs, allure = 0) {
    if (allure > 0.1) {
      const avant = Math.sin(this.phasePas)
      this.phasePas += dt * (6 + allure * 5)
      if (avant < 0 && Math.sin(this.phasePas) >= 0) this.surPas?.()
    }
    const cible = allure > 0.1 ? 1 : 0
    this.balancement += (cible - this.balancement) * (1 - Math.exp(-8 * dt))
    this.#appliquer(position)
  }

  #appliquer(position) {
    const b = this.balancement
    const lateral = Math.sin(this.phasePas * 0.5) * 0.03 * b
    // sin² : même rythme et même amplitude que |sin|, mais sans la cassure en bas de chaque pas
    const s = Math.sin(this.phasePas)
    this.camera.position.set(
      position.x + Math.cos(this.lacet) * lateral,
      position.y + HAUTEUR_YEUX + s * s * 0.045 * b,
      position.z - Math.sin(this.lacet) * lateral,
    )
    this.camera.rotation.set(-this.tangage, this.lacet, 0)
  }
}
