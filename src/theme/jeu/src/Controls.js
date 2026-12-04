/**
 * Entrées du joueur : clavier + souris sur PC, joystick virtuel + glisser sur mobile.
 *
 * Le clavier utilise `event.code` (position physique de la touche) : ZQSD en AZERTY
 * et WASD en QWERTY donnent donc les mêmes codes (KeyW, KeyA, KeyS, KeyD).
 */
const AVANT = ["KeyW", "ArrowUp"]
const ARRIERE = ["KeyS", "ArrowDown"]
const GAUCHE = ["KeyA", "ArrowLeft"]
const DROITE = ["KeyD", "ArrowRight"]
const RAYON_JOYSTICK = 50
/**
 * Au-delà, un déplacement de souris en un seul événement est un saut parasite (bug connu de Chrome
 * avec le pointeur verrouillé, ou premier événement après le verrouillage) : il est ignoré.
 */
const SAUT_SOURIS_MAX = 250

export class Controls {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ mobile: boolean }} options
   */
  constructor(canvas, { mobile }) {
    this.canvas = canvas
    this.mobile = mobile
    this.actif = false
    this.sensibilite = 1
    this.inverserY = false
    this.touches = new Set()
    this.joystick = { x: 0, y: 0 }
    this.regard = { x: 0, y: 0 }
    // Objets réutilisés à chaque image (pas d'allocation dans la boucle de jeu)
    this._deplacement = { x: 0, y: 0 }
    this._regardConsomme = { x: 0, y: 0 }
    this.ecouteurs = { interagir: new Set(), tirer: new Set(), echap: new Set(), verrouPerdu: new Set() }

    this.#clavier()
    if (mobile) this.#tactile()
    else this.#souris()
  }

  /** Vecteur de déplacement normalisé : x = droite, y = avant. */
  get deplacement() {
    let x = this.joystick.x
    let y = this.joystick.y
    if (this.touches.size) {
      const t = (codes) => codes.some((c) => this.touches.has(c))
      x += (t(DROITE) ? 1 : 0) - (t(GAUCHE) ? 1 : 0)
      y += (t(AVANT) ? 1 : 0) - (t(ARRIERE) ? 1 : 0)
    }
    const longueur = Math.hypot(x, y)
    if (longueur > 1) {
      x /= longueur
      y /= longueur
    }
    this._deplacement.x = x
    this._deplacement.y = y
    return this._deplacement
  }

  /** Rotation de caméra accumulée depuis le dernier appel (en radians). */
  consommerRegard() {
    const r = this._regardConsomme
    r.x = this.regard.x * this.sensibilite
    r.y = this.regard.y * this.sensibilite * (this.inverserY ? -1 : 1)
    this.regard.x = 0
    this.regard.y = 0
    return r
  }

  on(evenement, fn) {
    this.ecouteurs[evenement].add(fn)
    return () => this.ecouteurs[evenement].delete(fn)
  }

  /** Déclenche un événement comme si le joueur avait appuyé (ex. toucher une invite). */
  declencher(evenement) {
    this.#emettre(evenement)
  }

  #emettre(evenement) {
    if (!this.actif && evenement !== "echap" && evenement !== "verrouPerdu") return
    for (const fn of this.ecouteurs[evenement]) fn()
  }

  libererSouris() {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }

  verrouillerSouris() {
    if (this.mobile || document.pointerLockElement === this.canvas) return
    this.canvas.requestPointerLock?.()?.catch?.(() => {})
  }

  reinitialiser() {
    this.touches.clear()
    this.joystick.x = 0
    this.joystick.y = 0
    this.regard.x = 0
    this.regard.y = 0
  }

  #clavier() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "Escape") return e.repeat ? undefined : this.#emettre("echap")
      if (!this.actif) return
      if ([...AVANT, ...ARRIERE, ...GAUCHE, ...DROITE, "Space"].includes(e.code)) e.preventDefault()
      this.touches.add(e.code)
      if (e.code === "KeyE" && !e.repeat) this.#emettre("interagir")
    })
    window.addEventListener("keyup", (e) => this.touches.delete(e.code))
    window.addEventListener("blur", () => this.reinitialiser())
  }

  #souris() {
    // Échap en plein jeu : le navigateur libère la souris sans transmettre la touche
    document.addEventListener("pointerlockchange", () => {
      if (!document.pointerLockElement && this.actif) this.#emettre("verrouPerdu")
    })
    let glisser = false
    this.canvas.addEventListener("mousedown", (e) => {
      if (!this.actif) return
      if (document.pointerLockElement !== this.canvas) {
        this.verrouillerSouris()
        glisser = true
        return
      }
      if (e.button === 0) this.#emettre("tirer")
    })
    window.addEventListener("mouseup", () => {
      glisser = false
    })
    window.addEventListener("mousemove", (e) => {
      if (!this.actif) return
      if (document.pointerLockElement === this.canvas || glisser) {
        if (Math.abs(e.movementX) > SAUT_SOURIS_MAX || Math.abs(e.movementY) > SAUT_SOURIS_MAX) return
        this.regard.x += e.movementX * 0.0024
        this.regard.y += e.movementY * 0.0024
      }
    })
  }

  #tactile() {
    const zone = document.getElementById("joystick-zone")
    const base = document.getElementById("joystick")
    const bouton = document.getElementById("joystick-bouton")
    let idJoystick = null
    let origine = { x: 0, y: 0 }

    zone.addEventListener("pointerdown", (e) => {
      if (idJoystick !== null) return
      idJoystick = e.pointerId
      zone.setPointerCapture(e.pointerId)
      origine = { x: e.clientX, y: e.clientY }
      base.style.left = `${e.clientX}px`
      base.style.top = `${e.clientY}px`
      bouton.style.transform = ""
      base.hidden = false
    })
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== idJoystick) return
      let dx = e.clientX - origine.x
      let dy = e.clientY - origine.y
      const d = Math.hypot(dx, dy)
      if (d > RAYON_JOYSTICK) {
        dx = (dx / d) * RAYON_JOYSTICK
        dy = (dy / d) * RAYON_JOYSTICK
      }
      bouton.style.transform = `translate(${dx}px, ${dy}px)`
      this.joystick.x = dx / RAYON_JOYSTICK
      this.joystick.y = -dy / RAYON_JOYSTICK
    })
    const relacher = (e) => {
      if (e.pointerId !== idJoystick) return
      idJoystick = null
      base.hidden = true
      this.joystick.x = 0
      this.joystick.y = 0
    }
    zone.addEventListener("pointerup", relacher)
    zone.addEventListener("pointercancel", relacher)

    // Glisser n'importe où ailleurs sur le canvas = tourner la caméra
    let idRegard = null
    let precedent = { x: 0, y: 0 }
    this.canvas.addEventListener("pointerdown", (e) => {
      if (idRegard !== null) return
      idRegard = e.pointerId
      precedent = { x: e.clientX, y: e.clientY }
    })
    this.canvas.addEventListener("pointermove", (e) => {
      if (e.pointerId !== idRegard) return
      this.regard.x += (e.clientX - precedent.x) * 0.006
      this.regard.y += (e.clientY - precedent.y) * 0.006
      precedent = { x: e.clientX, y: e.clientY }
    })
    const finRegard = (e) => {
      if (e.pointerId === idRegard) idRegard = null
    }
    this.canvas.addEventListener("pointerup", finRegard)
    this.canvas.addEventListener("pointercancel", finRegard)

    const brancher = (id, evenement) => {
      const el = document.getElementById(id)
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault()
        el.classList.add("actif")
        this.#emettre(evenement)
      })
      const off = () => el.classList.remove("actif")
      el.addEventListener("pointerup", off)
      el.addEventListener("pointerleave", off)
    }
    brancher("bouton-interagir", "interagir")
    brancher("bouton-tirer", "tirer")
  }
}
