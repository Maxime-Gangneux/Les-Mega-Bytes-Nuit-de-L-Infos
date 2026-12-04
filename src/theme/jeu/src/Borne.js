import * as THREE from "three"
import { CSS3DObject, CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js"

import { defi1Actif, ECRAN } from "./rooms/casino/bornes.js"
import { REPLIQUES_BORNES } from "./robot/Repliques.js"

/**
 * Bornes de jeu du casino : le jeu s'affiche SUR l'écran de la machine, dans la scène 3D.
 *
 * Technique : la page du jeu (Next.js, /casino/borne/<id>) est une iframe placée en 3D par
 * CSS3DRenderer exactement sur la dalle de la machine, dans une couche située SOUS le canvas WebGL.
 * L'écran de la machine est dessiné comme un « trou » transparent dans le rendu WebGL : on voit le
 * jeu à travers, avec la bonne perspective, et tout objet qui passe devant le cache.
 *
 * Une fois installé, la caméra est exactement face à l'écran : sa projection est un simple rectangle.
 * La page passe alors en placement 2D équivalent (identique au pixel près), car les navigateurs ne
 * transmettent pas les clics de façon fiable à une iframe transformée en 3D.
 *
 * Interaction : le visiteur s'installe, la caméra glisse naturellement jusqu'à ce que l'écran occupe
 * 80 % de l'affichage (le casino reste visible autour), on joue directement sur la borne, puis la
 * caméra revient progressivement à sa position de départ.
 */

const PART_ECRAN = 0.8
/**
 * Champ de vision une fois installé : un zoom « optique ». La caméra reste assez loin de l'écran pour que
 * les rebords de la machine ne masquent pas le jeu, et la perspective s'aplatit en douceur.
 */
const FOV_ZOOM = 30
const DUREES = { approche: 2.1, retour: 1.7 }
const HAUTEUR_ASSIS = 1.45
/** Taille minimale de la page du jeu (pixels CSS), pour que son interface tienne et reste lisible. */
const LARGEUR_MIN_PX = 960
const HAUTEUR_MIN_PX = 600
/** La page du jeu se charge quand on approche de la borne, et se libère quand on s'éloigne. */
const DISTANCE_CHARGEMENT = 5.5
const DISTANCE_LIBERATION = 9

/** En dev, la scène tourne sur Vite et les bornes sur Next.js (port 3000). En prod, tout est servi par Next.js. */
const ORIGINE_SITE = import.meta.env.DEV ? `${location.protocol}//${location.hostname}:3000` : location.origin

/**
 * En plein écran, un appui court sur Échap doit quitter la borne, pas le plein écran (Chrome et Edge ;
 * un appui long reste réservé au navigateur). Le verrou ne marche que depuis la fenêtre principale :
 * quand la scène est dans l'iframe de l'accueil (même origine), on passe par `window.top`.
 */
function retenirEchap(actif) {
  try {
    const clavier = window.top.navigator.keyboard
    if (actif) clavier?.lock?.(["Escape"])?.catch(() => {})
    else clavier?.unlock?.()
  } catch {
    // Fenêtre principale d'une autre origine : comportement normal du navigateur.
  }
}

const lisse = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
const doux = (k) => k * k * (3 - 2 * k)

export class SessionBorne {
  constructor(ctx) {
    this.ctx = ctx
    /** libre | approche | jeu | retour */
    this.phase = "libre"
    /** Borne en cours d'utilisation. */
    this.borne = null
    /** Bornes de la salle : { habillage, debout, lacet, iframe?, objet?, pret? } */
    this.bornes = []
    this.t = 0
    this.demandeFermeture = false
    this.bilan = { parties: 0, variation: 0 }
    this.minuteurProximite = 0
    /** Placement 2D de la page active (pendant le jeu). */
    this.plat = false
    /** La page de la borne active occupe tout l'affichage (bornes « plein écran »). */
    this.plein = false
    /** Vrai quand la page couvre tout l'écran : inutile de dessiner la scène. */
    this.sceneMasquee = false

    // Trajectoire de la caméra
    this.chemin = null
    this.depart = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), regard: new THREE.Vector3(), joueur: new THREE.Vector3(), lacet: 0, tangage: 0, fov: 70 }
    this.cadrage = { position: new THREE.Vector3(), centre: new THREE.Vector3(), haut: new THREE.Vector3() }
    this.vecteurs = { regard: new THREE.Vector3(), haut: new THREE.Vector3() }

    // Couche des pages projetées, placée sous le canvas WebGL
    this.css = new CSS3DRenderer()
    this.css.domElement.id = "couche-bornes"
    ctx.renderer.domElement.before(this.css.domElement)
    /** Élément « caméra » du CSS3DRenderer : parent direct des pages. */
    this.elementCamera = this.css.domElement.firstElementChild.firstElementChild
    this.cssScene = new THREE.Scene()

    this.#creerAide()
    window.addEventListener("message", (e) => this.#message(e))
    window.addEventListener("resize", () => this.#redimensionner())
    this.#redimensionner()
  }

  get actif() {
    return this.phase !== "libre"
  }

  // ---------- Bornes de la salle ----------

  /** @param {{ habillage: ReturnType<import("./rooms/casino/bornes.js").creerHabillageBorne>, debout: THREE.Vector3, lacet: number }} borne */
  enregistrer(borne) {
    borne.iframe = null
    borne.objet = null
    /** Page chargée (jeu pas encore lancé). */
    borne.chargee = false
    /** Jeu lancé et affiché. */
    borne.pret = false
    this.bornes.push(borne)
  }

  /** La salle est déchargée : on libère toutes les pages. */
  oublierTout() {
    if (this.actif) this.#terminer(true)
    for (const b of this.bornes) this.#liberer(b)
    this.bornes = []
  }

  #charger(b) {
    if (b.iframe) return
    const iframe = document.createElement("iframe")
    iframe.className = "borne-page"
    iframe.title = `Borne : ${b.habillage.borne.titre}`
    iframe.allow = "autoplay; fullscreen; gamepad"
    iframe.tabIndex = -1
    // Préchargée mais invisible tant qu'on ne s'installe pas : le navigateur ne la dessine pas
    iframe.style.visibility = "hidden"
    iframe.src = `${ORIGINE_SITE}/casino/borne/${b.habillage.id}`
    const objet = new CSS3DObject(iframe)
    this.cssScene.add(objet)
    // Dans le document tout de suite, pour que la page se précharge (la couche n'est dessinée qu'en jeu)
    this.elementCamera.appendChild(iframe)
    b.iframe = iframe
    b.objet = objet
    b.chargee = false
    b.pret = false
    this.#placer(b)
  }

  #liberer(b) {
    if (!b.iframe) return
    b.iframe.src = "about:blank"
    this.cssScene.remove(b.objet)
    b.iframe.remove()
    b.iframe = null
    b.objet = null
    b.chargee = false
    b.pret = false
    b.habillage.afficherJeu(false)
  }

  /** Dimensions de la dalle : propres à l'écran (télé) ou celles des machines du casino. */
  #dalle(b) {
    return b?.habillage.dimensions ?? ECRAN
  }

  /** Taille de la page et placement exact sur la dalle de la machine. */
  #placer(b) {
    const { l, h } = this.#taillePage(b)
    b.iframe.style.width = `${l}px`
    b.iframe.style.height = `${h}px`
    const ecran = b.habillage.ecran
    ecran.updateWorldMatrix(true, false)
    ecran.matrixWorld.decompose(b.objet.position, b.objet.quaternion, new THREE.Vector3())
    b.objet.scale.setScalar(this.#dalle(b).largeur / l)
  }

  /**
   * Taille de la page (pixels CSS) = sa taille affichée une fois la caméra installée (80 % de l'écran),
   * pour qu'elle soit nette. Une largeur minimale garde l'interface du jeu lisible sur petit écran.
   */
  #taillePage(b) {
    const dalle = this.#dalle(b)
    const ratioEcran = dalle.largeur / dalle.hauteur
    let l = window.innerWidth / window.innerHeight > ratioEcran ? PART_ECRAN * window.innerHeight * ratioEcran : PART_ECRAN * window.innerWidth
    l = Math.max(LARGEUR_MIN_PX, HAUTEUR_MIN_PX * ratioEcran, l)
    return { l: Math.round(l), h: Math.round(l / ratioEcran) }
  }

  #redimensionner() {
    this.css.setSize(window.innerWidth, window.innerHeight)
    for (const b of this.bornes) if (b.iframe) this.#placer(b)
    if (this.phase === "jeu") {
      this.#fov(FOV_ZOOM)
      this.#calculerCadrage()
      this.#poserCamera(this.cadrage.position, this.cadrage.centre, this.cadrage.haut)
      this.#modePlat(true)
      if (this.plein) this.#placerPleinEcran()
    }
  }

  /** Appelée à chaque image : charge la page d'une borne quand on s'en approche. */
  majProximite(dt) {
    this.minuteurProximite -= dt
    if (this.minuteurProximite > 0) return
    this.minuteurProximite = 0.4
    // Sécurité : hors session, le clavier reste à la scène (une page ne doit pas le garder)
    if (!this.actif && document.activeElement?.classList.contains("borne-page")) {
      document.activeElement.blur()
      window.focus()
    }
    const p = this.ctx.player.position
    const permise = (b) => (b.habillage.actif ?? defi1Actif)()
    const distance = (b) => Math.hypot(p.x - b.debout.x, p.z - b.debout.z)
    // Une seule page de jeu à la fois : celle de la borne où l'on est installé, sinon la plus proche.
    // (Les quatre machines sont voisines : charger toutes les pages ferait apparaître les jeux en double
    // sur les mauvais écrans et alourdirait la scène.)
    let chargee = null
    if (this.borne) {
      chargee = this.borne
    } else {
      let dmin = DISTANCE_CHARGEMENT
      for (const b of this.bornes.filter(permise)) {
        const d = distance(b)
        if (d < dmin) {
          dmin = d
          chargee = b
        }
      }
      // Pas de va-et-vient entre deux bornes : on garde la page déjà chargée tant qu'elle reste à peu près aussi proche
      const garde = this.bornes.find((b) => b.iframe)
      if (garde && permise(garde) && garde !== chargee && distance(garde) < Math.min(DISTANCE_LIBERATION, dmin + 1)) chargee = garde
    }
    for (const b of this.bornes) {
      const actif = permise(b)
      if (actif && b === chargee) this.#charger(b)
      else if (b !== this.borne) this.#liberer(b)
      if (b.habillage.etat !== "installation") b.habillage.changerEtat(actif ? (b.iframe && !b.pret ? "chargement" : "veille") : "hors")
    }
  }

  /** Dessine la couche des pages, après le rendu WebGL. */
  rendre() {
    // Seule la page de la borne utilisée est visible : rien à projeter sinon
    if (this.plat || !this.borne?.iframe) return
    this.css.render(this.cssScene, this.ctx.camera)
  }

  /**
   * true : la page de la borne active est placée en 2D sur le rectangle exact de l'écran (clics fiables).
   * false : retour à la projection 3D.
   */
  #modePlat(actif) {
    const cam = this.elementCamera
    if (!actif) {
      this.plat = false
      cam.style.transformStyle = "preserve-3d"
      this.#restaurerProjection3D()
      return
    }
    const r = this.#rectEcran()
    this.plat = true
    cam.style.transform = "none"
    cam.style.transformStyle = "flat"
    this.borne.iframe.style.transform = `translate(-50%, -50%) translate(${r.x}px, ${r.y}px) scale(${r.l / this.#taillePage(this.borne).l})`
  }

  /**
   * Retour à la projection 3D : en mode 2D, on a écrit nous-mêmes le `transform` de l'iframe. Le CSS3DRenderer
   * ne le réécrit que si la matrice de l'objet change (il garde la dernière en cache) : sans cela, la page
   * resterait avec son placement 2D, hors de l'écran de la machine, et l'écran apparaîtrait noir. Un écart
   * imperceptible d'échelle (un millionième, alterné à chaque sortie) force la réécriture à la prochaine image.
   */
  #restaurerProjection3D() {
    const b = this.borne
    if (!b?.objet || !b.iframe) return
    this.#placer(b)
    this.projectionAlternee = !this.projectionAlternee
    if (this.projectionAlternee) b.objet.scale.multiplyScalar(1.000001)
  }

  /** Rectangle de l'écran de la borne vu par la caméra (centre et taille, en pixels). */
  #rectEcran() {
    const { camera } = this.ctx
    const ecran = this.borne.habillage.ecran
    camera.updateMatrixWorld()
    ecran.updateWorldMatrix(true, false)
    const coin = (x, y) => {
      const p = ecran.localToWorld(new THREE.Vector3((x * this.#dalle(this.borne).largeur) / 2, (y * this.#dalle(this.borne).hauteur) / 2, 0)).project(camera)
      return { x: (p.x * 0.5 + 0.5) * window.innerWidth, y: (-p.y * 0.5 + 0.5) * window.innerHeight }
    }
    const a = coin(-1, 1)
    const b = coin(1, -1)
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, l: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
  }

  // ---------- Plein écran (bornes « pleinEcran ») ----------

  #transformPlein() {
    return `translate(-50%, -50%) translate(${window.innerWidth / 2}px, ${window.innerHeight / 2}px) scale(1, 1)`
  }

  /** Transformation qui ramène la page plein écran sur le rectangle de l'écran de la machine. */
  #transformVersEcran() {
    const r = this.#rectEcran()
    return `translate(-50%, -50%) translate(${r.x}px, ${r.y}px) scale(${r.l / window.innerWidth}, ${r.h / window.innerHeight})`
  }

  #placerPleinEcran() {
    const iframe = this.borne.iframe
    iframe.style.width = `${window.innerWidth}px`
    iframe.style.height = `${window.innerHeight}px`
    iframe.style.transform = this.#transformPlein()
  }

  /** L'écran de la machine s'agrandit jusqu'à occuper tout l'affichage. */
  async #agrandir() {
    const iframe = this.borne.iframe
    const depart = this.#transformVersEcran()
    this.#placerPleinEcran()
    document.body.classList.add("borne-plein")
    this.plein = true
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    await iframe
      .animate([{ transform: depart, filter: "brightness(1.35)" }, { transform: this.#transformPlein(), filter: "brightness(1)" }], {
        duration: reduit ? 1 : 700,
        easing: "cubic-bezier(.22,.9,.24,1)",
      })
      .finished.catch(() => {})
    // La scène est entièrement couverte : on arrête de la dessiner, et l'ambiance se tait
    this.sceneMasquee = true
    this.ctx.audio.majVolume(this.ctx.sauvegarde.reglage("volume"), true)
  }

  /** La page se replie dans l'écran de la machine, puis reprend sa taille d'écran. */
  async #retrecir() {
    const b = this.borne
    this.sceneMasquee = false
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    await b.iframe
      .animate([{ transform: this.#transformPlein() }, { transform: this.#transformVersEcran() }], {
        duration: reduit ? 1 : 520,
        easing: "cubic-bezier(.55,0,.75,.35)",
        fill: "forwards",
      })
      .finished.catch(() => {})
    document.body.classList.remove("borne-plein")
    this.plein = false
    this.#placer(b)
    this.#modePlat(true)
    b.iframe.getAnimations().forEach((a) => a.cancel())
  }

  // ---------- Messages des pages de jeu ----------

  #message(e) {
    const d = e.data
    if (!d || d.source !== "ndi-borne" || e.origin !== ORIGINE_SITE) return
    const b = this.bornes.find((x) => x.iframe && x.iframe.contentWindow === e.source)
    if (!b || d.jeu !== b.habillage.id) return
    if (d.type === "chargee") {
      b.chargee = true
      if (b === this.borne) this.#activer(b)
    } else if (d.type === "prete") {
      if (b !== this.borne) return
      b.pret = true
      b.habillage.afficherJeu(true)
      if (this.phase === "jeu") {
        // Page prête après l'arrivée : la borne plein écran s'agrandit maintenant
        if (b.habillage.borne.pleinEcran && !this.plein) {
          this.aide.hidden = true
          this.#agrandir()
        }
        this.#donnerClavier(b)
      }
    } else if (d.type === "quitter" && b === this.borne) {
      this.fermer()
    } else if (d.type === "partie" && b === this.borne) {
      this.bilan.parties += 1
      this.bilan.variation += Number(d.variationJetons) || 0
      b.habillage.flash(Boolean(d.gagne))
      this.ctx.reagir?.(d.gagne ? "content" : "surpris", 2200)
    }
  }

  /** Lance le jeu de la borne (il ne tournait pas tant qu'on ne s'installait pas). */
  #activer(b) {
    b.iframe.style.visibility = "visible"
    b.iframe.contentWindow?.postMessage({ source: "ndi-scene", type: "activer" }, ORIGINE_SITE)
  }

  /** Met le jeu en veille : la page reste chargée, le jeu s'arrête et l'affiche reprend sa place. */
  #veille(b) {
    if (!b.iframe) return
    b.pret = false
    b.habillage.afficherJeu(false)
    b.iframe.style.visibility = "hidden"
    b.iframe.contentWindow?.postMessage({ source: "ndi-scene", type: "veille" }, ORIGINE_SITE)
  }

  /** Le clavier va au jeu de la borne (et directement à sa zone de jeu). */
  #donnerClavier(b) {
    b.iframe.focus()
    b.iframe.contentWindow?.postMessage({ source: "ndi-scene", type: "focus" }, ORIGINE_SITE)
  }

  // ---------- Aide « Quitter » affichée sous l'écran ----------

  #creerAide() {
    const aide = document.createElement("button")
    aide.id = "aide-borne"
    aide.type = "button"
    aide.hidden = true
    aide.innerHTML = '<kbd data-pc>Échap</kbd><span>Quitter la borne</span>'
    aide.addEventListener("click", () => this.fermer())
    document.body.appendChild(aide)
    this.aide = aide
  }

  // ---------- Caméra ----------

  #calculerCadrage() {
    const { camera } = this.ctx
    const ecran = this.borne.habillage.ecran
    ecran.updateWorldMatrix(true, false)
    ecran.getWorldPosition(this.cadrage.centre)
    const normale = new THREE.Vector3(0, 0, 1).transformDirection(ecran.matrixWorld)
    this.cadrage.haut.set(0, 1, 0).transformDirection(ecran.matrixWorld)
    // Distance pour que l'écran remplisse 80 % de l'affichage (hauteur ou largeur, la plus contraignante)
    const tanV = Math.tan(THREE.MathUtils.degToRad(FOV_ZOOM) / 2)
    const dH = this.#dalle(this.borne).hauteur / (2 * tanV * PART_ECRAN)
    const dL = this.#dalle(this.borne).largeur / (2 * tanV * camera.aspect * PART_ECRAN)
    this.cadrage.position.copy(this.cadrage.centre).addScaledVector(normale, Math.max(dH, dL))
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

  // ---------- Entrée / sortie ----------

  /** @param {{ habillage: object, debout: THREE.Vector3, lacet: number }} borne */
  ouvrir(borne) {
    if (this.actif) return
    const { ctx } = this
    const { camera, controls, ui, player, guide, audio, cameraRig } = ctx
    this.borne = borne
    this.dernierId = borne.id
    this.phase = "approche"
    retenirEchap(true)
    this.t = 0
    this.demandeFermeture = false
    this.bilan = { parties: 0, variation: 0 }
    this.#charger(borne)
    if (borne.chargee) this.#activer(borne)

    controls.actif = false
    controls.reinitialiser()
    controls.libererSouris()
    ui.bulle(null)
    ui.fermerDialogue(false)
    ui.el.hud.hidden = true
    if (ctx.mobile) ui.el.tactile.hidden = true

    // Pose de départ : on y reviendra en quittant la borne
    const d = this.depart
    d.position.copy(camera.position)
    d.quaternion.copy(camera.quaternion)
    d.regard.set(0, 0, -1.5).applyQuaternion(camera.quaternion).add(camera.position)
    d.joueur.copy(player.position)
    d.lacet = cameraRig.lacet
    d.tangage = cameraRig.tangage
    d.fov = camera.fov

    // Trajectoire : on s'assoit face à la machine, puis on glisse vers l'écran
    this.#calculerCadrage()
    const avant = new THREE.Vector3(Math.sin(borne.lacet), 0, Math.cos(borne.lacet))
    const assis = borne.debout.clone().addScaledVector(avant, -0.55).setY(HAUTEUR_ASSIS)
    this.chemin = new THREE.CatmullRomCurve3([d.position.clone(), assis, this.cadrage.position.clone()], false, "centripetal")

    player.placer(borne.debout, borne.lacet + Math.PI) // Bip reste à côté
    if (!borne.pret) borne.habillage.changerEtat("installation")
    audio.ui("ouvrir")
    guide.reagir("content", 2500) // Bip sourit, sans bulle : rien ne doit recouvrir l'écran
  }

  /** Quitte la borne (bouton, Échap, bouton « Quitter » du jeu). Pendant l'approche, la sortie suit l'arrivée. */
  fermer() {
    if (this.phase === "jeu") this.#retour()
    else if (this.phase === "approche" || this.phase === "installe") this.demandeFermeture = true
  }

  async #arrivee() {
    const { ctx, borne } = this
    this.phase = "installe"
    // Pose exacte (fin de trajectoire), puis placement 2D équivalent de la page
    this.#poserCamera(this.cadrage.position, this.cadrage.centre, this.cadrage.haut)
    this.#modePlat(true)
    document.body.classList.add("borne-active")
    ctx.ui.cacherBulleBip()
    // L'ambiance du casino baisse : on entend surtout le jeu
    ctx.audio.majVolume(ctx.sauvegarde.reglage("volume") * 0.35, ctx.sauvegarde.reglage("muet"))
    borne.habillage.changerEtat("veille")
    if (borne.habillage.borne.pleinEcran && borne.pret) await this.#agrandir()
    else this.aide.hidden = false
    if (this.phase !== "installe") return
    this.phase = "jeu"
    if (borne.pret) this.#donnerClavier(borne)
    if (this.demandeFermeture) this.#retour()
  }

  async #retour() {
    const { ctx, borne } = this
    this.phase = "sortie"
    this.aide.hidden = true
    borne.iframe?.blur()
    window.focus()
    if (this.plein) await this.#retrecir()
    this.phase = "retour"
    this.t = 0
    this.#modePlat(false)
    document.body.classList.remove("borne-active")
    this.aide.hidden = true
    borne.iframe?.blur()
    window.focus()
    ctx.audio.majVolume(ctx.sauvegarde.reglage("volume"), ctx.sauvegarde.reglage("muet"))
    ctx.audio.ui("fermer")
    // Même chemin, à l'envers, depuis la position actuelle (l'écran a pu changer de taille)
    const points = this.chemin.points.slice().reverse()
    points[0] = ctx.camera.position.clone()
    this.chemin = new THREE.CatmullRomCurve3(points, false, "centripetal")
  }

  /** @param {boolean} [force] fin immédiate (salle déchargée) */
  #terminer(force = false) {
    const { ctx } = this
    if (this.borne) this.#veille(this.borne)
    retenirEchap(false)
    const { controls, ui, player, cameraRig, guide, camera } = ctx
    const d = this.depart
    camera.up.set(0, 1, 0)
    this.#fov(d.fov)
    player.placer(d.joueur, d.lacet + Math.PI)
    cameraRig.lacet = d.lacet
    cameraRig.tangage = d.tangage
    cameraRig.balancement = 0
    document.body.classList.remove("borne-active", "borne-plein")
    this.plein = false
    this.sceneMasquee = false
    this.aide.hidden = true
    ui.el.hud.hidden = false
    if (ctx.mobile) ui.el.tactile.hidden = false
    this.phase = "libre"
    this.borne = null
    this.#modePlat(false)
    if (force) return
    controls.reinitialiser()
    controls.actif = true
    controls.verrouillerSouris()

    const { parties, variation } = this.bilan
    if (parties > 0) {
      const pluriel = parties > 1 ? "s" : ""
      const repliques = REPLIQUES_BORNES[this.dernierId]
      if (variation > 0) guide.feliciter(`${parties} partie${pluriel}, +${variation} jetons. ${repliques?.gagne ?? "Le temps lui-même est jaloux."}`)
      else if (guide.regles.parle) {
        guide.reagir("surpris", 2400)
        guide.remarque(`${parties} partie${pluriel}, ${variation} jetons. ${repliques?.perdu ?? "Le hasard ne se rattrape pas."}`, 4800)
      }
    }
  }

  // ---------- Boucle ----------

  /** Appelée à chaque image pendant la session : anime la caméra. */
  update(dt) {
    if (!this.actif) return
    this.t += dt
    const { regard, haut } = this.vecteurs
    const vertical = new THREE.Vector3(0, 1, 0)
    if (this.phase === "approche") {
      const k = Math.min(1, this.t / DUREES.approche)
      // Le regard se pose sur l'écran un peu avant que la caméra n'arrive
      const r = doux(Math.min(1, k * 1.5))
      regard.lerpVectors(this.depart.regard, this.cadrage.centre, r)
      haut.lerpVectors(vertical, this.cadrage.haut, lisse(k)).normalize()
      this.#poserCamera(this.chemin.getPointAt(lisse(k)), regard, haut)
      this.#fov(THREE.MathUtils.lerp(this.depart.fov, FOV_ZOOM, lisse(k)))
      if (k >= 1) this.#arrivee()
    } else if (this.phase === "retour") {
      const k = Math.min(1, this.t / DUREES.retour)
      const r = doux(Math.max(0, (k - 0.25) / 0.75))
      regard.lerpVectors(this.cadrage.centre, this.depart.regard, r)
      haut.lerpVectors(this.cadrage.haut, vertical, lisse(k)).normalize()
      this.#poserCamera(this.chemin.getPointAt(lisse(k)), regard, haut)
      this.#fov(THREE.MathUtils.lerp(FOV_ZOOM, this.depart.fov, lisse(k)))
      if (k >= 1) {
        this.ctx.camera.quaternion.copy(this.depart.quaternion)
        this.#terminer()
      }
    }
  }
}
