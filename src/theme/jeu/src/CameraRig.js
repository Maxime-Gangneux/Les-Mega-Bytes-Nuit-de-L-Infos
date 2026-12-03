import * as THREE from "three"

const DISTANCE = 5.2
const HAUTEUR_CIBLE = 1.15
const TANGAGE_MIN = -0.15
const TANGAGE_MAX = 1.15

/**
 * Caméra à la troisième personne : orbite autour du robot, suit en douceur
 * et se rapproche quand un mur se trouve entre elle et le joueur.
 */
export class CameraRig {
  /** @param {THREE.PerspectiveCamera} camera */
  constructor(camera) {
    this.camera = camera
    this.lacet = 0
    this.tangage = 0.38
    this.distance = DISTANCE
    this.cible = new THREE.Vector3()
    this.raycaster = new THREE.Raycaster()
    this.direction = new THREE.Vector3()
    this.voulue = new THREE.Vector3()
  }

  tourner(dx, dy) {
    this.lacet -= dx
    this.tangage = THREE.MathUtils.clamp(this.tangage + dy, TANGAGE_MIN, TANGAGE_MAX)
  }

  /** Place la caméra immédiatement derrière le joueur (après un changement de salle). */
  recaler(position, orientation, bloqueurs = []) {
    this.lacet = orientation + Math.PI
    this.tangage = 0.38
    this.cible.copy(position).y += HAUTEUR_CIBLE
    this.distance = this.#distanceLibre(bloqueurs)
    this.#calculer(this.distance)
    this.camera.position.copy(this.voulue)
    this.camera.lookAt(this.cible)
  }

  /**
   * @param {number} dt
   * @param {THREE.Vector3} positionJoueur
   * @param {THREE.Object3D[]} bloqueurs murs que la caméra ne doit pas traverser
   */
  update(dt, positionJoueur, bloqueurs) {
    const k = 1 - Math.exp(-10 * dt)
    this.cible.x += (positionJoueur.x - this.cible.x) * k
    this.cible.z += (positionJoueur.z - this.cible.z) * k
    this.cible.y += (positionJoueur.y + HAUTEUR_CIBLE - this.cible.y) * k

    const libre = this.#distanceLibre(bloqueurs)
    // On se rapproche vite, on s'éloigne doucement
    const vitesse = libre < this.distance ? 25 : 4
    this.distance += (libre - this.distance) * (1 - Math.exp(-vitesse * dt))

    this.#calculer(this.distance)
    this.camera.position.lerp(this.voulue, 1 - Math.exp(-18 * dt))
    this.camera.lookAt(this.cible)
  }

  /** Distance jusqu'au premier mur derrière le joueur (ou distance normale). */
  #distanceLibre(bloqueurs) {
    this.#calculer(1)
    if (!bloqueurs.length) return DISTANCE
    this.raycaster.set(this.cible, this.direction)
    this.raycaster.far = DISTANCE + 0.3
    const touche = this.raycaster.intersectObjects(bloqueurs, false)[0]
    return touche ? Math.max(0.8, touche.distance - 0.3) : DISTANCE
  }

  #calculer(distance) {
    const cosT = Math.cos(this.tangage)
    this.direction.set(Math.sin(this.lacet) * cosT, Math.sin(this.tangage), Math.cos(this.lacet) * cosT).normalize()
    this.voulue.copy(this.cible).addScaledVector(this.direction, distance)
  }
}
