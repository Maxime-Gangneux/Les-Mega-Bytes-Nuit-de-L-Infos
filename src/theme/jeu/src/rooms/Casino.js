import * as THREE from "three"

import { boiteDepuisObjet } from "../Collisions.js"
import { creerPanneau, creerPortail } from "./elements.js"
import { instancierStatiques } from "./poseur-glb.js"
import { Room } from "./Room.js"
import { BORNES, creerHabillageBorne, defi1Actif } from "./casino/bornes.js"
import { creerHabillageCoffre } from "./casino/coffre.js"
import { creerHabillageDistributeur } from "./casino/distributeur.js"
import { lireEtatCoffre } from "../Coffre.js"
import { creerHorloge, creerOndeTemporelle, creerPoussiere, creerSolTemporel, TempsFige } from "./casino/temps-fige.js"
import { REPLIQUES_BORNES, REPLIQUES_MACHINES, tirer } from "../robot/Repliques.js"

const PROPS = "models/casino/props.glb"
const PERSONNAGES = "models/casino/personnages.glb"

/** Rayon intérieur (apothème) de la salle octogonale. */
const RAYON = 15
const HAUTEUR = 5.2
const RAYON_TAPIS = 8.5
const MISE = 5

/** Position sur le plan à partir d'un angle (0 = sud, vers l'entrée) et d'une distance au centre. */
function polaire(angle, distance) {
  return { x: Math.sin(angle) * distance, z: Math.cos(angle) * distance }
}

/** Orientation pour qu'un objet (face vers +Z) regarde le point (cx, cz). */
function regarder(x, z, cx = 0, cz = 0) {
  return Math.atan2(cx - x, cz - z)
}

/**
 * Le « tunnel » entre la borne sud (écran vers +Z) et le joueur assis devant : rien ne doit y rester suspendu.
 * @param {THREE.Vector3} p
 * @param {number} x position de la borne
 * @param {number} z position de la borne
 */
function dansLeChampDuJoueur(p, x, z) {
  return Math.abs(p.x - x) < 1.15 && p.z > z - 0.1 && p.z < z + 2.4 && p.y > 0.7 && p.y < 2.7
}

/**
 * Casino Chronos : un casino spatial figé à 23:59:59, au moment exact d'un jackpot.
 * Le temps a des hoquets : tout avance un instant, puis rembobine.
 */
export default class Casino extends Room {
  static modeles = [PROPS, PERSONNAGES]

  constructor(ctx) {
    super(ctx)
    this.nom = "Casino Chronos"
    this.temps = new TempsFige()
    /** Effets qui suivent le temps figé : (temps, tempsFige) => void */
    this.effets = []
    this.instances = []
    this.prototypes = new Map()
    /** Bornes des jeux du défi 1 : { habillage, debout } */
    this.bornes = []
    this.apparitions.depart = { position: new THREE.Vector3(0, 0, 10.8), orientation: Math.PI }
  }

  async construire() {
    this.#reglerMateriaux()
    this.ajouterCiel({
      haut: "#05031a",
      horizon: "#2a1060",
      bas: "#05020f",
      nebuleuseA: "#ff3fa4",
      nebuleuseB: "#3fd8ff",
      etoiles: 1400,
    })
    this.ajouterEclairage({
      ciel: "#8f7bff",
      sol: "#2a0f2a",
      intensiteAmbiante: 0.7,
      soleil: "#d9ccff",
      intensiteSoleil: 0.9,
      taille: 17,
    })
    this.#station()
    this.#murs()
    this.#plafond()
    this.#centre()
    this.#rangeesMachines()
    this.#caisse()
    this.#salon()
    this.#entree()
    this.#jackpotFige()
    this.#effetsTemporels()
    this.#lumieres()
    this.#preparerBornes()
    // Copies identiques (machines, chaises, murs, poutres…) : un appel de dessin par modèle
    this.instances.push(
      ...instancierStatiques(this.racine, {
        exclure: this.bloqueursCamera,
        filtre: (o) => o.userData.partage || o.userData.instanciable,
      }),
    )
  }

  // ---------- Assets ----------

  /** Les matériaux du pack sont partagés : on règle leur éclat néon une seule fois. */
  #reglerMateriaux() {
    const scene = this.ctx.loader.cache.get(PROPS).scene
    scene.traverse((o) => {
      if (!o.isMesh) return
      for (const m of [].concat(o.material)) {
        if (m.name === "Emission") m.emissiveIntensity = 3.2
        if (m.name === "Screens_1" || m.name === "Slots" || m.name === "Screens_2") m.emissiveIntensity = 1.6
        if (m.name === "Metal") {
          m.metalness = 1
          m.roughness = 0.25
        }
      }
    })
  }

  /**
   * Copie d'un objet du pack posée en (x, z).
   * Par défaut l'objet est centré et posé au sol ; avec `centrer: false` on garde son origine
   * (les personnages : origine aux pieds, sous les hanches, même assis).
   * @returns {THREE.Group}
   */
  poser(nom, x, z, { rot = 0, y = 0, echelle = 1, collision = false, marge = 0, fichier = PROPS, centrer = true } = {}) {
    const cle = `${fichier}#${nom}`
    let proto = this.prototypes.get(cle)
    if (!proto) {
      const source = this.ctx.loader.cache.get(fichier).scene.getObjectByName(nom)
      if (!source) throw new Error(`Objet introuvable dans ${fichier} : ${nom}`)
      const decalage = new THREE.Vector3()
      if (centrer) {
        const boite = new THREE.Box3().setFromObject(source)
        const centre = boite.getCenter(new THREE.Vector3())
        decalage.set(-centre.x, -boite.min.y, -centre.z)
      }
      proto = { source, decalage }
      this.prototypes.set(cle, proto)
    }
    const copie = proto.source.clone(true)
    copie.position.copy(proto.decalage)
    copie.traverse((o) => {
      o.userData.partage = true
    })
    const groupe = new THREE.Group()
    groupe.add(copie)
    groupe.position.set(x, y, z)
    groupe.rotation.y = rot
    groupe.scale.setScalar(echelle)
    this.ajouter(groupe)
    if (collision) {
      this.obstacles.push(boiteDepuisObjet(groupe, marge))
    }
    return groupe
  }

  /**
   * Personnage figé : sa pose est cuite dans le modèle (voir outils/export-casino.py).
   * Le temps est arrêté, il ne bouge donc jamais.
   * @param {string} pose nom de la pose dans personnages.glb (jackpot, caissiere, vigile…)
   */
  personnage(pose, x, z, rot, options = {}) {
    return this.poser(pose, x, z, { rot, ...options, fichier: PERSONNAGES, centrer: false })
  }

  // ---------- Architecture ----------

  /** Plateforme octogonale flottante, sol métallique et tapis du casino. */
  #station() {
    const rayonSommet = RAYON / Math.cos(Math.PI / 8)
    const metal = new THREE.MeshStandardMaterial({ color: "#151028", metalness: 0.85, roughness: 0.32 })
    const plancher = new THREE.Mesh(new THREE.CylinderGeometry(rayonSommet + 0.4, rayonSommet + 0.4, 0.4, 8), metal)
    plancher.rotation.y = Math.PI / 8
    plancher.position.y = -0.2
    plancher.receiveShadow = true
    this.ajouter(plancher)

    // Coque sous la station, avec un anneau néon
    const coque = new THREE.Mesh(
      new THREE.CylinderGeometry(rayonSommet + 0.4, 6, 5, 8, 1),
      new THREE.MeshStandardMaterial({ color: "#0d0a1c", metalness: 0.7, roughness: 0.5 }),
    )
    coque.rotation.y = Math.PI / 8
    coque.position.y = -2.9
    this.ajouter(coque)
    const ceinture = new THREE.Mesh(
      new THREE.TorusGeometry(rayonSommet - 1.2, 0.12, 8, 8),
      new THREE.MeshStandardMaterial({ color: "#000", emissive: "#3fd8ff", emissiveIntensity: 3 }),
    )
    ceinture.rotation.set(Math.PI / 2, 0, Math.PI / 8)
    ceinture.position.y = -1.6
    this.ajouter(ceinture)
    const reacteur = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 0.6, 3, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: "#ff3fa4", transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
    )
    reacteur.position.y = -6.4
    this.ajouter(reacteur)
    this.animations.push((dt, temps) => {
      reacteur.material.opacity = 0.3 + Math.sin(temps * 6) * 0.05
    })

    // Tapis du pack, répété sur un disque
    const source = this.ctx.loader.cache.get(PROPS).scene.getObjectByName("Floor_01")
    const tapisMat = source.material.clone()
    for (const cle of ["map", "normalMap"]) {
      if (!tapisMat[cle]) continue
      tapisMat[cle] = tapisMat[cle].clone()
      tapisMat[cle].wrapS = tapisMat[cle].wrapT = THREE.RepeatWrapping
      tapisMat[cle].repeat.set(3, 3)
      tapisMat[cle].needsUpdate = true
    }
    const tapis = new THREE.Mesh(new THREE.CircleGeometry(RAYON_TAPIS, 72), tapisMat)
    tapis.rotation.x = -Math.PI / 2
    tapis.position.y = 0.02
    tapis.receiveShadow = true
    this.ajouter(tapis)
    const lisere = new THREE.Mesh(
      new THREE.RingGeometry(RAYON_TAPIS, RAYON_TAPIS + 0.18, 96),
      new THREE.MeshStandardMaterial({ color: "#ffd36e", emissive: "#ffb347", emissiveIntensity: 1.4, metalness: 0.8, roughness: 0.3 }),
    )
    lisere.rotation.x = -Math.PI / 2
    lisere.position.y = 0.025
    this.ajouter(lisere)

    const { objet, animer } = creerSolTemporel(RAYON - 0.3)
    objet.position.y = 0.012
    this.ajouter(objet)
    this.effets.push(animer)
  }

  /** Huit pans : soubassement, grande baie vitrée sur l'espace, poutre haute et piliers néon. */
  #murs() {
    const longueur = 2 * RAYON * Math.tan(Math.PI / 8)
    const metal = new THREE.MeshStandardMaterial({ color: "#1d1638", metalness: 0.8, roughness: 0.35 })
    const verre = new THREE.MeshStandardMaterial({
      color: "#7fd8ff",
      metalness: 0.2,
      roughness: 0.05,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    })
    const neonCyan = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#3fd8ff", emissiveIntensity: 3 })
    const neonRose = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ff3fa4", emissiveIntensity: 3 })
    // Géométries communes aux huit pans (libérées une seule fois avec la salle)
    const geoBas = new THREE.BoxGeometry(longueur, 0.9, 0.5)
    const geoBande = new THREE.BoxGeometry(longueur, 0.06, 0.52)
    const geoVitre = new THREE.BoxGeometry(longueur, HAUTEUR - 1.5, 0.06)
    const geoHaut = new THREE.BoxGeometry(longueur, 0.55, 0.5)
    const geoBande2 = new THREE.BoxGeometry(longueur, 0.05, 0.52)
    const geoMontant = new THREE.BoxGeometry(0.08, HAUTEUR - 1.5, 0.14)
    const geoPilier = new THREE.BoxGeometry(0.8, HAUTEUR + 0.3, 0.8)
    const geoStrie = new THREE.BoxGeometry(0.1, HAUTEUR - 0.6, 0.84)
    const instanciable = (...meshes) => meshes.forEach((m) => (m.userData.instanciable = true))

    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      const pan = new THREE.Group()
      const { x, z } = polaire(angle, RAYON)
      pan.position.set(x, 0, z)
      pan.rotation.y = angle

      const bas = new THREE.Mesh(geoBas, metal)
      bas.position.y = 0.45
      const bande = new THREE.Mesh(geoBande, neonCyan)
      bande.position.y = 0.92
      const vitre = new THREE.Mesh(geoVitre, verre)
      vitre.position.y = 0.95 + (HAUTEUR - 1.5) / 2
      vitre.renderOrder = 2
      const haut = new THREE.Mesh(geoHaut, metal)
      haut.position.y = HAUTEUR - 0.27
      const bande2 = new THREE.Mesh(geoBande2, neonRose)
      bande2.position.y = HAUTEUR - 0.56
      // Montants de la baie
      for (const dx of [-longueur / 6, longueur / 6]) {
        const montant = new THREE.Mesh(geoMontant, metal)
        montant.position.set(dx, 0.95 + (HAUTEUR - 1.5) / 2, 0)
        pan.add(montant)
        instanciable(montant)
      }
      instanciable(bande, bande2)
      pan.add(bas, bande, vitre, haut, bande2)
      pan.traverse((o) => {
        if (o.isMesh && o !== vitre) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      this.ajouter(pan)
      this.bloqueursCamera.push(bas, vitre, haut)

      // Pilier au sommet de l'octogone
      const sommet = polaire(angle + Math.PI / 8, RAYON / Math.cos(Math.PI / 8))
      const pilier = new THREE.Mesh(geoPilier, metal)
      pilier.position.set(sommet.x, (HAUTEUR + 0.3) / 2, sommet.z)
      pilier.rotation.y = angle + Math.PI / 8
      pilier.castShadow = true
      const strie = new THREE.Mesh(geoStrie, i % 2 ? neonRose : neonCyan)
      strie.position.copy(pilier.position)
      strie.rotation.y = pilier.rotation.y
      this.ajouter(pilier, strie)
      instanciable(strie)
      this.bloqueursCamera.push(pilier)
    }

    // Collision : anneau de petites boîtes juste à l'intérieur de l'octogone
    const n = 72
    for (let i = 0; i < n; i++) {
      const { x, z } = polaire((i / n) * Math.PI * 2, RAYON - 0.15)
      this.ajouterObstacle(x, z, 1.3, 1.3)
    }
  }

  /** Anneau suspendu au-dessus de la salle, relié aux piliers, avec les lustres du pack. */
  #plafond() {
    const neon = new THREE.MeshStandardMaterial({ color: "#1a1433", emissive: "#a46bff", emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 })
    const metal = new THREE.MeshStandardMaterial({ color: "#241c45", metalness: 0.8, roughness: 0.35 })
    const halo = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.22, 12, 96), neon)
    halo.rotation.x = Math.PI / 2
    halo.position.y = 7.4
    this.ajouter(halo)
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.06, 6, 96), new THREE.MeshStandardMaterial({ color: "#000", emissive: "#3fd8ff", emissiveIntensity: 3.5 }))
    halo2.rotation.x = Math.PI / 2
    halo2.position.y = 7.0
    this.ajouter(halo2)

    let geoPoutre = null // les huit poutres ont la même longueur (octogone régulier)
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 + Math.PI / 8
      const sommet = polaire(angle, RAYON / Math.cos(Math.PI / 8))
      const depart = new THREE.Vector3(sommet.x, HAUTEUR + 0.2, sommet.z)
      const arrivee = new THREE.Vector3(Math.sin(angle) * 9.5, 7.4, Math.cos(angle) * 9.5)
      const longueur = depart.distanceTo(arrivee)
      geoPoutre ??= new THREE.BoxGeometry(0.25, 0.25, longueur)
      const poutre = new THREE.Mesh(geoPoutre, metal)
      poutre.userData.instanciable = true
      poutre.position.copy(depart).lerp(arrivee, 0.5)
      poutre.lookAt(arrivee)
      this.ajouter(poutre)
    }

    // Lustres suspendus à l'anneau
    for (let i = 0; i < 4; i++) {
      const { x, z } = polaire((i * Math.PI) / 2 + Math.PI / 4, 9.5)
      this.poser("Lamp_05", x, z, { y: 7.4 - 3.38 })
    }
  }

  /** Colonne centrale, anneau d'écrans « Grand Jackpot », machines et horloge temporelle. */
  #centre() {
    this.poser("Column_17", 0, 0, { echelle: 0.55, collision: true })
    this.poser("Screens_01", 0, 0, { y: 3.1 })

    const { objet, animer } = creerHorloge({ rayon: 2.2 })
    objet.position.set(0, 9.6, 0)
    this.ajouter(objet)
    this.effets.push((temps, tf) => animer(temps, tf, this.ctx.camera))

    // Socle lumineux autour de la colonne
    const socle = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.3, 0.2, 48),
      new THREE.MeshStandardMaterial({ color: "#1b1235", metalness: 0.7, roughness: 0.3, emissive: "#ff3fa4", emissiveIntensity: 0.4 }),
    )
    socle.position.y = 0.1
    this.ajouter(socle)
    this.ajouterObstacle(0, 0, 3.2, 3.2)

    // Quatre bornes tournées vers l'extérieur, une par jeu du défi 1. Même modèle partout (« Slot_Machine_02 »,
    // dont la dalle d'écran est mesurée dans bornes.js). Sud : la machine à sous, devant le jackpot figé ;
    // est : le trou noir ; nord : la roulette ; ouest : la course.
    const machines = [
      ["Slot_Machine_02", { borne: "machine-a-sous" }],
      ["Slot_Machine_02", { borne: "trou-noir" }],
      ["Slot_Machine_02", { borne: "roulette" }],
      ["Slot_Machine_02", { borne: "course-agent" }],
    ]
    machines.forEach(([nom, options], i) => {
      this.#machine(nom, (i * Math.PI) / 2, 2.9, { versCentre: false, ...options })
    })
  }

  /**
   * Machine à sous + chaise + éventuel joueur figé. Sans joueur, la machine est jouable.
   * @param {boolean} versCentre true : la machine regarde le centre (rangées du bord)
   * @param {[string, keyof typeof FICHES] | null} occupant [pose dans personnages.glb, fiche affichée]
   * @param {keyof typeof BORNES | null} borne jeu du défi 1 ouvert par cette machine
   */
  #machine(nom, angle, distance, { versCentre = true, occupant = null, borne = null } = {}) {
    const { x, z } = polaire(angle, distance)
    const rot = versCentre ? regarder(x, z) : regarder(0, 0, x, z)
    const modele = this.poser(nom, x, z, { rot, collision: true, marge: 0.05 })
    const avant = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot))
    const chaise = { x: x + avant.x * 0.95, z: z + avant.z * 0.95 }
    this.poser("Chair_06", chaise.x, chaise.z, { rot: rot + Math.PI, collision: true })

    if (borne) {
      this.#borne(borne, x, z, rot, avant, chaise, modele)
      return
    }
    if (occupant) {
      const [pose, cleFiche] = occupant
      this.personnage(pose, chaise.x - avant.x * 0.05, chaise.z - avant.z * 0.05, rot + Math.PI)
      const fiche = FICHES[cleFiche]
      this.interactifs.push({
        position: new THREE.Vector3(chaise.x + avant.x * 0.6, 0, chaise.z + avant.z * 0.6),
        rayon: 1.5,
        hauteur: 2.4,
        texte: "Observer",
        nom: fiche.titre,
        action: () => {
          this.ctx.ui.ouvrirInfo(fiche)
          this.temps.declencher()
        },
      })
      return
    }
    // Machine libre : on peut jouer
    this.interactifs.push({
      position: new THREE.Vector3(chaise.x + avant.x * 0.5, 0, chaise.z + avant.z * 0.5),
      rayon: 1.4,
      hauteur: 2.6,
      texte: `Jouer · ${MISE} jetons`,
      action: () => this.#jouer(new THREE.Vector3(x, 1.8, z).addScaledVector(avant, 0.6)),
    })
  }

  /**
   * Borne d'un jeu du défi 1 : on s'y installe pour ouvrir le jeu (voir Borne.js).
   * @param {keyof typeof BORNES} id
   */
  #borne(id, x, z, rot, avant, chaise, modele) {
    const habillage = creerHabillageBorne(id)
    habillage.objet.position.set(x, 0, z)
    habillage.objet.rotation.y = rot
    this.ajouter(habillage.objet)
    // Le visiteur se tient derrière la chaise, face à l'écran
    const debout = new THREE.Vector3(chaise.x + avant.x * 0.85, 0, chaise.z + avant.z * 0.85)
    const borne = { id, habillage, debout, lacet: rot, modele }
    this.bornes.push(borne)
    this.ctx.borne?.enregistrer(borne)
    const { titre } = BORNES[id]
    this.interactifs.push({
      // Ancré sur la chaise, à hauteur d'écran : la bulle « E » reste visible quand on est juste devant
      position: new THREE.Vector3(chaise.x, 0, chaise.z),
      rayon: 2,
      hauteur: 2.1,
      // Nommée : Bip (copilote IA) peut y guider le visiteur ; à l'arrivée il l'invite à s'installer
      nom: titre,
      guidageSansAction: true,
      // Ce que Bip glisse en passant devant (une fois par visite de la salle)
      remarque: REPLIQUES_BORNES[id]?.approche,
      // Là où Bip pose le visiteur quand il le téléporte devant la borne : debout, face à l'écran
      pointDeVue: { position: debout, regarde: new THREE.Vector3(x, 0, z) },
      get texte() {
        return defi1Actif() ? `${titre} · S'installer` : `${titre} · Hors service`
      },
      action: () => {
        if (!defi1Actif()) {
          habillage.changerEtat("hors")
          this.ctx.ui.toast("Borne hors service : active le défi 1 dans le panneau « Défis »", 3000)
          this.ctx.guide?.aider("Cette borne dort : active le défi 1 « Casino » dans le panneau « Défis », le bouton en bas à gauche de la page.")
          return
        }
        habillage.changerEtat("veille")
        this.ctx.borne?.ouvrir(borne)
      },
    })
  }

  /** Deux rangées de quatre machines, à l'est et à l'ouest, tournées vers le centre. */
  #rangeesMachines() {
    const noms = ["Slot_Machine_01", "Slot_Machine_02", "Slot_Machine_Aquarium_01", "Slot_Machine_01"]
    for (const cote of [1, -1]) {
      const centre = (cote * Math.PI) / 2
      noms.forEach((nom, i) => {
        const angle = centre + (i - 1.5) * 0.105
        let occupant = null
        if (cote === 1 && i === 2) occupant = ["fort-assis", "joueur-fort"]
        if (cote === -1 && i === 1) occupant = ["joueuse-perdu", "joueuse"]
        // Les joueurs figés qui occupaient les machines est et ouest du centre (devenues les bornes)
        if (cote === 1 && i === 0) occupant = ["joueuse-assise", "joueuse"]
        if (cote === -1 && i === 3) occupant = ["fort-perdu", "joueur-fort"]
        this.#machine(nom, angle, 12.3, { occupant })
      })
      // Plantes aux extrémités des rangées
      for (const s of [-1, 1]) {
        const { x, z } = polaire(centre + s * 0.3, 12.6)
        this.poser("Flower_03", x, z, { collision: true, echelle: 0.85 })
      }
      // Enseigne néon au-dessus de la rangée
      const { x, z } = polaire(centre, RAYON - 0.32)
      this.poser("Neon_Sign_01", x, z, { y: 3.1, rot: regarder(x, z), echelle: 1.6 })
    }
  }

  /** Caisse au nord : comptoir, ordinateur, coffre, lingots, file d'attente et caissière figée. */
  #caisse() {
    const z = -11.2
    this.poser("Table_06", 0, z, { collision: true })
    // Poste de la caissière : écran et clavier tournés vers elle (nord), comptoir côté clients
    this.poser("Monitor_02", -0.5, z + 0.2, { y: 0.8, rot: Math.PI })
    this.poser("Keyboard_01", -0.5, z - 0.22, { y: 0.8, rot: Math.PI })
    this.poser("Mouse_01", -0.1, z - 0.24, { y: 0.8, rot: Math.PI })
    this.poser("Cash_Machine_01", 0.75, z - 0.1, { y: 0.8 })
    this.poser("Gold_Ingot_01", 0.35, z + 0.35, { y: 0.8, rot: 0.4 })
    this.poser("Cash_10", 1.05, z + 0.4, { y: 0.8, rot: -0.3 })
    // La caissière est assise sur la chaise de bureau, face à son écran
    this.poser("Chair_Office_01", -0.5, z - 1.05)
    this.personnage("caissiere", -0.5, z - 1.0, 0)
    const coffre = this.poser("SafeBox_01", 2.6, z - 1.2, { rot: -0.5, collision: true })
    this.#crochetage(coffre, 2.6, z - 1.2, -0.5)
    const dessus = new THREE.Box3().setFromObject(coffre).max.y
    this.poser("Gold_Ingot_01", 2.5, z - 1.25, { rot: 0.6, y: dessus })
    this.poser("Gold_Ingot_01", 2.7, z - 1.1, { rot: 0.4, y: dessus })
    this.poser("Neon_Sign_01", 0, -(RAYON - 0.32), { y: 3.2, echelle: 1.8 })

    // File d'attente : poteaux et cordons
    const xs = [-2.4, -1.2, 0, 1.2, 2.4]
    for (const x of xs) this.poser("Fence_07", x, z + 2.2, { collision: true })
    for (let i = 0; i < xs.length - 1; i++) {
      this.poser("Fence_08", (xs[i] + xs[i + 1]) / 2, z + 2.2, { y: 0.55, echelle: 1.2 })
    }

    let jetonsDonnes = false
    this.interactifs.push({
      position: new THREE.Vector3(0, 0, z + 1.3),
      rayon: 1.6,
      hauteur: 2.6,
      texte: "Parler",
      nom: FICHES.caissiere.titre,
      action: () => {
        this.temps.declencher()
        if (!jetonsDonnes && this.ctx.sauvegarde.jetons < MISE) {
          jetonsDonnes = true
          this.ctx.sauvegarde.jetons += 30
          this.ctx.ui.toast("La caissière glisse 30 jetons entre deux secondes")
          this.ctx.reagir?.("content")
          return
        }
        this.ctx.ui.ouvrirInfo(FICHES.caissiere)
      },
    })
  }

  /**
   * Le coffre se crochète : un cadran-horloge sur sa porte (voir Coffre.js et casino/code-coffre.js).
   * @param {THREE.Group} modele coffre posé
   */
  #crochetage(modele, x, z, rot) {
    const session = this.ctx.coffre
    let habillage
    try {
      habillage = creerHabillageCoffre(modele, { ouvert: lireEtatCoffre().ouvert })
    } catch (erreur) {
      // Un souci sur le coffre ne doit jamais empêcher le casino de se charger
      console.warn("Coffre non crochetable :", erreur)
      return
    }
    this.animations.push((dt, temps) => habillage.animer(dt, temps, this.temps))
    if (!session) return
    // Le visiteur se tient devant la porte, face au coffre
    const avant = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot))
    const debout = new THREE.Vector3(x + avant.x * 1.15, 0, z + avant.z * 1.15)
    session.enregistrer({ habillage, debout, lacet: rot })
    this.interactifs.push({
      position: debout.clone(),
      rayon: 1.6,
      hauteur: 1.3,
      get texte() {
        return session.texte
      },
      action: () => session.ouvrir(),
    })
  }

  /**
   * Easter egg facultatif : le « Cours du Temps » sur l'écran du distributeur (voir Distributeur.js).
   * @param {THREE.Group} modele distributeur posé
   */
  #retraitDuTemps(modele, nom, x, z, rot) {
    const session = this.ctx.distributeur
    const id = nom.toLowerCase().replace("_", "-")
    let habillage
    try {
      habillage = creerHabillageDistributeur(modele, { nom: nom.replace("ATM_", "DAB-") })
    } catch (erreur) {
      // Un souci sur un distributeur ne doit jamais empêcher le casino de se charger
      console.warn("Distributeur non jouable :", erreur)
      return
    }
    if (!session) return
    const atm = { id, nom, habillage, debout: null, lacet: rot, etat: null }
    this.animations.push((dt, temps) => habillage.animer(dt, temps, this.temps, session.actifSur(atm)))
    // Le visiteur se tient devant l'écran, face au distributeur
    const avant = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot))
    atm.debout = new THREE.Vector3(x + avant.x * 1.0, 0, z + avant.z * 1.0)
    session.enregistrer(atm)
    this.interactifs.push({
      position: atm.debout.clone(),
      rayon: 0.9,
      hauteur: 1.7,
      get texte() {
        return session.texte(atm)
      },
      action: () => session.ouvrir(atm),
    })
  }

  /** Salon au sud-est : canapé, fauteuils, table, fruits et plantes. */
  #salon() {
    const { x, z } = polaire(Math.PI / 4 + 0.05, 10.6)
    const rot = regarder(x, z)
    const avant = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot))
    const cote = new THREE.Vector3(avant.z, 0, -avant.x)
    const p = (a, c) => ({ x: x + avant.x * a + cote.x * c, z: z + avant.z * a + cote.z * c })

    let q = p(-0.6, 0)
    this.poser("Couch_05", q.x, q.z, { rot, collision: true })
    q = p(1.2, 0)
    this.poser("Table_01", q.x, q.z, { collision: true })
    this.poser("Tablecloth_01", q.x, q.z, { y: 0.55 })
    this.poser("Fruits_01", q.x, q.z, { y: 0.86 })
    for (const s of [-1, 1]) {
      q = p(1.3, s * 1.6)
      this.poser("Armchair_02", q.x, q.z, { rot: regarder(q.x, q.z, ...Object.values(p(1.2, 0))), collision: true })
    }
    q = p(-0.7, 2.1)
    this.poser("Flower_03", q.x, q.z, { echelle: 0.8, collision: true })
    q = p(-0.7, -2.1)
    this.poser("Lamp_05", q.x, q.z, { echelle: 0.75 })
    this.ajouterObstacle(q.x, q.z, 0.5, 0.5)
  }

  /** Entrée au sud : portail de retour, distributeurs et vigile figé. */
  #entree() {
    const { objet, animer } = creerPortail({ texte: "Retour au Musée", couleur: "#ffd36e", lumiere: this.ctx.qualite.ombres })
    objet.position.set(0, 0, RAYON - 1.2)
    objet.rotation.y = Math.PI
    this.ajouter(objet)
    this.animations.push(animer)
    this.portails.push({ position: new THREE.Vector3(0, 0, RAYON - 1.7), rayon: 1.1, vers: "musee", arrivee: "retourCasino" })

    // Distributeurs au sud-ouest, côte à côte contre le mur
    for (const [nom, angle] of [
      ["ATM_01", -Math.PI / 4 - 0.05],
      ["ATM_03", -Math.PI / 4 + 0.05],
    ]) {
      const { x, z } = polaire(angle, RAYON - 0.9)
      const rot = regarder(x, z)
      const modele = this.poser(nom, x, z, { rot, collision: true })
      this.#retraitDuTemps(modele, nom, x, z, rot)
    }

    const vigile = polaire(0.2, RAYON - 2.6)
    this.personnage("vigile", vigile.x, vigile.z, Math.PI + 0.3)
    this.ajouterObstacle(vigile.x, vigile.z, 0.6, 0.6)
    this.interactifs.push({
      position: new THREE.Vector3(vigile.x, 0, vigile.z),
      rayon: 1.5,
      hauteur: 2.4,
      texte: "Observer",
      nom: FICHES.vigile.titre,
      action: () => this.ctx.ui.ouvrirInfo(FICHES.vigile),
    })

    // Panneau d'accueil
    const panneau = creerPanneau("Casino Chronos · 23:59:59", {
      largeur: 4.4,
      couleurBord: "#ff3fa4",
      texture: { largeur: 1024, hauteur: 200, taille: 72, fond: "#14082e" },
    })
    panneau.position.set(0, 4.3, RAYON - 0.45)
    panneau.rotation.y = Math.PI
    this.ajouter(panneau)
  }

  /**
   * Le jackpot figé : devant la machine sud, billets, cartes et lingots sont suspendus
   * en pleine explosion. Le joueur gagnant est figé en plein saut de joie.
   */
  #jackpotFige() {
    const { x, z } = polaire(0, 2.9)
    this.personnage("showgirl", -2.2, 6.4, regarder(-2.2, 6.4, x, z))
    this.ajouterObstacle(-2.2, 6.4, 0.6, 0.6)
    this.interactifs.push({
      position: new THREE.Vector3(-2.2, 0, 6.4),
      rayon: 1.5,
      hauteur: 2.4,
      texte: "Observer",
      nom: FICHES.showgirl.titre,
      action: () => this.ctx.ui.ouvrirInfo(FICHES.showgirl),
    })

    const origine = new THREE.Vector3(x, 2.1, z + 0.5)
    const pieces = [
      ["Cash_02", 26],
      ["Cash_01", 30],
      ["Gold_Ingot_02", 18],
      ["Card_39", 6],
      ["Card_44", 6],
      ["Card_48", 6],
      ["Card_53", 6],
    ]
    const tmp = new THREE.Object3D()
    for (const [nom, nombre] of pieces) {
      const source = this.ctx.loader.cache.get(PROPS).scene.getObjectByName(nom)
      const mesh = source.isMesh ? source : source.getObjectByProperty("isMesh", true)
      const instances = new THREE.InstancedMesh(mesh.geometry, mesh.material, nombre)
      instances.userData.partage = true
      instances.castShadow = true
      const donnees = []
      for (let i = 0; i < nombre; i++) {
        // Gerbe orientée vers l'avant (+Z) et vers le haut
        const dir = new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 0.9, 0.6 + Math.random() * 0.9).normalize()
        const distance = 0.3 + Math.pow(Math.random(), 0.7) * 3.4
        let position = origine.clone().addScaledVector(dir, distance)
        position.y = Math.max(0.15, position.y - distance * distance * 0.08)
        // La machine sud est une borne jouable : rien ne doit rester suspendu entre le joueur et l'écran.
        for (let essai = 0; essai < 12 && dansLeChampDuJoueur(position, x, z); essai++) {
          dir.set((Math.random() - 0.5) * 3.2, 0.5 + Math.random() * 0.9, 0.2 + Math.random() * 1.1).normalize()
          position = origine.clone().addScaledVector(dir, 0.3 + Math.pow(Math.random(), 0.7) * 3.4)
          position.y = Math.max(0.15, position.y - distance * distance * 0.08)
        }
        const rotation = new THREE.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3)
        const spin = new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 4)
        donnees.push({ position, rotation, vitesse: dir.multiplyScalar(1.2 + Math.random()), spin, graine: Math.random() * 10 })
      }
      const placer = (decalage, temps) => {
        for (let i = 0; i < nombre; i++) {
          const d = donnees[i]
          tmp.position.copy(d.position).addScaledVector(d.vitesse, decalage)
          tmp.position.y += Math.sin(temps * 0.4 + d.graine) * 0.015
          tmp.rotation.set(d.rotation.x + d.spin.x * decalage, d.rotation.y + d.spin.y * decalage, d.rotation.z + d.spin.z * decalage)
          tmp.scale.setScalar(nom.startsWith("Card") ? 1.6 : 1.2)
          tmp.updateMatrix()
          instances.setMatrixAt(i, tmp.matrix)
        }
        instances.instanceMatrix.needsUpdate = true
      }
      placer(0, 0)
      instances.computeBoundingSphere()
      this.ajouter(instances)
      this.instances.push(instances)
      this.effets.push((temps, tf) => placer(tf.decalage, temps))
    }

    // Halo doré du jackpot
    const lumiere = new THREE.PointLight("#ffcc55", 10, 7, 1.6)
    lumiere.position.copy(origine).add(new THREE.Vector3(0, 0.4, 1.2))
    this.ajouter(lumiere)
    this.effets.push((temps, tf) => {
      lumiere.intensity = 9 + Math.sin(temps * 2) * 1.5 + tf.intensite * 12
    })
  }

  #effetsTemporels() {
    const onde = creerOndeTemporelle()
    onde.objet.position.set(0, 9.6, 0)
    this.ajouter(onde.objet)
    this.effets.push((temps, tf) => onde.animer(tf))

    const poussiere = creerPoussiere({ rayon: RAYON - 1, hauteur: 6.5 })
    this.ajouter(poussiere.objet)
    this.effets.push(poussiere.animer)
  }

  #lumieres() {
    const lumieres = [
      ["#ff3fa4", 0, 4.5, 0, 18, 14],
      ["#3fd8ff", 10, 3.5, 0, 12, 11],
      ["#3fd8ff", -10, 3.5, 0, 12, 11],
      ["#ffb347", 0, 3.2, -10.5, 10, 8],
    ]
    for (const [couleur, x, y, z, intensite, portee] of lumieres) {
      const l = new THREE.PointLight(couleur, intensite, portee, 1.4)
      l.position.set(x, y, z)
      this.ajouter(l)
    }
    // Éclair coloré au-dessus de la machine sur laquelle on joue
    this.eclair = new THREE.PointLight("#ffd36e", 0, 5, 1.5)
    this.ajouter(this.eclair)
  }

  /**
   * Effets des bornes (ampoules, reflets) préparés pendant le chargement, sous l'écran de fondu :
   * pas d'à-coup à l'arrivée dans le casino. La salle est ajoutée un instant à la scène pour la capture.
   */
  #preparerBornes() {
    const { scene, renderer } = this.ctx
    scene.add(this.racine)
    for (const { habillage, modele } of this.bornes) habillage.preparer(renderer, scene, modele, this.racine)
    scene.remove(this.racine)
  }

  // ---------- Jeu ----------

  #jouer(position) {
    const { sauvegarde, ui } = this.ctx
    if (sauvegarde.jetons < MISE) {
      ui.toast("Pas assez de jetons… la caissière pourra peut-être t'aider")
      const caissiere = this.interactifs.find((it) => it.nom === FICHES.caissiere.titre)
      this.ctx.guide?.aider("Plus assez de jetons ! La caissière du temps en dépanne : suis-moi, je t'emmène au comptoir.", { guider: caissiere })
      return
    }
    sauvegarde.jetons -= MISE
    this.temps.declencher()
    const tirage = Math.random()
    let gain = 0
    if (tirage < 0.03) gain = 100
    else if (tirage < 0.15) gain = 20
    else if (tirage < 0.35) gain = 8
    sauvegarde.jetons += gain

    this.eclair.position.copy(position)
    this.eclair.color.set(gain >= 100 ? "#ffd36e" : gain > 0 ? "#3fd8ff" : "#ff3fa4")
    this.eclair.intensity = gain > 0 ? 30 : 12
    if (gain >= 100) {
      ui.toast(`JACKPOT ! +${gain} jetons… le temps hésite`, 3000)
      this.ctx.reagir?.("surpris")
      this.ctx.guide?.feliciter("JACKPOT ! Mon antenne en clignote encore. Garde un œil sur ton solde, hein.")
    } else if (gain > 0) {
      ui.toast(`Gagné : +${gain} jetons`)
      this.ctx.reagir?.("content")
      if (Math.random() < 0.5) this.ctx.guide?.taquiner(tirer(REPLIQUES_MACHINES.gain))
    } else {
      ui.toast("Perdu… la machine rembobine ta mise, mais pas les jetons")
      if (Math.random() < 0.35) this.ctx.guide?.taquiner(tirer(REPLIQUES_MACHINES.perte))
    }
  }

  animer(dt, temps) {
    this.temps.update(temps)
    const tf = this.temps
    for (const effet of this.effets) effet(temps, tf)
    if (this.eclair.intensity > 0) this.eclair.intensity = Math.max(0, this.eclair.intensity - dt * 25)
    const p = this.ctx.player.position
    for (const { habillage, debout } of this.bornes) {
      habillage.animer(dt, temps, Math.hypot(p.x - debout.x, p.z - debout.z) < 1.6)
    }
  }

  dispose() {
    this.ctx.borne?.oublierTout()
    this.ctx.coffre?.oublier()
    this.ctx.distributeur?.oublier()
    for (const { habillage } of this.bornes) habillage.liberer()
    for (const i of this.instances) i.dispose()
    super.dispose()
  }
}

/** Fiches affichées quand on observe les personnages figés. */
const FICHES = {
  joueur: {
    categorie: "Figé à 23:59:59",
    titre: "Le gagnant éternel",
    texte:
      "Il a décroché le Grand Jackpot à la dernière seconde de la journée… et le temps s'est arrêté net. Depuis, ses billets flottent autour de lui sans jamais retomber.",
  },
  joueuse: {
    categorie: "Figée à 23:59:59",
    titre: "La joueuse patiente",
    texte: "Elle attend que les rouleaux s'arrêtent. Ils tournent depuis trois siècles, à la vitesse d'un escargot cosmique.",
  },
  "joueur-fort": {
    categorie: "Figé à 23:59:59",
    titre: "Le malchanceux",
    texte: "Il venait de perdre sa dernière mise. Quand le temps hoquette, on l'entend soupirer… puis le soupir rembobine.",
  },
  caissiere: {
    categorie: "Personnel du casino",
    titre: "La caissière du temps",
    texte:
      "Elle tape la même ligne sur son clavier depuis l'arrêt du temps. Si tu n'as plus de jetons, parle-lui : elle en glisse parfois entre deux secondes.",
  },
  vigile: {
    categorie: "Sécurité",
    titre: "Le vigile immobile",
    texte: "Il surveille l'entrée depuis 23:59:59. Rien ne lui échappe… sauf, peut-être, la minuit.",
  },
  showgirl: {
    categorie: "Spectacle",
    titre: "L'applaudissement suspendu",
    texte: "Ses mains ne se sont jamais rejointes. Le jour où elles le feront, le temps repartira peut-être.",
  },
}
