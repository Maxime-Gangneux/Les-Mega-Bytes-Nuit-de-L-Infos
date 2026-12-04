/**
 * Le visage-écran de Bip en petit (interface HTML du jeu : discussion, dialogues, bouton du HUD).
 *
 * Même dessin et mêmes humeurs que le visage du site (src/components/dots/bip.tsx) et que l'écran du robot 3D
 * (FaceScreen.js) : c'est le même personnage partout.
 *
 * Humeurs : idle (repos) · listen (il t'écoute taper) · think (il cherche) · talk (il répond)
 *           celebrate (il a trouvé) · point (il te montre le chemin) · fade (rien dans ses fiches)
 *           alert (attention) · sleep (en veille)
 */
const CYAN = "#7be0ff"
const ALERTE = "#ff8a7a"
const ECRAN = "#0b0818"
const reduit = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

/** Tous les visages partagent une seule boucle d'animation ; un visage caché n'est pas redessiné. */
const visages = new Set()
let boucle = 0
function tic(t) {
  for (const v of visages) if (v.canvas.isConnected && v.canvas.offsetParent !== null) v.dessiner(t)
  boucle = visages.size ? requestAnimationFrame(tic) : 0
}

export class VisageMini {
  /** @param {HTMLCanvasElement} canvas @param {number} taille en pixels CSS */
  constructor(canvas, taille = 40) {
    this.canvas = canvas
    this.taille = taille
    this.ctx = canvas.getContext("2d")
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = taille * dpr
    canvas.height = taille * dpr
    canvas.style.width = `${taille}px`
    canvas.style.height = `${taille}px`
    this.ctx.scale(dpr, dpr)
    this._pose = "idle"
    this.etat = { open: 1, lookX: 0, lookY: 0, glow: 1 }
    this.debutFade = 0
    this.minuteur = 0
    if (reduit) this.dessiner(0)
    else {
      visages.add(this)
      if (!boucle) boucle = requestAnimationFrame(tic)
    }
  }

  get pose() {
    return this._pose
  }

  set pose(p) {
    clearTimeout(this.minuteur)
    if (p === this._pose) return
    this._pose = p
    if (p === "fade") this.debutFade = performance.now()
    if (reduit) this.dessiner(0)
  }

  /** Humeur passagère, puis retour à `ensuite`. */
  reagir(pose, duree = 2400, ensuite = "idle") {
    this.pose = pose
    this.minuteur = setTimeout(() => (this.pose = ensuite), duree)
  }

  dessiner(t) {
    const { ctx, taille: s, etat: e } = this
    const pose = this._pose
    ctx.clearRect(0, 0, s, s)

    let bob = reduit ? 0 : Math.sin(t / 1100) * s * 0.012
    if (pose === "celebrate" && !reduit) bob = -Math.abs(Math.sin(t / 180)) * s * 0.07
    if (pose === "alert" && !reduit) bob = Math.sin(t / 55) * s * 0.012
    if (pose === "sleep") bob = 0

    // Antenne
    const cx = s / 2
    const top = s * 0.2 + bob
    ctx.strokeStyle = "#5b6b8c"
    ctx.lineWidth = Math.max(1, s * 0.03)
    ctx.beginPath()
    ctx.moveTo(cx, top)
    ctx.lineTo(cx, top - s * 0.09)
    ctx.stroke()
    const couleur = pose === "alert" ? ALERTE : CYAN
    const pulse = pose === "think" ? 0.5 + 0.5 * Math.sin(t / 160) : pose === "talk" || pose === "listen" ? 0.8 : 0.6
    ctx.fillStyle = couleur
    ctx.globalAlpha = pose === "sleep" ? 0.25 : 0.4 + pulse * 0.6
    ctx.beginPath()
    ctx.arc(cx, top - s * 0.1, s * 0.04, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1

    // Écran
    const w = s * 0.78
    const h = s * 0.56
    const x = (s - w) / 2
    const y = top
    ctx.fillStyle = ECRAN
    ctx.strokeStyle = "rgba(123,224,255,0.35)"
    ctx.lineWidth = Math.max(1, s * 0.025)
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, s * 0.14)
    ctx.fill()
    ctx.stroke()

    // Luminosité (« fade » : l'écran s'éteint quand il n'a rien trouvé, puis se rallume)
    let glow = pose === "sleep" ? 0.35 : 1
    if (pose === "fade") {
      const k = (performance.now() - this.debutFade) / 900
      glow = reduit ? 0.4 : k < 1 ? 1 - k * 0.85 : k < 2.2 ? 0.15 : Math.min(1, 0.15 + (k - 2.2) * 0.9)
    }
    e.glow = reduit ? glow : e.glow + (glow - e.glow) * 0.2

    // Regard
    let lookX = 0
    let lookY = 0
    if (pose === "think") {
      lookX = Math.sin(t / 500) * 0.5 + 0.4
      lookY = -0.5
    } else if (pose === "point") lookX = -0.8
    else if (pose === "listen") {
      lookX = -0.3
      lookY = 0.35
    }
    const k = reduit ? 1 : 0.12
    e.lookX += (lookX - e.lookX) * k
    e.lookY += (lookY - e.lookY) * k

    // Clignement
    const cligne = !reduit && t % 4200 < 130
    const ouverture = pose === "sleep" || cligne ? 0.08 : 1
    e.open = reduit ? ouverture : e.open + (ouverture - e.open) * 0.35

    const parle = pose === "talk"
    const ecart = w * 0.2
    const lo = w * 0.17 * (pose === "alert" ? 1.2 : pose === "listen" ? 1.08 : 1)
    const ho = h * (parle ? 0.34 : pose === "think" ? 0.3 : 0.44) * Math.max(0.08, e.open) * (pose === "alert" || pose === "listen" ? 1.12 : 1)
    const cy = y + h * (parle ? 0.42 : 0.5) + e.lookY * h * 0.15
    const dx = e.lookX * w * 0.08

    ctx.save()
    ctx.globalAlpha = e.glow
    ctx.fillStyle = couleur
    ctx.strokeStyle = couleur
    ctx.shadowColor = couleur
    ctx.shadowBlur = s * 0.12
    for (const cote of [-1, 1]) {
      const ox = cx + cote * ecart + dx
      if ((pose === "celebrate" || pose === "point") && e.open > 0.5) {
        ctx.lineWidth = Math.max(1.2, w * 0.06)
        ctx.lineCap = "round"
        ctx.beginPath()
        ctx.arc(ox, cy + h * 0.08, lo * 0.55, Math.PI * 1.1, Math.PI * 1.9)
        ctx.stroke()
      } else if (pose === "sleep") {
        ctx.lineWidth = Math.max(1, w * 0.04)
        ctx.lineCap = "round"
        ctx.beginPath()
        ctx.moveTo(ox - lo / 2, cy)
        ctx.lineTo(ox + lo / 2, cy)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.roundRect(ox - lo / 2, cy - ho / 2, lo, ho, Math.min(lo, ho) / 2)
        ctx.fill()
      }
    }
    if (parle) {
      const b = reduit ? 0.4 : Math.abs(Math.sin(t / 70) * Math.sin(t / 190))
      const lb = w * 0.18
      const hb = h * (0.05 + b * 0.16)
      ctx.beginPath()
      ctx.roundRect(cx - lb / 2 + dx, y + h * 0.76 - hb / 2, lb, hb, hb / 2)
      ctx.fill()
    }
    if (pose === "think") {
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = e.glow * (reduit || (((t / 220 - i) % 3) + 3) % 3 < 1 ? 1 : 0.3)
        ctx.beginPath()
        ctx.arc(cx + (i - 1) * w * 0.1, y + h * 0.8, s * 0.022, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }
}
