import * as THREE from "three"

import { defi1Actif } from "./rooms/casino/bornes.js"
import { Crochetage, gainPour, NB_VERROUS, SECONDES_PAR_TOUR, SENS, tirerCode } from "./rooms/casino/code-coffre.js"

/**
 * Crochetage du coffre du casino : la caméra glisse devant la porte, le joueur tourne le cadran-horloge
 * (glisser en rond, molette ou flèches) : à droite l'heure avance, à gauche elle recule. Trois verrous,
 * trois instants secrets, un seul coffre, une seule ouverture. Les règles sont dans rooms/casino/code-coffre.js,
 * l'affichage dans rooms/casino/coffre.js : ce fichier relie le joueur, la caméra, les sons et les jetons.
 *
 * Les jetons gagnés vont dans le solde commun des quatre jeux (`ndi:defi-1:jetons`), comme leurs gains.
 */

const CLE_COFFRE = "ndi:defi-1:coffre"
const CLE_SOLDE = "ndi:defi-1:jetons"
const EVENEMENT = "ndi:defi-1:change"
const SOLDE_DEPART = 1000

const FOV = 38
const DISTANCE = 1.25
const DUREES = { approche: 1.6, retour: 1.3 }
/** Vitesse du cadran au clavier (secondes d'horloge par seconde). */
const VITESSE_CLAVIER = 4.5
/** Garde-fou : déplacement maximal du cadran sur une image. */
const MAX_PAR_IMAGE = 2.5
const AVANCER = ["ArrowRight", "ArrowUp", "KeyD", "KeyW"]
const RECULER = ["ArrowLeft", "ArrowDown", "KeyA", "KeyS"]

/**
 * Pendant le développement, le coffre est remis à zéro à chaque chargement de la page, pour pouvoir le retester :
 * - avec le serveur de la scène (Vite, `import.meta.env.DEV`) ;
 * - et avec le site Next lancé en local (`npm run dev` sert la scène déjà construite, donc `DEV` est faux) :
 *   adresse en localhost, 127.0.0.1 ou *.localhost ;
 * - ou, n'importe où, avec ?coffre=reset dans l'adresse.
 * Sur le site publié, il ne s'ouvre qu'une fois par navigateur.
 */
export function developpement() {
  const h = location.hostname
  return import.meta.env.DEV || h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h.endsWith(".localhost")
}
try {
  if (developpement() || new URLSearchParams(location.search).get("coffre") === "reset") localStorage.removeItem(CLE_COFFRE)
} catch {
  // stockage indisponible : rien à remettre à zéro
}

const lisse = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

function codeValide(code) {
  return (
    code &&
    Array.isArray(code.instants) &&
    code.instants.length === NB_VERROUS &&
    code.instants.every((t) => Number.isFinite(t) && t >= 0 && t <= 60) &&
    Array.isArray(code.sens) &&
    code.sens.every((s, i) => s === SENS[i])
  )
}

/** État sauvegardé du coffre : ouvert ou non, gain obtenu, et code secret (gardé jusqu'à l'ouverture). */
export function lireEtatCoffre() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE_COFFRE) ?? "null")
    if (d && typeof d === "object") return { ouvert: d.ouvert === true, gain: Number(d.gain) || 0, code: codeValide(d.code) ? d.code : null }
  } catch {
    // stockage indisponible ou corrompu : coffre fermé
  }
  return { ouvert: false, gain: 0, code: null }
}

function ecrireEtat(etat) {
  try {
    localStorage.setItem(CLE_COFFRE, JSON.stringify(etat))
  } catch {
    // stockage plein ou bloqué : le coffre se rouvrira à la prochaine visite
  }
}

/** Crédite le solde commun des jeux du défi 1 et prévient les jeux ouverts dans la même page. */
export function crediterJetons(montant) {
  try {
    const v = Number(localStorage.getItem(CLE_SOLDE))
    const base = Number.isInteger(v) && v >= 0 ? v : SOLDE_DEPART
    localStorage.setItem(CLE_SOLDE, String(base + montant))
  } catch {
    // stockage indisponible
  }
  window.dispatchEvent(new Event(EVENEMENT))
}

export class SessionCoffre {
  constructor(ctx) {
    this.ctx = ctx
    /** libre | approche | jeu | gagne | retour */
    this.phase = "libre"
    /** Coffre de la salle : { habillage, debout, lacet, etat } */
    this.coffre = null
    this.t = 0
    this.crochetage = null
    this.demande = 0
    this.touches = new Set()
    this.glisse = null
    this.accTick = 0
    this.depart = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), regard: new THREE.Vector3(), joueur: new THREE.Vector3(), lacet: 0, tangage: 0, fov: 70 }
    this.cadrage = { position: new THREE.Vector3(), centre: new THREE.Vector3(), cadran: new THREE.Vector3(), normale: new THREE.Vector3(), haut: new THREE.Vector3() }
    this.chemin = null
    this.vecteurs = { regard: new THREE.Vector3(), haut: new THREE.Vector3() }

    this.#creerAide()
    this.surPointerDown = (e) => this.#pointerDown(e)
    this.surPointerMove = (e) => this.#pointerMove(e)
    this.surPointerUp = () => {
      this.glisse = null
    }
    this.surMolette = (e) => this.#molette(e)
    this.surTouche = (e) => this.#touche(e, true)
    this.surRelache = (e) => this.#touche(e, false)
  }

  get actif() {
    return this.phase !== "libre"
  }

  /** @param {{ habillage: object, debout: THREE.Vector3, lacet: number }} coffre */
  enregistrer(coffre) {
    coffre.etat = lireEtatCoffre()
    this.coffre = coffre
    if (coffre.etat.ouvert) coffre.habillage.ouvrirPorte(true)
  }

  oublier() {
    if (this.actif) this.#terminer(true)
    this.coffre?.habillage.liberer()
    this.coffre = null
  }

  /** Texte de la bulle d'interaction. */
  get texte() {
    if (!this.coffre) return ""
    if (!defi1Actif()) return "Coffre · Hors service"
    return this.coffre.etat.ouvert ? "Coffre · Vide" : "Crocheter le coffre"
  }

  // ---------- Entrée / sortie ----------

  ouvrir() {
    const coffre = this.coffre
    if (this.actif || !coffre) return
    const { ctx } = this
    if (!defi1Actif()) {
      ctx.ui.toast("Coffre hors service : active le défi 1 dans le panneau « Défis »", 3000)
      return
    }
    if (coffre.etat.ouvert) {
      ctx.ui.toast(`Le coffre est vide : tu y as déjà trouvé ${coffre.etat.gain} jetons`, 3000)
      return
    }
    // Le code est tiré une fois, puis gardé jusqu'à l'ouverture : on apprend d'un essai à l'autre
    if (!coffre.etat.code) {
      coffre.etat.code = tirerCode()
      ecrireEtat(coffre.etat)
    }
    this.crochetage = new Crochetage(coffre.etat.code)
    this.demande = 0
    this.accTick = 0
    this.touches.clear()
    this.glisse = null

    const { camera, controls, ui, player, audio, cameraRig, guide } = ctx
    this.phase = "approche"
    this.t = 0
    controls.actif = false
    controls.reinitialiser()
    controls.libererSouris()
    ui.bulle(null)
    ui.fermerDialogue(false)
    ui.el.hud.hidden = true
    if (ctx.mobile) ui.el.tactile.hidden = true

    const d = this.depart
    d.position.copy(camera.position)
    d.quaternion.copy(camera.quaternion)
    d.regard.set(0, 0, -1.5).applyQuaternion(camera.quaternion).add(camera.position)
    d.joueur.copy(player.position)
    d.lacet = cameraRig.lacet
    d.tangage = cameraRig.tangage
    d.fov = camera.fov

    // Cadrage : face au cadran, à DISTANCE de la porte
    coffre.habillage.repereMonde(this.cadrage.cadran, this.cadrage.normale, this.cadrage.haut)
    // Le cadran et son afficheur (en dessous) sont centrés à l'écran : on vise leur milieu, un peu sous le cadran
    this.cadrage.centre.copy(this.cadrage.cadran).addScaledVector(this.cadrage.haut, -0.06)
    this.cadrage.position.copy(this.cadrage.centre).addScaledVector(this.cadrage.normale, DISTANCE)
    this.chemin = new THREE.CatmullRomCurve3([d.position.clone(), this.cadrage.position.clone()], false, "centripetal")

    player.placer(coffre.debout, coffre.lacet + Math.PI)
    audio.ui("ouvrir")
    guide.reagir("content", 2000)
  }

  /** Quitte le coffre (Échap, bouton d'aide). */
  fermer() {
    if (this.phase === "jeu" || this.phase === "gagne") this.#retour()
    else if (this.phase === "approche") this.demandeFermeture = true
  }

  #arrivee() {
    this.phase = "jeu"
    const { ctx } = this
    ctx.ui.cacherBulleBip?.()
    this.coffre.habillage.etat.actif = true
    this.aide.hidden = false
    const canvas = ctx.renderer.domElement
    canvas.addEventListener("pointerdown", this.surPointerDown)
    canvas.addEventListener("pointermove", this.surPointerMove)
    window.addEventListener("pointerup", this.surPointerUp)
    window.addEventListener("pointercancel", this.surPointerUp)
    canvas.addEventListener("wheel", this.surMolette, { passive: false })
    window.addEventListener("keydown", this.surTouche)
    window.addEventListener("keyup", this.surRelache)
    if (this.demandeFermeture) {
      this.demandeFermeture = false
      this.#retour()
    }
  }

  #retirerEcouteurs() {
    const canvas = this.ctx.renderer.domElement
    canvas.removeEventListener("pointerdown", this.surPointerDown)
    canvas.removeEventListener("pointermove", this.surPointerMove)
    window.removeEventListener("pointerup", this.surPointerUp)
    window.removeEventListener("pointercancel", this.surPointerUp)
    canvas.removeEventListener("wheel", this.surMolette)
    window.removeEventListener("keydown", this.surTouche)
    window.removeEventListener("keyup", this.surRelache)
    this.touches.clear()
    this.glisse = null
  }

  #retour() {
    const { ctx } = this
    this.phase = "retour"
    this.t = 0
    this.aide.hidden = true
    this.#retirerEcouteurs()
    this.coffre.habillage.etat.actif = false
    ctx.audio.ui("fermer")
    const points = this.chemin.points.slice().reverse()
    points[0] = ctx.camera.position.clone()
    this.chemin = new THREE.CatmullRomCurve3(points, false, "centripetal")
  }

  #terminer(force = false) {
    const { ctx } = this
    const { controls, ui, player, cameraRig, camera } = ctx
    const d = this.depart
    this.#retirerEcouteurs()
    camera.up.set(0, 1, 0)
    if (camera.fov !== d.fov) {
      camera.fov = d.fov
      camera.updateProjectionMatrix()
    }
    player.placer(d.joueur, d.lacet + Math.PI)
    cameraRig.lacet = d.lacet
    cameraRig.tangage = d.tangage
    cameraRig.balancement = 0
    this.aide.hidden = true
    ui.el.hud.hidden = false
    if (ctx.mobile) ui.el.tactile.hidden = false
    if (this.coffre) this.coffre.habillage.etat.actif = false
    this.phase = "libre"
    this.demandeFermeture = false
    if (force) return
    controls.reinitialiser()
    controls.actif = true
    controls.verrouillerSouris()
  }

  // ---------- Saisie ----------

  #pointCadran() {
    const v = this.cadrage.cadran.clone().project(this.ctx.camera)
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight }
  }

  /** Angle du pointeur autour du cadran, à l'écran (dans le sens des aiguilles d'une montre quand il augmente). */
  #angle(e) {
    const p = this.#pointCadran()
    return Math.atan2(e.clientY - p.y, e.clientX - p.x)
  }

  #pointerDown(e) {
    if (this.phase !== "jeu" || e.button > 0) return
    this.glisse = { angle: this.#angle(e) }
    try {
      this.ctx.renderer.domElement.setPointerCapture(e.pointerId)
    } catch {
      // capture impossible : le suivi continue sur le canvas
    }
  }

  #pointerMove(e) {
    if (this.phase !== "jeu" || !this.glisse) return
    const angle = this.#angle(e)
    let delta = angle - this.glisse.angle
    if (delta > Math.PI) delta -= Math.PI * 2
    if (delta < -Math.PI) delta += Math.PI * 2
    // Un tour complet de cadran = SECONDES_PAR_TOUR secondes d'horloge ; sens horaire : l'heure avance
    this.demande += (delta / (Math.PI * 2)) * SECONDES_PAR_TOUR
    this.glisse.angle = angle
  }

  #molette(e) {
    if (this.phase !== "jeu") return
    e.preventDefault()
    // Un cran de molette (100) = 1 s ; vers le bas, l'heure avance
    this.demande += Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) / 100
  }

  #touche(e, enfoncee) {
    if (this.phase !== "jeu") return
    const code = e.code
    if (AVANCER.includes(code) || RECULER.includes(code) || code === "ShiftLeft" || code === "ShiftRight") {
      if (e.code.startsWith("Arrow")) e.preventDefault()
      if (enfoncee) this.touches.add(code)
      else this.touches.delete(code)
    }
  }

  // ---------- Sons ----------

  #son(frequence, duree, gain, type = "sine", glissando = null) {
    const { audio } = this.ctx
    if (!audio.pret) return
    const ac = audio.ac
    const t = ac.currentTime
    const osc = ac.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(frequence, t)
    if (glissando) osc.frequency.exponentialRampToValueAtTime(glissando, t + duree)
    const g = ac.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
    osc.connect(g).connect(audio.effets)
    osc.start(t)
    osc.stop(t + duree + 0.03)
  }

  /** Clic de cadran : plus aigu et plus fort à l'approche du prochain instant. */
  #tic(proximite) {
    this.#son(520 + proximite * 1100, 0.045, 0.025 + proximite * 0.07, "square")
  }

  #sonVerrou() {
    this.#son(150, 0.22, 0.2, "sine", 60)
    this.#son(880, 0.3, 0.07, "triangle")
    setTimeout(() => this.#son(1320, 0.35, 0.06, "triangle"), 90)
  }

  #sonOuverture() {
    this.#son(90, 0.7, 0.25, "sine", 45)
    // Pluie de jetons : une trentaine de tintements aigus, de plus en plus espacés
    for (let i = 0; i < 32; i++) {
      setTimeout(() => this.#son(1500 + Math.random() * 2000, 0.07, 0.02 + Math.random() * 0.025, "triangle"), 500 + i * 55 + i * i * 3)
    }
    ;[523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => this.#son(f, 0.4, 0.07, "triangle"), 120 + i * 90))
    this.ctx.audio.ui("decouverte")
  }

  // ---------- Boucle ----------

  /** Appelée à chaque image pendant la session. */
  update(dt) {
    if (!this.actif) return
    this.t += dt
    const { camera } = this.ctx
    const { regard, haut } = this.vecteurs
    const vertical = new THREE.Vector3(0, 1, 0)
    if (this.phase === "approche") {
      const k = Math.min(1, this.t / DUREES.approche)
      regard.lerpVectors(this.depart.regard, this.cadrage.centre, Math.min(1, k * 1.4))
      haut.lerpVectors(vertical, this.cadrage.haut, lisse(k)).normalize()
      this.#poserCamera(this.chemin.getPointAt(lisse(k)), regard, haut)
      this.#fov(THREE.MathUtils.lerp(this.depart.fov, FOV, lisse(k)))
      if (k >= 1) this.#arrivee()
    } else if (this.phase === "jeu" || this.phase === "gagne") {
      this.#poserCamera(this.cadrage.position, this.cadrage.centre, this.cadrage.haut)
      if (this.phase === "jeu") this.#crocheter(dt)
      else if (this.t > 4.6) this.#retour()
    } else if (this.phase === "retour") {
      const k = Math.min(1, this.t / DUREES.retour)
      regard.lerpVectors(this.cadrage.centre, this.depart.regard, Math.max(0, (k - 0.2) / 0.8))
      haut.lerpVectors(this.cadrage.haut, vertical, lisse(k)).normalize()
      this.#poserCamera(this.chemin.getPointAt(lisse(k)), regard, haut)
      this.#fov(THREE.MathUtils.lerp(FOV, this.depart.fov, lisse(k)))
      if (k >= 1) {
        camera.quaternion.copy(this.depart.quaternion)
        this.#terminer()
      }
    }
  }

  #crocheter(dt) {
    const c = this.crochetage
    let delta = this.demande
    this.demande = 0
    let clavier = 0
    if (AVANCER.some((k) => this.touches.has(k))) clavier += 1
    if (RECULER.some((k) => this.touches.has(k))) clavier -= 1
    const lent = this.touches.has("ShiftLeft") || this.touches.has("ShiftRight")
    delta += clavier * VITESSE_CLAVIER * (lent ? 0.3 : 1) * dt
    delta = Math.max(-MAX_PAR_IMAGE, Math.min(MAX_PAR_IMAGE, delta))

    const evenements = c.mettreAJour(delta, dt)
    const indice = c.indice()
    Object.assign(this.coffre.habillage.etat, {
      temps: c.temps,
      cible: c.cible,
      verrous: c.verrous,
      proximite: indice.proximite,
      maintien: indice.maintien,
      enPrise: indice.enPrise,
      ouvert: c.ouvert,
      actif: true,
    })

    // Clics du cadran : un toutes les 0,5 s d'horloge parcourues
    this.accTick += Math.abs(delta)
    while (this.accTick >= 0.5) {
      this.accTick -= 0.5
      this.#tic(indice.proximite)
    }

    for (const evenement of evenements) {
      if (evenement.type === "ouvert") this.#reussir()
      else {
        this.#sonVerrou()
        this.ctx.ui.toast(`Verrou ${evenement.numero} sur ${NB_VERROUS} débloqué`, 1800)
      }
    }
  }

  #reussir() {
    const { ctx, coffre, crochetage } = this
    const gain = gainPour(crochetage.duree)
    coffre.etat = { ouvert: true, gain, code: coffre.etat.code }
    ecrireEtat(coffre.etat)
    crediterJetons(gain)
    this.#sonOuverture()
    coffre.habillage.ouvrirPorte()
    coffre.habillage.jaillir(gain)
    ctx.ui.toast(`Coffre ouvert ! +${gain} jetons`, 3600)
    ctx.reagir?.("content", 3000)
    this.aide.hidden = true
    this.#retirerEcouteurs()
    this.phase = "gagne"
    this.t = 0
  }

  #poserCamera(position, cible, haut) {
    const { camera } = this.ctx
    camera.position.copy(position)
    camera.up.copy(haut)
    camera.lookAt(cible)
  }

  #fov(valeur) {
    const { camera } = this.ctx
    if (camera.fov === valeur) return
    camera.fov = valeur
    camera.updateProjectionMatrix()
  }

  // ---------- Aide « Quitter » ----------

  #creerAide() {
    const aide = document.createElement("button")
    aide.id = "aide-coffre"
    aide.type = "button"
    aide.hidden = true
    aide.innerHTML =
      "<span>Tourne le cadran : droite = l'heure avance, gauche = elle recule</span><kbd data-pc>← →</kbd><kbd data-pc>Échap</kbd><span>Quitter</span>"
    aide.addEventListener("click", () => this.fermer())
    document.body.appendChild(aide)
    this.aide = aide
  }
}
