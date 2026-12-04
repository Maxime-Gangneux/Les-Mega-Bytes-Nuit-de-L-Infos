import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

import { FaceScreen } from "./FaceScreen.js"

/**
 * ⚠️ MODÈLE PROVISOIRE : sera remplacé par le robot modélisé dans Blender (GLB riggé).
 * Il expose la même interface que le futur modèle : `objet`, `update(dt, vitesse)`, `visage`.
 */
export class PlaceholderRobot {
  constructor() {
    this.objet = new THREE.Group()
    this.objet.name = "Robot"
    this.temps = 0
    this.phaseMarche = 0
    this.visage = new FaceScreen()

    const blanc = new THREE.MeshPhysicalMaterial({
      color: "#f7f5ff",
      roughness: 0.32,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
    })
    const accent = new THREE.MeshPhysicalMaterial({ color: "#ff8f6b", roughness: 0.4, clearcoat: 0.6 })
    const sombre = new THREE.MeshStandardMaterial({ color: "#2a2540", roughness: 0.5, metalness: 0.3 })
    const ecran = new THREE.MeshBasicMaterial({ map: this.visage.texture })
    this.materiaux = [blanc, accent, sombre, ecran]

    // Pieds (restent au sol)
    const geoPied = new RoundedBoxGeometry(0.26, 0.16, 0.36, 3, 0.07)
    this.pieds = [-1, 1].map((cote) => {
      const pied = new THREE.Mesh(geoPied, blanc)
      pied.position.set(cote * 0.17, 0.08, 0)
      this.objet.add(pied)
      return pied
    })

    // Partie haute qui flotte légèrement
    this.haut = new THREE.Group()
    this.objet.add(this.haut)

    const corps = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), blanc)
    corps.scale.set(1, 1.05, 0.92)
    corps.position.y = 0.5
    this.haut.add(corps)

    const ceinture = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 12, 40), accent)
    ceinture.rotation.x = Math.PI / 2
    ceinture.position.y = 0.42
    this.haut.add(ceinture)

    this.tete = new THREE.Group()
    this.tete.position.y = 0.98
    this.haut.add(this.tete)

    const crane = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.6, 0.62, 6, 0.24), blanc)
    this.tete.add(crane)

    const visiere = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.42, 0.06, 4, 0.025), sombre)
    visiere.position.z = 0.29
    this.tete.add(visiere)

    const geoEcran = new THREE.PlaneGeometry(0.56, 0.36)
    const plan = new THREE.Mesh(geoEcran, ecran)
    plan.name = "Ecran"
    plan.position.z = 0.325
    this.tete.add(plan)

    // Oreilles
    for (const cote of [-1, 1]) {
      const oreille = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 20), accent)
      oreille.rotation.z = Math.PI / 2
      oreille.position.x = cote * 0.41
      this.tete.add(oreille)
    }

    // Hélice sur la tête
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10), sombre)
    tige.position.y = 0.38
    this.tete.add(tige)
    this.helice = new THREE.Group()
    this.helice.position.y = 0.47
    this.tete.add(this.helice)
    const geoPale = new RoundedBoxGeometry(0.42, 0.025, 0.1, 2, 0.012)
    for (let i = 0; i < 2; i++) {
      const pale = new THREE.Mesh(geoPale, accent)
      pale.rotation.y = (i * Math.PI) / 2
      this.helice.add(pale)
    }
    const moyeu = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), blanc)
    this.helice.add(moyeu)

    // Bras
    const geoBras = new THREE.CapsuleGeometry(0.07, 0.18, 6, 12)
    this.bras = [-1, 1].map((cote) => {
      const pivot = new THREE.Group()
      pivot.position.set(cote * 0.36, 0.64, 0)
      const bras = new THREE.Mesh(geoBras, blanc)
      bras.position.y = -0.14
      pivot.add(bras)
      const main = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), accent)
      main.position.y = -0.3
      pivot.add(main)
      pivot.rotation.z = cote * 0.15
      this.haut.add(pivot)
      return pivot
    })

    this.objet.traverse((o) => {
      if (o.isMesh) o.castShadow = true
    })
    plan.castShadow = false
  }

  /**
   * @param {number} dt
   * @param {number} vitesse vitesse normalisée 0..1
   */
  update(dt, vitesse) {
    this.temps += dt
    this.phaseMarche += dt * (4 + vitesse * 9) * (vitesse > 0.05 ? 1 : 0)
    const marche = THREE.MathUtils.smoothstep(vitesse, 0, 0.4)
    const s = Math.sin(this.phaseMarche)

    // Flottement au repos + rebond de marche
    const flotte = Math.sin(this.temps * 2.2) * 0.03 * (1 - marche)
    const rebond = Math.abs(s) * 0.06 * marche
    this.haut.position.y = flotte + rebond
    this.haut.rotation.z = s * 0.06 * marche
    this.haut.rotation.x = 0.1 * marche
    this.tete.rotation.z = -s * 0.05 * marche + Math.sin(this.temps * 1.3) * 0.03 * (1 - marche)

    this.pieds[0].position.z = s * 0.16 * marche
    this.pieds[1].position.z = -s * 0.16 * marche
    this.pieds[0].position.y = 0.08 + Math.max(0, s) * 0.08 * marche
    this.pieds[1].position.y = 0.08 + Math.max(0, -s) * 0.08 * marche
    this.bras[0].rotation.x = -s * 0.7 * marche
    this.bras[1].rotation.x = s * 0.7 * marche

    this.helice.rotation.y += dt * (3 + vitesse * 22)
    this.visage.update(dt)
  }

  dispose() {
    this.objet.traverse((o) => o.geometry?.dispose())
    for (const m of this.materiaux) m.dispose()
    this.visage.dispose()
  }
}
