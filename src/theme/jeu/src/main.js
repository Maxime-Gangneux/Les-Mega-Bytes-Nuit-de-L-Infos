import * as THREE from "three"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { OutputPass } from "three/addons/postprocessing/OutputPass.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"

import { AssetLoader } from "./AssetLoader.js"
import { CameraRig } from "./CameraRig.js"
import { Controls } from "./Controls.js"
import { Player } from "./Player.js"
import { detecterQualite, estMobile, NIVEAUX } from "./Quality.js"
import { sauvegarde } from "./Save.js"
import { SceneManager } from "./SceneManager.js"
import { UI } from "./UI.js"

const mobile = estMobile()
const ui = new UI({ mobile })
ui.progression(0.05, "Démarrage du moteur 3D")

// ---------- Qualité ----------
let idQualite = sauvegarde.reglage("qualite") ?? detecterQualite()
if (!NIVEAUX[idQualite]) idQualite = detecterQualite()
const qualite = NIVEAUX[idQualite]

// ---------- Rendu ----------
const canvas = document.getElementById("jeu")
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !qualite.bloom, powerPreference: "high-performance" })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, qualite.pixelRatioMax))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.95
renderer.shadowMap.enabled = qualite.ombres
renderer.shadowMap.type = THREE.PCFSoftShadowMap

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 700)

// Reflets doux sur les matériaux brillants (environnement généré, sans fichier)
const pmrem = new THREE.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.35
pmrem.dispose()

let composer = null
if (qualite.bloom) {
  const cible = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: idQualite === "haute" ? 4 : 2,
  })
  composer = new EffectComposer(renderer, cible)
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.35, 0.4, 1.6))
  composer.addPass(new OutputPass())
}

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
const player = new Player()
scene.add(player.objet)
const cameraRig = new CameraRig(camera)

let minuteurExpression = 0
const ctx = {
  scene,
  camera,
  renderer,
  qualite,
  loader,
  ui,
  controls,
  player,
  cameraRig,
  sauvegarde,
  mobile,
  /** Petite réaction du visage du robot. */
  reagir(expression, duree = 1800) {
    player.visage.changerExpression(expression)
    clearTimeout(minuteurExpression)
    minuteurExpression = setTimeout(() => player.visage.changerExpression("normal"), duree)
  },
}
const scenes = new SceneManager(ctx)
ctx.allerA = (id, arrivee) => scenes.allerA(id, arrivee)
// Accès de débogage en développement uniquement (console : __jeu)
if (import.meta.env.DEV) window.__jeu = { ...ctx, scenes }

ui.majHud({ jetons: sauvegarde.jetons, score: 0 })
sauvegarde.surChangement((data) => ui.majHud({ jetons: data.jetons }))

// ---------- Interactions ----------
let interactifProche = null
const projection = new THREE.Vector3()

controls.on("interagir", () => {
  if (ui.infoOuverte) return ui.fermerInfo()
  interactifProche?.action()
})
controls.on("echap", () => {
  if (ui.infoOuverte) ui.fermerInfo()
})

function majInteractions() {
  const salle = scenes.salle
  const p = player.position
  interactifProche = null
  let meilleure = Infinity
  for (const it of salle.interactifs) {
    const d = Math.hypot(it.position.x - p.x, it.position.z - p.z)
    if (d < it.rayon && d < meilleure) {
      meilleure = d
      interactifProche = it
    }
  }
  if (ui.infoOuverte && !interactifProche) ui.fermerInfo()

  if (interactifProche && !ui.infoOuverte) {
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
      scenes.allerA(portail.vers, portail.arrivee)
      break
    }
  }
}

// ---------- Boucle ----------
let etat = "chargement" // chargement | titre | jeu
const horloge = new THREE.Clock()
let temps = 0

function boucle() {
  const dt = Math.min(horloge.getDelta(), 0.05)
  temps += dt
  const salle = scenes.salle

  if (salle) {
    if (etat === "jeu") {
      const regard = controls.consommerRegard()
      cameraRig.tourner(regard.x, regard.y)
      const entree = controls.actif ? controls.deplacement : { x: 0, y: 0 }
      player.update(dt, entree, cameraRig.lacet, salle.obstacles)
      cameraRig.update(dt, player.position, salle.bloqueursCamera)
      if (controls.actif) majInteractions()
    } else {
      // Écran titre : la caméra tourne lentement autour du musée
      player.update(dt, { x: 0, y: 0 }, 0, salle.obstacles)
      const a = temps * 0.08
      camera.position.set(Math.sin(a) * 15, 7.5, Math.cos(a) * 15)
      camera.lookAt(0, 1.2, -1.5)
    }
    salle.update(dt, temps)
  }

  if (composer) composer.render(dt)
  else renderer.render(scene, camera)
}

// ---------- Démarrage ----------
async function demarrer() {
  ui.progression(0.1, "Construction du musée")
  await scenes.charger("musee", "depart", (p) => ui.progression(0.1 + p * 0.85, p < 0.85 ? "Construction du musée" : "Préparation des lumières"))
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
  ui.cacherTitre()
  ui.afficherHud()
  const depart = scenes.salle.apparitions.depart
  cameraRig.recaler(depart.position, depart.orientation, scenes.salle.bloqueursCamera)
  controls.actif = true
  etat = "jeu"
  ui.toast(mobile ? "Approche-toi d'un objet pour l'observer" : "Approche-toi d'un objet et appuie sur E")
}

demarrer().catch((erreur) => {
  console.error(erreur)
  ui.progression(0, "Oups, le chargement a échoué. Recharge la page.")
})
