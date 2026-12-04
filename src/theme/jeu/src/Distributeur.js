import * as THREE from "three"

import { crediterJetons, developpement } from "./Coffre.js"
import { defi1Actif } from "./rooms/casino/bornes.js"
import { composerJetons, prixA, Trading } from "./rooms/casino/trading.js"

/**
 * Les distributeurs du casino : un Easter egg facultatif, le « Cours du Temps ». La caméra glisse face à l'écran du
 * distributeur ; une courbe de bourse instable (elle monte, descend, remonte, différente à chaque fois) : il faut PRENDRE
 * au bon moment avant la clôture ou la liquidation, puis RETIRER ou REMISER (trois trades au plus). Le retrait sort des jetons qui FLOTTENT dans l'air : on les ramasse en
 * cliquant dessus (ceux qu'on laisse sont ramassés en quittant). Un seul retrait par distributeur.
 *
 * Règles : rooms/casino/trading.js · affichage : rooms/casino/distributeur.js · ce fichier : joueur, caméra, sons, jetons.
 * Les jetons vont dans le solde commun des quatre jeux (`ndi:defi-1:jetons`), comme le coffre.
 */

const CLE = "ndi:defi-1:atm"
const FOV = 40
const DUREES = { approche: 1.5, retour: 1.2 }
const lisse = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

function lireEtats() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE) ?? "null")
    if (d && typeof d === "object") return d
  } catch {
    // stockage indisponible ou corrompu : distributeurs neufs
  }
  return {}
}

function ecrireEtats(etats) {
  try {
    localStorage.setItem(CLE, JSON.stringify(etats))
  } catch {
    // stockage plein ou bloqué
  }
}

// En développement (ou avec ?atm=reset), les distributeurs sont remis à zéro à chaque chargement, comme le coffre.
try {
  if (developpement() || new URLSearchParams(location.search).get("atm") === "reset") localStorage.removeItem(CLE)
} catch {
  // rien à remettre à zéro
}

export class SessionDistributeur {
  constructor(ctx) {
    this.ctx = ctx
    /** libre | approche | jeu | retour */
    this.phase = "libre"
    this.atms = []
    this.atm = null
    this.t = 0
    this.trading = null
    this.points = []
    this.apresKrach = -1
    this.pret = false
    this.recolte = 0
    this.accTick = 0
    this.demandeFermeture = false
    this.rayon = new THREE.Raycaster()
    this.pointeur = new THREE.Vector2()
    this.depart = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), regard: new THREE.Vector3(), joueur: new THREE.Vector3(), lacet: 0, tangage: 0, fov: 70 }
    this.cadrage = { position: new THREE.Vector3(), centre: new THREE.Vector3(), normale: new THREE.Vector3(), haut: new THREE.Vector3(), distance: 1 }
    this.chemin = null
    this.vecteurs = { regard: new THREE.Vector3(), haut: new THREE.Vector3() }
    this.#creerAide()
    this.surPointerMove = (e) => this.#pointerMove(e)
    this.surPointerDown = (e) => this.#pointerDown(e)
    this.surTouche = (e) => this.#touche(e)
  }

  get actif() {
    return this.phase !== "libre"
  }

  /** @param {{ id: string, nom: string, habillage: object, debout: THREE.Vector3, lacet: number }} atm */
  enregistrer(atm) {
    atm.etat = lireEtats()[atm.id] ?? { fait: false, gain: 0 }
    this.atms.push(atm)
  }

  oublier() {
    if (this.actif) this.#terminer(true)
    for (const atm of this.atms) atm.habillage.liberer()
    this.atms = []
    this.atm = null
  }

  texte(atm) {
    if (!defi1Actif()) return "Distributeur · Hors service"
    return atm.etat.fait ? "Distributeur · Vide" : "Retirer des jetons"
  }

  // ---------- Entrée / sortie ----------

  ouvrir(atm) {
    if (this.actif) return
    const { ctx } = this
    if (!defi1Actif()) {
      ctx.ui.toast("Distributeur hors service : active le défi 1 dans le panneau « Défis »", 3000)
      return
    }
    if (atm.etat.fait) {
      ctx.ui.toast(`Ce distributeur est vide : tu y as déjà joué (${atm.etat.gain} jetons retirés)`, 3200)
      return
    }
    this.atm = atm
    this.trading = new Trading()
    this.points = []
    this.apresKrach = -1
    this.recolte = 0
    this.accTick = 0
    this.pret = false
    this.#synchroniser()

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

    // Cadrage : l'écran occupe environ 60 % de l'affichage, face à la caméra
    const { largeur, hauteur } = atm.habillage.repereMonde(this.cadrage.centre, this.cadrage.normale, this.cadrage.haut)
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV) / 2)
    this.cadrage.distance = Math.max(0.35, hauteur / (0.62 * 2 * tan), largeur / (0.62 * 2 * tan * camera.aspect))
    this.cadrage.position.copy(this.cadrage.centre).addScaledVector(this.cadrage.normale, this.cadrage.distance)
    this.chemin = new THREE.CatmullRomCurve3([d.position.clone(), this.cadrage.position.clone()], false, "centripetal")

    player.placer(atm.debout, atm.lacet + Math.PI)
    audio.ui("ouvrir")
    guide.reagir("content", 2000)
  }

  fermer() {
    if (this.phase === "jeu") this.#retour()
    else if (this.phase === "approche") this.demandeFermeture = true
  }

  #arrivee() {
    this.phase = "jeu"
    this.ctx.ui.cacherBulleBip?.()
    const canvas = this.ctx.renderer.domElement
    canvas.addEventListener("pointermove", this.surPointerMove)
    canvas.addEventListener("pointerdown", this.surPointerDown)
    window.addEventListener("keydown", this.surTouche)
    this.aide.hidden = false
    if (this.demandeFermeture) {
      this.demandeFermeture = false
      this.#retour()
    }
  }

  #retirerEcouteurs() {
    const canvas = this.ctx.renderer.domElement
    canvas.removeEventListener("pointermove", this.surPointerMove)
    canvas.removeEventListener("pointerdown", this.surPointerDown)
    window.removeEventListener("keydown", this.surTouche)
    canvas.style.cursor = ""
  }

  #retour() {
    const { ctx } = this
    this.#ramasserTout(true)
    this.phase = "retour"
    this.t = 0
    this.aide.hidden = true
    this.#retirerEcouteurs()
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
    this.phase = "libre"
    this.demandeFermeture = false
    if (force) return
    controls.reinitialiser()
    controls.actif = true
    controls.verrouillerSouris()
  }

  // ---------- Saisie ----------

  #viser(e) {
    const r = this.ctx.renderer.domElement.getBoundingClientRect()
    this.pointeur.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    this.rayon.setFromCamera(this.pointeur, this.ctx.camera)
    return r
  }

  #pointerMove(e) {
    if (this.phase !== "jeu") return
    const r = this.#viser(e)
    const hab = this.atm.habillage
    const jeton = hab.trouverJeton(this.ctx.camera, e.clientX - r.left, e.clientY - r.top, r.width, r.height)
    hab.survolerJeton(jeton)
    const bouton = jeton ? null : hab.boutonSous(this.rayon)
    hab.ui.survol = bouton?.id ?? null
    this.ctx.renderer.domElement.style.cursor = jeton || bouton ? "pointer" : ""
  }

  #pointerDown(e) {
    if (this.phase !== "jeu" || e.button > 0) return
    const r = this.#viser(e)
    const hab = this.atm.habillage
    const jeton = hab.trouverJeton(this.ctx.camera, e.clientX - r.left, e.clientY - r.top, r.width, r.height)
    if (jeton) return this.#ramasser(jeton)
    const bouton = hab.boutonSous(this.rayon)
    if (bouton) this.#action(bouton.id)
  }

  #touche(e) {
    if (this.phase !== "jeu") return
    if (e.code === "Enter" || e.code === "Space") {
      e.preventDefault()
      const g = this.trading
      if (g.etat === "intro") this.#action("ouvrir")
      else if (g.etat === "trade") this.#action("prendre")
      else if (g.etat === "choix") this.#action("retirer")
      else if (this.atm.habillage.ui.phase === "retrait") this.#action("toutPrendre")
    } else if (e.code === "KeyR") {
      this.#action("remiser")
    } else if (e.code === "Escape") {
      this.fermer() // en plus du réglage général, pour que Échap quitte à coup sûr
    }
  }

  // ---------- Actions ----------

  #action(id) {
    const g = this.trading
    if (id === "ouvrir" && g.etat === "intro") {
      g.ouvrir()
      this.points = [{ t: 0, p: 1 }]
      this.#son(660, 0.12, 0.08, "triangle")
    } else if (id === "prendre" && g.etat === "trade") {
      const v = g.prendre()
      if (v !== null) {
        this.#son(880, 0.18, 0.1, "triangle")
        setTimeout(() => this.#son(1320, 0.3, 0.09, "triangle"), 90)
        this.ctx.ui.toast(`Position encaissée : ${v} jetons`, 1600)
      }
    } else if (id === "remiser" && g.etat === "choix") {
      if (g.remiser()) {
        this.points = [{ t: 0, p: 1 }]
        this.#son(220, 0.25, 0.1, "sawtooth", 440)
      }
    } else if (id === "retirer" && g.etat === "choix") {
      const gain = g.retirer()
      this.#sortirJetons(gain)
    } else if (id === "toutPrendre") {
      this.#ramasserTout(false)
    } else if (id === "quitter") {
      this.fermer()
      return
    }
    this.#synchroniser()
  }

  /** Les jetons sortent de la fente et restent suspendus dans l'air. */
  #sortirJetons(montant) {
    const hab = this.atm.habillage
    hab.faireFlotter(composerJetons(montant), this.cadrage.distance)
    this.atm.etat = { fait: true, gain: montant }
    const etats = lireEtats()
    etats[this.atm.id] = this.atm.etat
    ecrireEtats(etats)
    this.pret = true
    this.#son(120, 0.5, 0.2, "sine", 60)
    for (let i = 0; i < 10; i++) setTimeout(() => this.#son(1400 + Math.random() * 1600, 0.06, 0.03, "triangle"), 120 + i * 70)
    this.ctx.ui.toast(this.trading.aKrache ? "Krach ! Position liquidée : tout est perdu" : montant === 0 ? "Gain trop faible : rien à retirer" : `Retrait de ${montant} jetons : ramasse-les !`, 3000)
  }

  #ramasser(jeton) {
    const hab = this.atm.habillage
    if (!hab.prendreJeton(jeton, this.ctx.camera.position)) return
    crediterJetons(jeton.valeur)
    this.recolte += jeton.valeur
    hab.ui.restants = hab.jetonsRestants().length
    this.#son(1500 + Math.random() * 600, 0.1, 0.07, "triangle")
    this.ctx.ui.toast(`+${jeton.valeur} jetons`, 1100)
    this.#synchroniser()
  }

  /** Ramasse tous les jetons encore en l'air (bouton « Tout prendre », ou en quittant le distributeur). */
  #ramasserTout(silencieux) {
    if (!this.atm) return
    const hab = this.atm.habillage
    const restants = hab.jetonsRestants()
    if (!restants.length) return
    let total = 0
    for (const j of restants) {
      hab.prendreJeton(j, this.ctx.camera.position)
      total += j.valeur
    }
    crediterJetons(total)
    this.recolte += total
    hab.ui.restants = 0
    this.#son(1100, 0.25, 0.08, "triangle")
    if (silencieux) this.ctx.ui.toast(`Les ${total} jetons restants sont ramassés : +${total}`, 2400)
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

  // ---------- État affiché ----------

  /** Recopie l'état du jeu dans ce que dessine l'habillage. */
  #synchroniser() {
    const g = this.trading
    const ui = this.atm.habillage.ui
    ui.phase = g.etat === "termine" ? (this.pret ? "retrait" : "trade") : g.etat
    ui.k = g.k
    ui.capital = g.capital
    ui.t = g.t
    ui.m = g.prix
    ui.duree = g.duree || 20
    ui.barriere = g.barriere || 0.3
    ui.tendance = g.tendance
    ui.cloture = g.cloture
    ui.valeur = g.etat === "trade" ? g.valeur : g.valeurPrise
    ui.valeurPrise = g.valeurPrise
    ui.krach = g.aKrache
    ui.peutRemiser = g.peutRemiser
    ui.gain = g.gain
    ui.points = this.points
  }

  // ---------- Boucle ----------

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
    } else if (this.phase === "jeu") {
      this.#poserCamera(this.cadrage.position, this.cadrage.centre, this.cadrage.haut)
      this.#jouer(dt)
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

  /** Le dessin tourne aussi hors session : la salle appelle `animer` (voir Casino.js). */
  actifSur(atm) {
    return this.actif && this.atm === atm
  }

  #jouer(dt) {
    const g = this.trading
    const hab = this.atm.habillage
    if (g.etat === "trade") {
      const avant = g.etat
      g.mettreAJour(dt)
      // La courbe suit le marché jusqu'au dernier instant du trade (liquidation ou clôture comprises)
      this.points.push({ t: g.t, p: prixA(g.marche, g.t) })
      // Tic régulier, de plus en plus aigu quand le prix monte
      this.accTick += dt
      if (this.accTick >= 0.35 && g.etat === "trade") {
        this.accTick = 0
        this.#son(300 + 520 * g.prix, 0.05, 0.035, "square")
      }
      if (avant === "trade" && g.etat === "termine") {
        // Liquidation : la courbe passe sous le seuil, tout se fige un instant
        this.apresKrach = 0
        this.#son(110, 0.9, 0.25, "sawtooth", 28)
        this.#son(60, 1.2, 0.3, "sine", 25)
      } else if (avant === "trade" && g.etat === "choix" && g.cloture) {
        this.#son(660, 0.2, 0.1, "triangle")
        this.ctx.ui.toast(`Clôture automatique : ${g.valeurPrise} jetons`, 2000)
      }
    } else if (this.apresKrach >= 0) {
      // Pause sur la liquidation : la position est perdue, rien ne sort
      this.apresKrach += dt
      if (this.apresKrach >= 1.1) {
        this.apresKrach = -1
        this.#sortirJetons(g.gain)
      }
    }
    // Fin de la récolte : tous les jetons sont pris
    if (this.pret && hab.jetonsRestants().length === 0 && this.trading.etat === "termine") hab.ui.phase = "termine"
    this.#synchroniser()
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

  #creerAide() {
    const aide = document.createElement("button")
    aide.id = "aide-atm"
    aide.type = "button"
    aide.hidden = true
    aide.innerHTML = "<span>Clique les boutons · Entrée : action principale · R : remiser · Ramasse les jetons en cliquant dessus</span><kbd data-pc>Échap</kbd><span>Quitter</span>"
    aide.addEventListener("click", () => this.fermer())
    document.body.appendChild(aide)
    this.aide = aide
  }
}
