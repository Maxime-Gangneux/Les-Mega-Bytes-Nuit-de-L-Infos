import * as THREE from "three"

import { FaceScreen } from "./FaceScreen.js"

export const CHEMIN_ROBOT = "models/bip.glb"

/**
 * Robot Bip modélisé dans Blender (GLB riggé : animations Idle, Walk, Shoot).
 * Même interface que le modèle provisoire : `objet`, `visage`, `update(dt, vitesse)`, `dispose()`.
 */
export class GlbRobot {
  /** @param {import("../AssetLoader.js").AssetLoader} loader */
  constructor(loader) {
    this.objet = loader.instance(CHEMIN_ROBOT)
    this.objet.name = "Robot"
    this.visage = new FaceScreen({ flipY: false })
    this.materiaux = []

    this.objet.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = true
      o.receiveShadow = false
      if (o.material?.name === "Ecran") {
        const ecran = new THREE.MeshBasicMaterial({ map: this.visage.texture })
        ecran.color.setScalar(2.2) // les yeux dépassent le seuil du bloom, le fond reste sombre
        o.material = ecran
        o.castShadow = false
        this.materiaux.push(ecran)
      }
    })

    this.mixer = new THREE.AnimationMixer(this.objet)
    const clips = loader.animations(CHEMIN_ROBOT)
    const action = (nom) => {
      const clip = THREE.AnimationClip.findByName(clips, nom)
      return clip ? this.mixer.clipAction(clip) : null
    }
    this.idle = action("Idle")
    this.marche = action("Walk")
    this.tir = action("Shoot")
    for (const a of [this.idle, this.marche]) {
      if (!a) continue
      a.play()
      a.setEffectiveWeight(0)
    }
    if (this.tir) {
      this.tir.setLoop(THREE.LoopOnce, 1)
      this.tir.clampWhenFinished = false
    }
    this.poidsMarche = 0
    this.poidsTir = 0
    /** En vol (Bip guide) : pas d'animation de marche, l'hélice accélère avec la vitesse. */
    this.enVol = true
    this.helice = this.objet.getObjectByName("helice")
    this.angleHelice = 0
    this.qHelice = new THREE.Quaternion()
    this.axeY = new THREE.Vector3(0, 1, 0)
  }

  tirer() {
    if (!this.tir) return
    this.tir.reset().play()
    this.poidsTir = 1
  }

  update(dt, vitesse) {
    // Fondu doux entre repos et marche selon la vitesse
    const cible = this.enVol ? 0 : THREE.MathUtils.smoothstep(vitesse, 0.05, 0.45)
    this.poidsMarche += (cible - this.poidsMarche) * (1 - Math.exp(-10 * dt))
    if (this.tir && !this.tir.isRunning()) this.poidsTir = Math.max(0, this.poidsTir - dt * 6)
    const base = 1 - this.poidsTir * 0.85
    this.idle?.setEffectiveWeight((1 - this.poidsMarche) * base)
    if (this.marche) {
      this.marche.setEffectiveWeight(this.poidsMarche * base)
      this.marche.setEffectiveTimeScale(0.7 + vitesse * 0.6)
    }
    this.tir?.setEffectiveWeight(this.poidsTir)
    this.mixer.update(dt)
    if (this.enVol && this.helice) {
      // Le mixer réécrit la rotation à chaque image : on ajoute un tour supplémentaire cumulé
      this.angleHelice += dt * vitesse * 28
      this.helice.quaternion.multiply(this.qHelice.setFromAxisAngle(this.axeY, this.angleHelice))
    }
    this.visage.update(dt)
  }

  dispose() {
    this.mixer.stopAllAction()
    for (const m of this.materiaux) m.dispose()
    this.visage.dispose()
  }
}
