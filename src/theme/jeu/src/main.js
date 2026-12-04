import * as THREE from "three"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { OutputPass } from "three/addons/postprocessing/OutputPass.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"

import { AssetLoader } from "./AssetLoader.js"
import { Audio } from "./Audio.js"
import { SessionBorne } from "./Borne.js"
import { SessionCoffre } from "./Coffre.js"
import { CameraRig } from "./CameraRig.js"
import { Controls } from "./Controls.js"
import { Guide } from "./Guide.js"
import { Menu } from "./Menu.js"
import { Player } from "./Player.js"
import { detecterQualite, estMobile, NIVEAUX } from "./Quality.js"
import { CHEMIN_ROBOT, GlbRobot } from "./robot/GlbRobot.js"
import { sauvegarde } from "./Save.js"
import { SceneManager } from "./SceneManager.js"
import { UI } from "./UI.js"

const mobile = estMobile()
const ui = new UI({ mobile })
ui.progression(0.05, "Démarrage du moteur 3D")

// ---------- Qualité ----------
const idQualiteSauvee = () => {
  const id = sauvegarde.reglage("qualite")
  return NIVEAUX[id] ? id : detecterQualite()
}
let idQualite = idQualiteSauvee()

// ---------- Rendu ----------
const canvas = document.getElementById("jeu")
// alpha : l'écran des bornes du casino est un « trou » dans le rendu, à travers lequel on voit le jeu (Borne.js)
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !NIVEAUX[idQualite].bloom, powerPreference: "high-performance" })
renderer.setClearColor(0x000000, 1)
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.95
renderer.shadowMap.type = THREE.PCFSoftShadowMap

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(sauvegarde.reglage("champVision"), window.innerWidth / window.innerHeight, 0.05, 700)

// Reflets doux sur les matériaux brillants (environnement généré, sans fichier)
const pmrem = new THREE.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.35
pmrem.dispose()

let composer = null
function preparerRendu() {
  const q = NIVEAUX[idQualite]
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.pixelRatioMax))
  renderer.shadowMap.enabled = q.ombres
  if (q.bloom && !composer) {
    const cible = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 })
    composer = new EffectComposer(renderer, cible)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.35, 0.4, 1.6))
    composer.addPass(new OutputPass())
  }
  composer?.setPixelRatio(renderer.getPixelRatio())
  composer?.setSize(window.innerWidth, window.innerHeight)
}
preparerRendu()

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
  composer?.setSize(window.innerWidth, window.innerHeight)
})

// ---------- Jeu ----------
const loader = new AssetLoader()
const controls = new Controls(canvas, { mobile })
controls.sensibilite = sauvegarde.reglage("sensibilite")
controls.inverserY = sauvegarde.reglage("inverserY")
const player = new Player()
scene.add(player.objet)
const cameraRig = new CameraRig(camera)
const audio = new Audio()
audio.majVolume(sauvegarde.reglage("volume"), sauvegarde.reglage("muet"))
cameraRig.surPas = () => audio.pas()

const ctx = {
  scene,
  camera,
  renderer,
  qualite: NIVEAUX[idQualite],
  loader,
  ui,
  controls,
  player,
  cameraRig,
  sauvegarde,
  mobile,
  audio,
  guide: null,
  /** Petite réaction du visage de Bip (utilisée par les salles). */
  reagir(expression, duree) {
    ctx.guide.reagir(expression, duree)
  },
}
const guide = new Guide(ctx)
ctx.guide = guide
scene.add(guide.objet)

const scenes = new SceneManager(ctx)
ctx.scenes = scenes
// Bornes du casino : on s'y installe pour jouer aux jeux du défi 1
const borne = new SessionBorne(ctx)
ctx.borne = borne
// Le coffre du casino : on le crochète en tournant un cadran-horloge (Coffre.js)
const coffre = new SessionCoffre(ctx)
ctx.coffre = coffre
ctx.allerA = (id, arrivee) => scenes.allerA(id, arrivee)
let rechargementQualite = false
ctx.surNouvelleSalle = (salle, point) => {
  guide.placerPres(point.position, point.orientation)
  audio.ambiance(scenes.idSalle)
  if (etat === "jeu" && !rechargementQualite) guide.accueillir(salle)
}
// Accès de débogage en développement uniquement (console : __jeu)
if (import.meta.env.DEV) window.__jeu = ctx

ui.majHud({ jetons: sauvegarde.jetons, score: 0 })
sauvegarde.surChangement((data) => ui.majHud({ jetons: data.jetons }))
ui.afficherFps(sauvegarde.reglage("afficherFps"))

// ---------- Menu pause et réglages ----------
const menu = new Menu({
  sauvegarde,
  appliquer: appliquerReglage,
  surOuverture: () => {
    controls.actif = false
    controls.reinitialiser()
    controls.libererSouris()
    ui.bulle(null)
    audio.ui("ouvrir")
  },
  surFermeture: () => {
    if (etat !== "jeu") return
    audio.demarrer()
    audio.ui("fermer")
    controls.actif = true
    controls.verrouillerSouris()
  },
})

function appliquerReglage(nom, valeur) {
  switch (nom) {
    case "sensibilite":
      controls.sensibilite = valeur
      break
    case "inverserY":
      controls.inverserY = valeur
      break
    case "champVision":
      camera.fov = valeur
      camera.updateProjectionMatrix()
      break
    case "afficherFps":
      ui.afficherFps(valeur)
      break
    case "qualite":
      changerQualite()
      break
    case "volume":
    case "muet":
      audio.majVolume(sauvegarde.reglage("volume"), sauvegarde.reglage("muet"))
      audio.ui("clic")
      break
    // guideBavard : lu par Bip en direct
  }
}

/** Change la qualité sans recharger la page : la salle est reconstruite à la même place. */
async function changerQualite() {
  const nouvelle = idQualiteSauvee()
  if (nouvelle === idQualite) return
  idQualite = nouvelle
  ctx.qualite = NIVEAUX[idQualite]
  preparerRendu()
  if (!scenes.salle) return
  const position = player.position.clone()
  const lacet = cameraRig.lacet
  const tangage = cameraRig.tangage
  rechargementQualite = true
  try {
    await scenes.charger(scenes.idSalle)
  } finally {
    rechargementQualite = false
  }
  player.placer(position, lacet + Math.PI)
  cameraRig.recaler(position, lacet + Math.PI)
  cameraRig.tangage = tangage
  guide.placerPres(position, lacet + Math.PI)
}

// ---------- Interactions ----------
let interactifProche = null
let interactifPrecedent = null
const projection = new THREE.Vector3()
const regard = new THREE.Vector3()

// Les fiches (ui.ouvrirInfo) sont racontées par Bip, à côté de l'objet
ui.presentateur = (fiche) => guide.presenter(fiche, interactifProche?.position ?? player.position)

controls.on("interagir", () => {
  if (menu.ouvert) return
  if (ui.dialogueOuvert) return ui.avancerDialogue()
  if (interactifProche) {
    audio.ui("clic")
    return interactifProche.action()
  }
  guide.bavarder()
})
controls.on("echap", () => {
  if (etat !== "jeu") return
  if (coffre.actif) return coffre.fermer()
  if (borne.actif) return borne.fermer()
  if (ui.dialogueOuvert && !menu.ouvert) return ui.fermerDialogue()
  menu.basculer()
})
controls.on("verrouPerdu", () => {
  if (etat === "jeu" && !menu.ouvert && !borne.actif && !coffre.actif) menu.ouvrir()
})

function majInteractions() {
  const salle = scenes.salle
  const p = player.position
  regard.set(-Math.sin(cameraRig.lacet), 0, -Math.cos(cameraRig.lacet))
  interactifProche = null
  let meilleur = Infinity
  for (const it of salle.interactifs) {
    const dx = it.position.x - p.x
    const dz = it.position.z - p.z
    const d = Math.hypot(dx, dz)
    if (d > it.rayon) continue
    // En première personne, il faut regarder à peu près vers l'objet
    const face = d < 0.9 ? 1 : (dx * regard.x + dz * regard.z) / d
    if (face < 0.45) continue
    const score = d - face
    if (score < meilleur) {
      meilleur = score
      interactifProche = it
    }
  }

  if (interactifProche && interactifProche !== interactifPrecedent) audio.ui("interaction")
  interactifPrecedent = interactifProche

  if (interactifProche && !ui.dialogueOuvert) {
    projection.copy(interactifProche.position)
    projection.y = interactifProche.hauteur ?? 2
    projection.project(camera)
    const visible = projection.z < 1
    ui.bulle(
      visible ? { x: (projection.x * 0.5 + 0.5) * window.innerWidth, y: (-projection.y * 0.5 + 0.5) * window.innerHeight } : null,
      interactifProche.texte,
    )
  } else {
    ui.bulle(null)
  }

  for (const portail of salle.portails) {
    if (Math.hypot(portail.position.x - p.x, portail.position.z - p.z) < portail.rayon) {
      ui.bulle(null)
      ui.fermerDialogue()
      if (!scenes.enTransition) audio.ui("portail")
      scenes.allerA(portail.vers, portail.arrivee)
      break
    }
  }
}

// ---------- Boucle ----------
let etat = "chargement" // chargement | titre | jeu
const horloge = new THREE.Clock()
let temps = 0
let images = 0
let tempsFps = 0

function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05)
  const salle = scenes.salle

  images++
  tempsFps += dt
  if (tempsFps >= 0.5) {
    ui.majFps(Math.round(images / tempsFps))
    images = 0
    tempsFps = 0
  }

  if (salle && !menu.ouvert) {
    temps += dt
    if (etat === "jeu" && borne.actif) {
      // Installé à une borne : la session anime la caméra, Bip attend à côté
      borne.update(dt)
      guide.update(dt, salle, true)
    } else if (etat === "jeu" && coffre.actif) {
      // Crochetage du coffre : la session anime la caméra, Bip attend à côté
      coffre.update(dt)
      guide.update(dt, salle, true)
    } else if (etat === "jeu") {
      const r = controls.consommerRegard()
      cameraRig.tourner(r.x, r.y)
      const entree = controls.actif ? controls.deplacement : { x: 0, y: 0 }
      player.update(dt, entree, cameraRig.lacet, salle.obstacles)
      cameraRig.update(dt, player.position, null, player.allure)
      guide.update(dt, salle, true)
      if (controls.actif) majInteractions()
      borne.majProximite(dt)
    } else {
      // Écran titre : la caméra tourne lentement autour du musée, Bip attend à l'entrée
      const a = temps * 0.08
      camera.position.set(Math.sin(a) * 15, 7.5, Math.cos(a) * 15)
      camera.lookAt(0, 1.2, -1.5)
      guide.update(dt, salle, false)
    }
    salle.update(dt, temps)
  }

  // Une borne plein écran couvre tout l'affichage : la scène n'est pas redessinée
  if (borne.sceneMasquee) return
  if (composer && NIVEAUX[idQualite].bloom) composer.render(dt)
  else renderer.render(scene, camera)
  // Pages des jeux projetées sur les écrans des bornes
  borne.rendre()
}

// Débogage en développement uniquement : avancer la boucle à la main (onglet en arrière-plan, tests)
if (import.meta.env.DEV) ctx.image = boucle

// ---------- Démarrage ----------
async function demarrer() {
  ui.progression(0.08, "Réveil de Bip")
  try {
    await loader.chargerTout([CHEMIN_ROBOT], (p) => ui.progression(0.08 + p * 0.22, "Réveil de Bip"))
    guide.changerModele(new GlbRobot(loader))
  } catch (erreur) {
    console.warn("Modèle de Bip indisponible, modèle provisoire conservé", erreur)
  }
  ui.progression(0.3, "Construction du musée")
  await scenes.charger("musee", "depart", (p) => ui.progression(0.3 + p * 0.65, p < 0.85 ? "Construction du musée" : "Préparation des lumières"))
  ui.progression(1, "Prêt !")
  renderer.setAnimationLoop(boucle)
  await new Promise((r) => setTimeout(r, 350))
  ui.cacherChargement()
  etat = "titre"
  ui.afficherTitre(jouer)
}

function jouer() {
  document.documentElement.requestFullscreen?.({ navigationUI: "hide" })?.catch(() => {})
  if (mobile) screen.orientation?.lock?.("landscape")?.catch(() => {})
  controls.verrouillerSouris()
  audio.demarrer()
  audio.ambiance(scenes.idSalle)
  ui.cacherTitre()
  ui.afficherHud()
  const depart = scenes.salle.apparitions.depart
  player.placer(depart.position, depart.orientation)
  cameraRig.recaler(depart.position, depart.orientation)
  guide.placerPres(depart.position, depart.orientation)
  controls.actif = true
  etat = "jeu"
  guide.accueillir(scenes.salle)
}

demarrer().catch((erreur) => {
  console.error(erreur)
  ui.progression(0, "Oups, le chargement a échoué. Recharge la page.")
})
