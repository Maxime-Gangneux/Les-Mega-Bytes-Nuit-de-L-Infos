import * as THREE from "three"

/**
 * Écran du visage du robot : deux yeux lumineux dessinés dans un canvas, qui clignent
 * et changent d'expression. Appliqué sur le mesh « Ecran » du modèle GLB.
 */
export class FaceScreen {
  constructor({ couleur = "#7be0ff", largeur = 256, hauteur = 160, flipY = true } = {}) {
    this.canvas = document.createElement("canvas")
    this.canvas.width = largeur
    this.canvas.height = hauteur
    this.ctx = this.canvas.getContext("2d")
    this.couleur = couleur
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.texture.flipY = flipY // false pour les UV d'un modèle glTF
    this.expression = "normal"
    this.ouverture = 1
    this.prochainClignement = 1.5 + Math.random() * 2
    this.tempsClignement = -1
    this.regardX = 0
    this.parle = false
    this.bouche = 0
    this.tempsParole = 0
    this.dessiner()
  }

  /** Active l'animation de bouche (quand Bip parle). */
  parler(actif) {
    if (this.parle === actif) return
    this.parle = actif
    if (!actif) this.bouche = 0
    this.dessiner()
  }

  /** @param {"normal"|"content"|"surpris"|"reflechit"|"triste"|"ecoute"} expression (ecoute : le visiteur écrit à Bip) */
  changerExpression(expression) {
    if (this.expression === expression) return
    this.expression = expression
    this.dessiner()
  }

  update(dt, regardX = 0) {
    // En pleine réflexion (le copilote IA cherche), les trois petits points défilent
    if (this.expression === "reflechit") {
      this.tempsReflexion = (this.tempsReflexion ?? 0) + dt
      const etape = Math.floor(this.tempsReflexion / 0.22) % 3
      if (etape !== this.etapeReflexion) {
        this.etapeReflexion = etape
        this.dessiner()
      }
    }
    let ouverture = 1
    this.prochainClignement -= dt
    if (this.prochainClignement <= 0 && this.tempsClignement < 0) {
      this.tempsClignement = 0
      this.prochainClignement = 2 + Math.random() * 3.5
    }
    if (this.tempsClignement >= 0) {
      this.tempsClignement += dt
      const t = this.tempsClignement / 0.16
      ouverture = t < 1 ? Math.abs(1 - 2 * t) : 1
      if (t >= 1) this.tempsClignement = -1
    }
    const regard = THREE.MathUtils.clamp(regardX, -1, 1)
    let bouche = 0
    if (this.parle) {
      this.tempsParole += dt
      bouche = Math.abs(Math.sin(this.tempsParole * 14) * Math.sin(this.tempsParole * 5.3))
    }
    if (
      Math.abs(ouverture - this.ouverture) > 0.04 ||
      Math.abs(regard - this.regardX) > 0.03 ||
      Math.abs(bouche - this.bouche) > 0.08
    ) {
      this.ouverture = ouverture
      this.regardX = regard
      this.bouche = bouche
      this.dessiner()
    }
  }

  dessiner() {
    const { ctx, canvas } = this
    const w = canvas.width
    const h = canvas.height
    ctx.fillStyle = "#0b0818"
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = this.couleur
    ctx.shadowColor = this.couleur
    ctx.shadowBlur = 18

    const reflechit = this.expression === "reflechit"
    const ecoute = this.expression === "ecoute"
    const decalage = reflechit ? w * 0.05 : ecoute ? -w * 0.04 : this.regardX * w * 0.06
    const ecart = w * 0.19
    const largeurOeil = w * 0.15
    const hauteurOeil = h * (this.parle ? 0.34 : 0.42) * Math.max(0.08, this.ouverture)
    const cy = h * (this.parle ? 0.42 : reflechit ? 0.36 : ecoute ? 0.56 : 0.5)

    for (const cote of [-1, 1]) {
      const cx = w / 2 + cote * ecart + decalage
      if (this.expression === "content" && this.ouverture > 0.5) {
        // Yeux en arc ^^
        ctx.lineWidth = w * 0.05
        ctx.lineCap = "round"
        ctx.strokeStyle = this.couleur
        ctx.beginPath()
        ctx.arc(cx, cy + h * 0.08, largeurOeil * 0.55, Math.PI * 1.1, Math.PI * 1.9)
        ctx.stroke()
      } else if (this.expression === "triste" && this.ouverture > 0.5) {
        // Yeux tombants : demi-ovales
        ctx.beginPath()
        ctx.ellipse(cx, cy + h * 0.04, largeurOeil * 0.5, hauteurOeil * 0.32, 0, 0, Math.PI)
        ctx.fill()
      } else {
        const facteur = this.expression === "surpris" ? 1.25 : reflechit ? 0.75 : ecoute ? 1.1 : 1
        const lw = largeurOeil * facteur
        const lh = hauteurOeil * facteur
        ctx.beginPath()
        ctx.roundRect(cx - lw / 2, cy - lh / 2, lw, lh, Math.min(lw, lh) / 2)
        ctx.fill()
      }
    }
    if (reflechit && !this.parle) {
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = i === this.etapeReflexion ? 1 : 0.3
        ctx.beginPath()
        ctx.arc(w / 2 + (i - 1) * w * 0.09, h * 0.74, w * 0.025, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    if (this.parle) {
      // Petite bouche qui s'ouvre et se ferme
      const lb = w * 0.16
      const hb = h * (0.04 + this.bouche * 0.14)
      ctx.beginPath()
      ctx.roundRect(w / 2 - lb / 2 + decalage, h * 0.74 - hb / 2, lb, hb, hb / 2)
      ctx.fill()
    }
    ctx.shadowBlur = 0
    this.texture.needsUpdate = true
  }

  dispose() {
    this.texture.dispose()
  }
}
