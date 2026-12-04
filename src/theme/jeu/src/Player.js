import * as THREE from "three"

import { resoudreCollisions } from "./Collisions.js"

const VITESSE_MAX = 4.6
const ACCELERATION = 12
const RAYON = 0.42
/** Lissage de l'allure (balancement de tête, pas) : évite qu'elle varie d'une image à l'autre. */
const LISSAGE_ALLURE = 10

/**
 * Le visiteur (le joueur, vu à la première personne) : déplacement relatif au regard,
 * collisions et allure de marche. Bip, le robot guide, le suit (voir Guide.js).
 */
export class Player {
  constructor() {
    this.objet = new THREE.Group()
    this.objet.name = "Visiteur"
    this.position = this.objet.position
    this.vitesse = new THREE.Vector3()
    this.orientation = 0
    this.rayon = RAYON
    this.distanceParcourue = 0
    /** 0..1 : vitesse normalisée, utilisée pour le balancement de tête et les pas */
    this.allure = 0
  }

  placer(position, orientation = 0) {
    this.position.copy(position)
    this.vitesse.set(0, 0, 0)
    this.orientation = orientation
    this.allure = 0
  }

  /**
   * @param {number} dt
   * @param {{x:number,y:number}} entree x = droite, y = avant
   * @param {number} lacet angle horizontal du regard
   * @param {THREE.Box3[]} obstacles
   */
  update(dt, entree, lacet, obstacles) {
    const sin = Math.sin(lacet)
    const cos = Math.cos(lacet)
    // avant = (-sin, -cos), droite = (cos, -sin)
    const cibleX = (entree.x * cos - entree.y * sin) * VITESSE_MAX
    const cibleZ = (-entree.x * sin - entree.y * cos) * VITESSE_MAX
    const k = 1 - Math.exp(-ACCELERATION * dt)
    this.vitesse.x += (cibleX - this.vitesse.x) * k
    this.vitesse.z += (cibleZ - this.vitesse.z) * k

    const avantX = this.position.x
    const avantZ = this.position.z
    const vouluX = avantX + this.vitesse.x * dt
    const vouluZ = avantZ + this.vitesse.z * dt
    this.position.x = vouluX
    this.position.z = vouluZ
    resoudreCollisions(this.position, this.rayon, obstacles)
    // Contre un mur, la vitesse « dans le mur » est annulée : on glisse le long sans à-coup,
    // et on repart aussitôt quand on change de direction (pas d'élan accumulé contre l'obstacle).
    if (dt > 0 && (this.position.x !== vouluX || this.position.z !== vouluZ)) {
      this.vitesse.x = (this.position.x - avantX) / dt
      this.vitesse.z = (this.position.z - avantZ) / dt
    }
    const parcouru = Math.hypot(this.position.x - avantX, this.position.z - avantZ)
    this.distanceParcourue += parcouru

    const allure = dt > 0 ? Math.min(1, parcouru / dt / VITESSE_MAX) : 0
    this.allure += (allure - this.allure) * (1 - Math.exp(-LISSAGE_ALLURE * dt))
    this.orientation = lacet + Math.PI
  }
}
