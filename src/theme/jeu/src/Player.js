import * as THREE from "three"

import { resoudreCollisions } from "./Collisions.js"
import { PlaceholderRobot } from "./robot/PlaceholderRobot.js"

const VITESSE_MAX = 4.6
const ACCELERATION = 14
const RAYON = 0.42

/**
 * Le robot joueur : déplacement relatif à la caméra, rotation douce, collisions.
 */
export class Player {
  constructor() {
    this.modele = new PlaceholderRobot()
    this.objet = new THREE.Group()
    this.objet.add(this.modele.objet)
    this.objet.add(creerOmbreDouce())
    this.position = this.objet.position
    this.vitesse = new THREE.Vector3()
    this.orientation = 0
    this.rayon = RAYON
    this.distanceParcourue = 0
  }

  placer(position, orientation = 0) {
    this.position.copy(position)
    this.vitesse.set(0, 0, 0)
    this.orientation = orientation
    this.modele.objet.rotation.y = orientation
  }

  /**
   * @param {number} dt
   * @param {{x:number,y:number}} entree x = droite, y = avant
   * @param {number} lacetCamera angle horizontal de la caméra
   * @param {THREE.Box3[]} obstacles
   */
  update(dt, entree, lacetCamera, obstacles) {
    const sin = Math.sin(lacetCamera)
    const cos = Math.cos(lacetCamera)
    // avant = (-sin, -cos), droite = (cos, -sin)
    const cibleX = (entree.x * cos - entree.y * sin) * VITESSE_MAX
    const cibleZ = (-entree.x * sin - entree.y * cos) * VITESSE_MAX
    const k = 1 - Math.exp(-ACCELERATION * dt)
    this.vitesse.x += (cibleX - this.vitesse.x) * k
    this.vitesse.z += (cibleZ - this.vitesse.z) * k

    const avant = this.position.clone()
    this.position.x += this.vitesse.x * dt
    this.position.z += this.vitesse.z * dt
    resoudreCollisions(this.position, this.rayon, obstacles)
    this.distanceParcourue += Math.hypot(this.position.x - avant.x, this.position.z - avant.z)

    const vitesse = Math.hypot(this.vitesse.x, this.vitesse.z)
    if (vitesse > 0.3) {
      const cible = Math.atan2(this.vitesse.x, this.vitesse.z)
      let delta = cible - this.orientation
      delta = Math.atan2(Math.sin(delta), Math.cos(delta))
      this.orientation += delta * (1 - Math.exp(-12 * dt))
    }
    this.modele.objet.rotation.y = this.orientation
    this.modele.update(dt, Math.min(1, vitesse / VITESSE_MAX))
  }

  get visage() {
    return this.modele.visage
  }
}

/** Petite ombre ronde sous le robot, visible même quand les ombres sont désactivées. */
function creerOmbreDouce() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext("2d")
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, "rgba(10,5,30,0.55)")
  g.addColorStop(1, "rgba(10,5,30,0)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  const ombre = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  )
  ombre.rotation.x = -Math.PI / 2
  ombre.position.y = 0.01
  ombre.renderOrder = 1
  return ombre
}
