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
import { SessionDistributeur } from "./Distributeur.js"
import { CameraRig } from "./CameraRig.js"
import { Controls } from "./Controls.js"
import { resoudreCollisions } from "./Collisions.js"
import { Discussion } from "./Discussion.js"
import { VisageMini } from "./robot/VisageMini.js"
import { Guide } from "./Guide.js"
import { Invites } from "./Invites.js"
import { Menu } from "./Menu.js"
import { Player } from "./Player.js"
import { Pont, SALLES_JEU, slug } from "./Pont.js"
import { detecterQualite, estMobile, NIVEAUX, ORDRE_QUALITE } from "./Quality.js"
import { CHEMIN_ROBOT, GlbRobot } from "./robot/GlbRobot.js"
import { sauvegarde } from "./Save.js"
import { SceneManager } from "./SceneManager.js"
import { UI } from "./UI.js"

const mobile = estMobile()
const ui = new UI({ mobile })
ui.progression(0.05, "Démarrage du moteur 3D")

// ---------- Qualité ----------
/** Qualité choisie en mode « Automatique » : détectée au démarrage, abaissée si le jeu n'est pas fluide. */
let qualiteAuto = detecterQualite()
const qualiteAutomatique = () => !NIVEAUX[sauvegarde.reglage("qualite")]
const idQualiteSauvee = () => {
  const id = sauvegarde.reglage("qualite")
  return NIVEAUX[id] ? id : qualiteAuto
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
// PCFSoftShadowMap n'existe plus dans cette version de three (il retombait de toute façon sur PCF)
renderer.shadowMap.type = THREE.PCFShadowMap
// Les ombres ne sont recalculées qu'une image sur deux (voir boucle) : gros gain GPU, invisible à l'œil
renderer.shadowMap.autoUpdate = false

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(sauvegarde.reglage("champVision"), window.innerWidth / window.innerHeight, 0.05, 700)

// Reflets doux sur les matériaux brillants (environnement généré, sans fichier)
const pmrem = new THREE.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.35
pmrem.dispose()

let composer = null
/**
 * Échelle de résolution dynamique (1 = pleine résolution).
 * Mobile : jusqu'à 75 %. Ordinateur : jamais sous la définition native de l'écran (1 pixel CSS = 1 pixel) ;
 * seuls les écrans haute densité (×1,5, ×2) peuvent donc descendre, et seulement si le jeu passe sous 50 i/s.
 */
let echelleResolution = 1
/** Sur ordinateur : toujours la pleine définition de l'écran, quelle que soit la qualité. */
const ratioPixels = (q) => Math.min(window.devicePixelRatio, mobile ? q.pixelRatioMax : 2)
const echelleMin = () => (mobile ? 0.75 : Math.min(1, 1 / ratioPixels(NIVEAUX[idQualite])))
function appliquerResolution() {
  const q = NIVEAUX[idQualite]
  const ratio = Math.max(0.5, ratioPixels(q) * echelleResolution)
  if (Math.abs(renderer.getPixelRatio() - ratio) < 0.01) return
  renderer.setPixelRatio(ratio)
  composer?.setPixelRatio(ratio)
  composer?.setSize(window.innerWidth, window.innerHeight)
}
function preparerRendu() {
  const q = NIVEAUX[idQualite]
  echelleResolution = 1
  renderer.setPixelRatio(ratioPixels(q))
  renderer.shadowMap.enabled = q.ombres
  renderer.shadowMap.needsUpdate = true
  if (q.bloom && !composer) {
    const cible = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: q.msaa })
    composer = new EffectComposer(renderer, cible)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.35, 0.4, 1.6))
    composer.addPass(new OutputPass())
  }
  // Anticrénelage selon la qualité (les cibles sont recréées au prochain rendu)
  if (composer && composer.renderTarget1.samples !== q.msaa) {
    for (const cible of [composer.renderTarget1, composer.renderTarget2]) {
      cible.samples = q.msaa
      cible.dispose()
    }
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
  renderer.shadowMap.needsUpdate = true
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

// Pont avec la discussion IA du site (Bip est le copilote quand le jeu est dans l'accueil)
const pont = new Pont()

const ctx = {
  pont,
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
  /** Étoiles de visite (objet découvert, nouvelle salle, salle terminée) : voir gagnerEtoiles plus bas. */
  etoiles: (cle, n, raison) => gagnerEtoiles(cle, n, raison),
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
scenes.surCharge = () => {
  renderer.shadowMap.needsUpdate = true
  reinitialiserMesureFps() // la mesure de performance ne doit pas compter le chargement
}
// Bornes du casino : on s'y installe pour jouer aux jeux du défi 1
const borne = new SessionBorne(ctx)
ctx.borne = borne
// Le coffre du casino : on le crochète en tournant un cadran-horloge (Coffre.js)
const coffre = new SessionCoffre(ctx)
ctx.coffre = coffre
// Les distributeurs : Easter egg du « Cours du Temps » (Distributeur.js)
const distributeur = new SessionDistributeur(ctx)
ctx.distributeur = distributeur
ctx.allerA = (id, arrivee) => scenes.allerA(id, arrivee)
let rechargementQualite = false
ctx.surNouvelleSalle = (salle, point) => {
  guide.placerPres(point.position, point.orientation)
  audio.ambiance(scenes.idSalle)
  if (etat === "jeu" && !rechargementQualite) guide.accueillir(salle)
  envoyerContexte()
}
// Accès de débogage en développement uniquement (console : __jeu)
if (import.meta.env.DEV) window.__jeu = ctx

// ---------- Étoiles de visite ----------
// Une étoile par objet découvert avec Bip, une par nouvelle salle, trois par salle entièrement visitée.
// Chaque rang atteint fait gagner des jetons pour le casino : la visite nourrit le jeu.
const RANGS = [
  { seuil: 5, titre: "Explorateur en herbe", jetons: 25 },
  { seuil: 12, titre: "Archiviste du futur", jetons: 40 },
  { seuil: 22, titre: "Gardien des Étoiles", jetons: 60 },
  { seuil: 35, titre: "Légende du musée", jetons: 100 },
]
const rangDe = (n) => RANGS.filter((r) => n >= r.seuil).at(-1) ?? null
function majEtoiles() {
  const n = sauvegarde.etoiles
  const rang = rangDe(n)
  const suivant = RANGS.find((r) => n < r.seuil)
  ui.majHud({ score: n })
  const titre = `Étoiles de visite : ${n}${rang ? ` · ${rang.titre}` : ""}${suivant ? ` · prochain rang à ${suivant.seuil} ★ (+${suivant.jetons} jetons)` : ""}`
  const pastille = document.getElementById("hud-score")?.parentElement
  if (pastille) {
    pastille.title = titre
    pastille.setAttribute("aria-label", titre)
  }
}
function gagnerEtoiles(cle, n, raison) {
  const avant = sauvegarde.etoiles
  if (!sauvegarde.gagnerEtoiles(cle, n)) return
  majEtoiles()
  const pastille = document.getElementById("hud-score")?.parentElement
  pastille?.classList.remove("gagne")
  void pastille?.offsetWidth // relance l'animation
  pastille?.classList.add("gagne")
  const rang = rangDe(sauvegarde.etoiles)
  if (rang && rang !== rangDe(avant)) {
    sauvegarde.jetons += rang.jetons
    ui.toast(`★ Rang « ${rang.titre} » : +${rang.jetons} jetons pour le casino !`, 3500)
    audio.ui("decouverte")
    setTimeout(() => guide.feliciter(`Tu passes « ${rang.titre} » ! Je t'ai glissé ${rang.jetons} jetons, à dépenser au casino… avec modération.`), 900)
  } else ui.toast(`+${n} ★ ${raison}`)
}

ui.majHud({ jetons: sauvegarde.jetons, score: sauvegarde.etoiles })
majEtoiles()
sauvegarde.surChangement((data) => {
  ui.majHud({ jetons: data.jetons })
  envoyerContexte() // Bip sait combien il te reste de jetons
})
ui.afficherFps(sauvegarde.reglage("afficherFps"))

// ---------- Menu pause et réglages ----------
const menu = new Menu({
  sauvegarde,
  appliquer: appliquerReglage,
  surOuverture: () => {
    controls.actif = false
    controls.reinitialiser()
    controls.libererSouris()
    invites.cacher()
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
const invites = new Invites({ mobile, surToucher: () => controls.declencher("interagir") })
let interactifPrecedent = null
const regard = new THREE.Vector3()

// Les fiches (ui.ouvrirInfo) sont racontées par Bip, à côté de l'objet
ui.presentateur = (fiche) => {
  guide.presenter(fiche, interactifProche?.position ?? guide.guidage?.it.position ?? player.position)
  envoyerContexte() // l'objet compte maintenant dans « déjà vu »
}

controls.on("interagir", () => {
  if (menu.ouvert) return
  if (ui.dialogueOuvert) return ui.avancerDialogue()
  if (interactifProche) {
    invites.appuyer()
    audio.ui("clic")
    return interactifProche.action()
  }
  guide.bavarder()
})
controls.on("echap", () => {
  if (etat !== "jeu") return
  if (coffre.actif) return coffre.fermer()
  if (distributeur.actif) return distributeur.fermer()
  if (borne.actif) return borne.fermer()
  if (discussion.ouverte) return discussion.fermer()
  if (ui.dialogueOuvert && !menu.ouvert) return ui.fermerDialogue()
  menu.basculer()
})
controls.on("verrouPerdu", () => {
  if (etat === "jeu" && !menu.ouvert && !borne.actif && !coffre.actif && !distributeur.actif) menu.ouvrir()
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
  if (interactifProche?.nom !== interactifPrecedent?.nom) envoyerContexte()
  interactifPrecedent = interactifProche

  // Invites sur les objets : cachées pendant que Bip parle
  if (ui.dialogueOuvert) invites.cacher()
  else invites.update(salle.interactifs, interactifProche, camera, p, cameraRig.lacet)
  ui.interactionDisponible(Boolean(interactifProche) && !ui.dialogueOuvert)

  for (const portail of salle.portails) {
    if (Math.hypot(portail.position.x - p.x, portail.position.z - p.z) < portail.rayon) {
      invites.cacher()
      ui.fermerDialogue()
      if (!scenes.enTransition) audio.ui("portail")
      scenes.allerA(portail.vers, portail.arrivee)
      break
    }
  }
}

// ---------- Copilote IA : Bip discute avec le visiteur via le site ----------
const boutonBipHud = document.getElementById("bouton-bip-hud")
const boutonBipTactile = document.getElementById("bouton-bip")
let clicPourFermer = 0
/** Le petit visage du bouton Bip (HUD) : même humeur que le robot et la discussion. */
const visageHud = new VisageMini(document.getElementById("hud-visage"), 26)
const raccourciIA = document.querySelector("#hud-raccourcis [data-ia]")
const bulleIA = document.querySelector(".bulle-ia")
/** Humeur de la discussion IA, envoyée par le site. */
let humeurIA = "idle"

/** Où en est le visiteur : envoyé au site pour que Bip réponde « ici » et puisse emmener le visiteur. */
function envoyerContexte() {
  const salle = scenes.salle
  if (!pont.dansSite || !salle) return
  const objets = salle.interactifs.filter((it) => it.nom)
  const cle = (it) => `${salle.constructor.name}:${it.nom}`
  pont.envoyer("contexte", {
    salle: scenes.idSalle,
    nomSalle: salle.nom,
    proche: interactifProche?.nom,
    vus: objets.filter((it) => guide.presentes.has(cle(it))).map((it) => it.nom),
    objets: objets.map((it) => ({ id: slug(it.nom), nom: it.nom })),
    salles: SALLES_JEU,
    enJeu: etat === "jeu",
    jetons: sauvegarde.jetons,
    etoiles: sauvegarde.etoiles,
    rang: rangDe(sauvegarde.etoiles)?.titre,
  })
}

/** La discussion s'affiche dans la scène : même conversation que le panneau du site. */
const discussion = new Discussion({
  pont,
  surOuverture: pauserPourDiscussion,
  surFermeture: reprendreJeu,
  // Tu écris à Bip : le robot 3D te regarde, attentif
  surSaisie: (ecrit) => guide.humeur(ecrit ? "listen" : humeurIA),
})

/** Ouvre la discussion avec Bip (T, bouton 💬, E sans rien autour). Renvoie true si elle s'est ouverte. */
function ouvrirDiscussion() {
  if (etat !== "jeu" || menu.ouvert || borne.actif) return false
  if (pont.connecte) {
    discussion.ouvrir()
    return true
  }
  ui.toast(pont.dansSite ? "Active le défi « Bip, copilote IA » pour discuter avec moi" : "Ouvre le jeu depuis l'accueil du site pour discuter avec Bip")
  return false
}
ctx.ouvrirDiscussion = ouvrirDiscussion

/** La discussion prend le clavier : le visiteur s'arrête, Bip se tourne vers lui. */
function pauserPourDiscussion() {
  controls.actif = false
  controls.reinitialiser()
  controls.libererSouris()
  ui.bulle(null)
  if (ui.dialogueOuvert) ui.fermerDialogue()
  guide.reagir("content", 1200)
}

/** Reprend la main quand la discussion se ferme (la souris se reverrouille si on a cliqué dans le jeu). */
function reprendreJeu() {
  if (etat !== "jeu" || menu.ouvert) return
  controls.actif = true
  if (mobile) return
  if (performance.now() - clicPourFermer < 1500) controls.verrouillerSouris()
  else ui.toast("Clique dans le jeu pour reprendre")
}

/** Point d'arrivée quand Bip téléporte le visiteur dans une salle (au musée : devant l'arche de la salle quittée). */
function arriveeVers(salle) {
  const depuis = scenes.idSalle
  return salle === "musee" ? `retour${depuis[0].toUpperCase()}${depuis.slice(1)}` : "depart"
}

const trouverObjet = (id) => scenes.salle?.interactifs.find((x) => x.nom && slug(x.nom) === id)

/** Pose le visiteur juste devant un objet, tourné vers lui, Bip à ses côtés. Renvoie false s'il n'y a pas de place. */
function placerDevant(it) {
  const salle = scenes.salle
  const poser = (p, cible) => {
    // Regard vers la cible : la caméra regarde vers (-sin lacet, -cos lacet), et lacet = orientation + π
    const lacet = Math.atan2(p.x - cible.x, p.z - cible.z)
    const orientation = lacet - Math.PI
    player.placer(p, orientation)
    cameraRig.recaler(p, orientation)
    guide.placerPres(p, orientation)
    return true
  }
  // L'objet indique où se tenir (borne de jeu : debout, face à l'écran)
  if (it.pointDeVue) {
    const p = it.pointDeVue.position.clone().setY(player.position.y)
    return poser(p, it.pointDeVue.regarde)
  }
  const rayon = it.rayon ?? 2
  const vers = new THREE.Vector3().subVectors(player.position, it.position).setY(0)
  const base = vers.lengthSq() > 0.01 ? Math.atan2(vers.x, vers.z) : 0
  const recul = Math.min(1.7, rayon * 0.8)
  for (const ecart of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, Math.PI]) {
    const a = base + ecart
    const p = new THREE.Vector3(it.position.x + Math.sin(a) * recul, player.position.y, it.position.z + Math.cos(a) * recul)
    resoudreCollisions(p, player.rayon, salle.obstacles)
    if (Math.hypot(p.x - it.position.x, p.z - it.position.z) >= rayon) continue
    return poser(p, it.position)
  }
  return false
}

/** Arrivé devant l'objet : Bip le raconte (ou invite à s'installer devant une borne). */
function presenterApresTeleportation(it) {
  envoyerContexte()
  // Après le petit mot d'accueil de la salle (qui arrive 0,6 s après le chargement)
  setTimeout(() => {
    if (it.guidageSansAction) guide.remarque(`Et voilà « ${it.nom} » ! Appuie sur E pour t'installer.`, 4500)
    else if (!ui.dialogueOuvert) it.action()
  }, 900)
}

/**
 * Action validée par un clic dans la discussion : changer de salle, aller voir une œuvre de la salle,
 * ou être téléporté devant une œuvre d'une autre salle (`salleObjet`).
 */
async function executerActionIA({ cible, salle: salleObjet }) {
  if (etat === "titre") jouer()
  if (etat !== "jeu" || !scenes.salle || scenes.enTransition) return
  if (ui.dialogueOuvert) ui.fermerDialogue()
  const salle = /^jeu-salle-(\w+)$/.exec(cible)?.[1]
  if (salle) {
    const info = SALLES_JEU.find((s) => s.id === salle)
    if (!info) return
    if (salle === scenes.idSalle) return guide.remarque(`On y est déjà : c'est ici, ${info.nom} !`)
    guide.reagir("content", 1500)
    guide.remarque(`Accroche-toi, je te téléporte : ${info.nom} !`, 2200)
    const arrivee = arriveeVers(salle)
    setTimeout(() => {
      audio.ui("portail")
      scenes.allerA(salle, arrivee)
    }, 1100)
    return
  }
  const objet = /^jeu-objet-([\w-]+)$/.exec(cible)?.[1]
  if (!objet) return
  const ici = trouverObjet(objet)
  if (ici) return guide.guiderVers(ici)

  // L'objet est dans une autre salle : téléportation directe devant lui
  const info = SALLES_JEU.find((s) => s.id === salleObjet)
  if (!info || salleObjet === scenes.idSalle) return guide.remarque("Hum… je ne le trouve pas dans cette salle.")
  guide.reagir("content", 1500)
  guide.remarque(`Accroche-toi, je te téléporte : direction ${info.nom} !`, 2200)
  await new Promise((r) => setTimeout(r, 1000))
  audio.ui("portail")
  await scenes.allerA(salleObjet, arriveeVers(salleObjet))
  const la = trouverObjet(objet)
  if (!la) return guide.remarque("Hum… je ne le trouve pas ici. Il a dû changer de place !")
  if (placerDevant(la)) presenterApresTeleportation(la)
  else guide.guiderVers(la)
}

pont.on("connexion", (connecte) => {
  boutonBipHud.hidden = !connecte
  boutonBipTactile.hidden = !connecte
  raccourciIA.hidden = !connecte
  bulleIA.hidden = !connecte
  if (connecte) return envoyerContexte()
  humeurIA = "idle"
  visageHud.pose = "idle"
  guide.humeur("idle")
  if (discussion.ouverte) discussion.fermer({ notifier: false })
  else reprendreJeu()
})
// Le site ouvre ou ferme la discussion (clic sur la mascotte, Alt+A dans la page, panneau du site…)
pont.on("discussion", ({ ouverte, vue }) => {
  if (ouverte && vue === "jeu") {
    if (etat === "jeu") discussion.ouvrir({ notifier: false })
  } else if (ouverte) {
    // Le panneau du site est ouvert : le jeu se met simplement en pause
    if (discussion.ouverte) discussion.fermer({ notifier: false })
    pont.discussionOuverte = true
    pauserPourDiscussion()
  } else if (discussion.ouverte) discussion.fermer({ notifier: false })
  else if (pont.discussionOuverte) {
    pont.discussionOuverte = false
    reprendreJeu()
  }
})
pont.on("fil", (fil) => discussion.majFil(fil))
// Jeu ouvert seul (hors de l'accueil) : le menu pause propose de revenir au site
document.getElementById("retour-site").hidden = window.parent !== window
// Réglages de la mascotte (défi 4) : le Bip du jeu parle autant que le curseur le permet, se tait en muet ou réduit
pont.on("mascotte", (m) => {
  const avant = guide.mascotte
  guide.reglerMascotte(m)
  document.getElementById("note-mascotte").hidden = !m
  const caseBavard = document.querySelector('#reglages input[name="guideBavard"]')
  caseBavard.disabled = Boolean(m)
  caseBavard.closest("label").style.opacity = m ? "0.5" : ""
  if (!avant || !m) return // premier envoi (chargement) ou défi désactivé : pas d'annonce
  if (m.muet !== avant.muet || m.reduit !== avant.reduit) {
    ui.toast(guide.silencieux ? "Bip se tait : il répond toujours si tu lui parles (E, T)" : "Bip reprend la parole")
  } else if (m.clippy !== avant.clippy) {
    ui.toast(m.clippy ? "Mode Clippy : Bip devient (très) insistant" : "Mode Clippy coupé")
  } else if (m.intrusion !== avant.intrusion && Math.abs(m.intrusion - avant.intrusion) >= 10) {
    ui.toast(`Bip : ${m.intrusion < 10 ? "silencieux" : m.intrusion < 35 ? "discret" : m.intrusion < 70 ? "équilibré" : "bavard"}`)
  }
})
// Alt+M : réduire / rappeler la mascotte, comme sur les pages du site (le clavier est capté par l'iframe)
window.addEventListener("keydown", (e) => {
  if (e.repeat || !e.altKey || e.ctrlKey || e.metaKey || e.code !== "KeyM" || !guide.mascotte) return
  e.preventDefault()
  pont.envoyer("mascotte-basculer")
})
// Une seule humeur pour tous les visages de Bip : le robot 3D, le bouton du HUD, la discussion
pont.on("humeur", (pose) => {
  humeurIA = pose
  visageHud.pose = pose
  discussion.humeur(pose)
  if (!discussion.ecrit) guide.humeur(pose)
})
pont.on("action", executerActionIA)

// T : parler à Bip · Alt+A : ouvrir / fermer la discussion (même raccourci que sur le site)
window.addEventListener("keydown", (e) => {
  if (e.repeat || etat !== "jeu" || menu.ouvert) return
  if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") {
    e.preventDefault()
    if (discussion.ouverte) discussion.fermer()
    else if (pont.discussionOuverte) pont.envoyer("fermer")
    else ouvrirDiscussion()
  } else if (e.code === "KeyT" && !e.altKey && !e.ctrlKey && !e.metaKey && controls.actif) {
    e.preventDefault()
    ouvrirDiscussion()
  }
})
// Un clic dans le jeu pendant la discussion la referme (et rend la souris au jeu)
canvas.addEventListener("pointerdown", () => {
  if (!pont.discussionOuverte) return
  clicPourFermer = performance.now()
  if (discussion.ouverte) discussion.fermer()
  else pont.envoyer("fermer")
})
boutonBipHud.addEventListener("click", () => {
  ouvrirDiscussion()
  boutonBipHud.blur()
})
boutonBipTactile.addEventListener("pointerdown", (e) => {
  e.preventDefault()
  ouvrirDiscussion()
})

// ---------- Boucle ----------
let etat = "chargement" // chargement | titre | jeu
/**
 * Instant de l'image précédente (horodatage de requestAnimationFrame) : plus régulier que
 * performance.now() lu pendant la boucle, donc des déplacements et une caméra sans micro-saccades.
 */
let dernierInstant = null
let temps = 0
let images = 0
let tempsFps = 0
let numeroImage = 0

// Résolution adaptative : mesure sur des fenêtres de 2 s du temps réel entre images
let imagesPerf = 0
let tempsPerf = 0
let bonnesFenetres = 0
/** Fenêtres de 2 s lentes d'affilée en définition native (la qualité ne baisse qu'après 2). */
let mauvaisesFenetres = 0
function reinitialiserMesureFps() {
  imagesPerf = 0
  tempsPerf = 0
  bonnesFenetres = 0
  mauvaisesFenetres = 0
  dernierInstant = null
}
function adapterResolution(dtReel) {
  if (dtReel > 0.25) return // à-coup isolé (onglet, chargement) : ignoré
  imagesPerf++
  tempsPerf += dtReel
  if (tempsPerf < 2) return
  const fps = imagesPerf / tempsPerf
  imagesPerf = 0
  tempsPerf = 0
  if (fps >= 45) mauvaisesFenetres = 0
  if (fps < 50 && echelleResolution > echelleMin()) {
    echelleResolution = Math.max(echelleMin(), echelleResolution - 0.15)
    bonnesFenetres = 0
    appliquerResolution()
  } else if (fps < 45 && qualiteAutomatique() && idQualite !== ORDRE_QUALITE.at(-1) && !scenes.enTransition && !borne.actif && !rechargementQualite) {
    // Toujours pas fluide en définition native : en mode automatique, on baisse d'un cran de qualité
    // (un choix manuel dans les réglages est toujours respecté)
    if (++mauvaisesFenetres < 2) return
    mauvaisesFenetres = 0
    qualiteAuto = ORDRE_QUALITE[ORDRE_QUALITE.indexOf(idQualite) + 1]
    bonnesFenetres = 0
    ui.toast(`Qualité graphique ajustée (${NIVEAUX[qualiteAuto].nom.toLowerCase()}) pour rester fluide`, 3000)
    changerQualite()
  } else if (fps >= 58 && echelleResolution < 1) {
    // Remonte prudemment : 3 fenêtres fluides d'affilée (évite le yo-yo)
    if (++bonnesFenetres >= 3) {
      echelleResolution = Math.min(1, echelleResolution + 0.1)
      bonnesFenetres = 0
      appliquerResolution()
    }
  } else bonnesFenetres = 0
}

// Pause du rendu quand l'onglet est caché ou le jeu (iframe) hors de l'écran
let visibleOnglet = !document.hidden
let visibleEcran = true
let boucleActive = false
function majBoucle() {
  const doitTourner = etat !== "chargement" && visibleOnglet && visibleEcran
  if (doitTourner === boucleActive) return
  boucleActive = doitTourner
  if (doitTourner) {
    dernierInstant = null // pas de saut de temps à la reprise
    reinitialiserMesureFps()
    renderer.shadowMap.needsUpdate = true
  }
  renderer.setAnimationLoop(doitTourner ? boucle : null)
}
document.addEventListener("visibilitychange", () => {
  visibleOnglet = !document.hidden
  majBoucle()
})
if ("IntersectionObserver" in window) {
  new IntersectionObserver((entrees) => {
    visibleEcran = entrees[entrees.length - 1].isIntersecting
    majBoucle()
  }).observe(canvas)
}

function boucle(instant = performance.now()) {
  const dtReel = dernierInstant === null ? 1 / 60 : Math.max(0, (instant - dernierInstant) / 1000)
  dernierInstant = instant
  const dt = Math.min(dtReel, 0.05)
  const salle = scenes.salle

  images++
  tempsFps += dt
  if (tempsFps >= 0.5) {
    ui.majFps(Math.round(images / tempsFps))
    images = 0
    tempsFps = 0
  }
  if (!menu.ouvert) adapterResolution(dtReel)

  // Ombres : une image sur deux (les objets animés restent fluides à 30 Hz d'ombre)
  numeroImage++
  if (renderer.shadowMap.enabled && numeroImage % 2 === 0) renderer.shadowMap.needsUpdate = true

  if (salle && !menu.ouvert) {
    temps += dt
    if (etat === "jeu" && borne.actif) {
      // Installé à une borne : la session anime la caméra, Bip attend à côté
      borne.update(dt)
      invites.cacher()
      guide.update(dt, salle, true)
    } else if (etat === "jeu" && coffre.actif) {
      // Crochetage du coffre : la session anime la caméra, Bip attend à côté
      coffre.update(dt)
      invites.cacher()
      guide.update(dt, salle, true)
    } else if (etat === "jeu" && distributeur.actif) {
      // Retrait au distributeur : la session anime la caméra, Bip attend à côté
      distributeur.update(dt)
      invites.cacher()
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
if (import.meta.env.DEV) {
  ctx.image = boucle
  Object.defineProperty(ctx, "composer", { get: () => composer })
}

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
  etat = "titre"
  majBoucle()
  await new Promise((r) => setTimeout(r, 350))
  ui.cacherChargement()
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
  envoyerContexte()
}

demarrer().catch((erreur) => {
  console.error(erreur)
  ui.progression(0, "Oups, le chargement a échoué. Recharge la page.")
})
