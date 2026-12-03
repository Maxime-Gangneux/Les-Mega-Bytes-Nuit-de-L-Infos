/**
 * Charge et décharge les salles. Le code de chaque salle est chargé à la demande
 * (import dynamique) et toute sa mémoire GPU est libérée quand on la quitte.
 */
const SALLES = {
  musee: () => import("./rooms/Museum.js"),
  casino: () => import("./rooms/Casino.js"),
  surveillance: () => import("./rooms/Surveillance.js"),
  bonus: () => import("./rooms/Bonus.js"),
}

export class SceneManager {
  constructor(ctx) {
    this.ctx = ctx
    /** @type {import("./rooms/Room.js").Room | null} */
    this.salle = null
    this.idSalle = null
    this.enTransition = false
  }

  /**
   * @param {keyof typeof SALLES} id
   * @param {string} [arrivee] nom du point d'apparition
   * @param {(ratio: number) => void} [surProgression]
   */
  async charger(id, arrivee = "depart", surProgression) {
    const { ctx } = this
    if (this.salle) {
      this.salle.dispose()
      this.salle = null
    }
    const moduleSalle = await SALLES[id]()
    surProgression?.(0.15)
    const Classe = moduleSalle.default
    await ctx.loader.chargerTout(Classe.modeles, (p) => surProgression?.(0.15 + p * 0.6))

    const salle = new Classe(ctx)
    await salle.construire()
    ctx.scene.add(salle.racine)
    this.salle = salle
    this.idSalle = id
    surProgression?.(0.85)

    ctx.scene.updateMatrixWorld(true) // nécessaire pour les rayons caméra/murs dès la 1re image
    const point = salle.apparitions[arrivee] ?? salle.apparitions.depart
    ctx.player.placer(point.position, point.orientation)
    ctx.cameraRig.recaler(point.position, point.orientation, salle.bloqueursCamera)
    ctx.ui.majHud({ salle: salle.nom })
    ctx.ui.afficherBoutonTirer(salle.tireur)
    ctx.ui.fermerInfo()

    ctx.surNouvelleSalle?.(salle, point)

    // Compile les shaders maintenant pour éviter une saccade à la première image
    await ctx.renderer.compileAsync(ctx.scene, ctx.camera)
    surProgression?.(1)
    return salle
  }

  /** Changement de salle avec fondu au noir. */
  async allerA(id, arrivee) {
    if (this.enTransition) return
    this.enTransition = true
    const { ctx } = this
    ctx.controls.actif = false
    ctx.controls.reinitialiser()
    await ctx.ui.fondu(true)
    try {
      await this.charger(id, arrivee)
    } finally {
      await ctx.ui.fondu(false)
      ctx.controls.actif = true
      this.enTransition = false
    }
  }
}
