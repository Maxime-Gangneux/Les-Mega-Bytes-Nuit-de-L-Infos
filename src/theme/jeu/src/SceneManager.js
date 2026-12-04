/**
 * Charge et décharge les salles. Le code de chaque salle est chargé à la demande
 * (import dynamique) et toute sa mémoire GPU est libérée quand on la quitte.
 * Pendant qu'on visite une salle, le code et les modèles des autres salles sont
 * téléchargés en arrière-plan (sans coût GPU) pour un changement quasi instantané.
 */
const SALLES = {
  musee: () => import("./rooms/Museum.js"),
  casino: () => import("./rooms/Casino.js"),
  surveillance: () => import("./rooms/Surveillance.js"),
  bonus: () => import("./rooms/Bonus.js"),
}

/** Ordre de préchargement depuis chaque salle (les plus probables d'abord). */
const VOISINES = {
  musee: ["casino", "surveillance", "bonus"],
  casino: ["musee", "surveillance", "bonus"],
  surveillance: ["musee", "casino", "bonus"],
  bonus: ["musee", "casino", "surveillance"],
}

const quandInactif = (fn) =>
  "requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 600)

export class SceneManager {
  constructor(ctx) {
    this.ctx = ctx
    /** @type {import("./rooms/Room.js").Room | null} */
    this.salle = null
    this.idSalle = null
    this.enTransition = false
    this.jetonPrechargement = 0
    /** Appelée après chaque chargement de salle (ex. forcer la mise à jour des ombres). */
    this.surCharge = null
  }

  /**
   * @param {keyof typeof SALLES} id
   * @param {string} [arrivee] nom du point d'apparition
   * @param {(ratio: number) => void} [surProgression]
   */
  async charger(id, arrivee = "depart", surProgression) {
    const { ctx } = this
    this.jetonPrechargement++ // annule un préchargement en cours
    // Le module de la salle suivante est chargé avant de libérer l'ancienne :
    // les modèles communs aux deux (ou la même salle, en cas de changement de qualité) restent en cache.
    const moduleSalle = await SALLES[id]()
    const Classe = moduleSalle.default
    surProgression?.(0.1)
    if (this.salle) {
      ctx.loader.garder = new Set(Classe.modeles)
      try {
        this.salle.dispose()
      } finally {
        ctx.loader.garder = new Set()
      }
      this.salle = null
    }
    await ctx.loader.chargerTout(Classe.modeles, (p) => surProgression?.(0.1 + p * 0.65))

    const salle = new Classe(ctx)
    await salle.construire()
    ctx.scene.add(salle.racine)
    this.salle = salle
    this.idSalle = id
    surProgression?.(0.8)

    ctx.scene.updateMatrixWorld(true) // nécessaire pour les rayons caméra/murs dès la 1re image
    const point = salle.apparitions[arrivee] ?? salle.apparitions.depart
    ctx.player.placer(point.position, point.orientation)
    ctx.cameraRig.recaler(point.position, point.orientation, salle.bloqueursCamera)
    ctx.ui.majHud({ salle: salle.nom })
    ctx.ui.afficherBoutonTirer(salle.tireur)
    ctx.ui.fermerInfo()

    ctx.surNouvelleSalle?.(salle, point)

    // Compile les shaders maintenant pour éviter une saccade à la première image
    surProgression?.(0.85)
    await ctx.renderer.compileAsync(ctx.scene, ctx.camera)
    this.surCharge?.(salle)
    surProgression?.(1)
    this.prechargerVoisines(id)
    return salle
  }

  /** Télécharge en tâche de fond le code puis les modèles des autres salles, une par une. */
  prechargerVoisines(id) {
    const jeton = this.jetonPrechargement
    const file = [...(VOISINES[id] ?? [])]
    const suivante = () => {
      if (jeton !== this.jetonPrechargement || file.length === 0) return
      const autre = file.shift()
      quandInactif(async () => {
        if (jeton !== this.jetonPrechargement) return
        try {
          const { default: Classe } = await SALLES[autre]()
          if (jeton !== this.jetonPrechargement) return
          await this.ctx.loader.precharger(Classe.modeles)
        } catch {
          /* hors ligne ou erreur : la salle se chargera normalement */
        }
        suivante()
      })
    }
    // Laisse d'abord la salle s'afficher et le joueur démarrer
    setTimeout(suivante, 1500)
  }

  /** Changement de salle avec fondu au noir. */
  async allerA(id, arrivee) {
    if (this.enTransition) return
    this.enTransition = true
    const { ctx } = this
    ctx.controls.actif = false
    ctx.controls.reinitialiser()
    // Le code de la salle se télécharge pendant le fondu
    SALLES[id]?.().catch(() => {})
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
