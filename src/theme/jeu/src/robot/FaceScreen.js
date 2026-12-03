import * as THREE from "three"

/**
 * Écran du visage du robot : deux yeux lumineux dessinés dans un canvas, qui clignent
 * et changent d'expression. Réutilisable sur le futur modèle GLB (mesh « Ecran »).
 */
export class FaceScreen {
  constructor({ couleur = "#7be0ff", largeur = 256, hauteur = 160 } = {}) {
    this.canvas = document.createElement("canvas")
    this.canvas.width = largeur
    this.canvas.height = hauteur
    this.ctx = this.canvas.getContext("2d")
    this.couleur = couleur
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.expression = "normal"
    this.ouverture = 1
    this.prochainClignement = 1.5 + Math.random() * 2
    this.tempsClignement = -1
    this.regardX = 0
    this.dessiner()
  }

  /** @param {"normal"|"content"|"surpris"} expression */
  changerExpression(expression) {
    if (this.expression === expression) return
    this.expression = expression
    this.dessiner()
  }

  update(dt, regardX = 0) {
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
    if (Math.abs(ouverture - this.ouverture) > 0.04 || Math.abs(regard - this.regardX) > 0.03) {
      this.ouverture = ouverture
      this.regardX = regard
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

    const decalage = this.regardX * w * 0.06
    const ecart = w * 0.19
    const largeurOeil = w * 0.15
    const hauteurOeil = h * 0.42 * Math.max(0.08, this.ouverture)
    const cy = h * 0.5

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
      } else {
        const facteur = this.expression === "surpris" ? 1.25 : 1
        const lw = largeurOeil * facteur
        const lh = hauteurOeil * facteur
        ctx.beginPath()
        ctx.roundRect(cx - lw / 2, cy - lh / 2, lw, lh, Math.min(lw, lh) / 2)
        ctx.fill()
      }
    }
    ctx.shadowBlur = 0
    this.texture.needsUpdate = true
  }

  dispose() {
    this.texture.dispose()
  }
}
