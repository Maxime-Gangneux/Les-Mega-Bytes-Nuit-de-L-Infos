import * as THREE from "three"

import { boiteDepuisObjet } from "../Collisions.js"
import { creerPortail } from "./elements.js"
import { instancierStatiques, PoseurGlb } from "./poseur-glb.js"
import { Room } from "./Room.js"
import { brancherEcran, DESSINS } from "./surveillance/ecrans.js"
import { creerTeleJeu, defi2Actif } from "./surveillance/tele-jeu.js"

const BUREAU = "models/surveillance/bureau.glb"

/** La salle va de x = -7 à 7 et de z = -6 à 6 (modules de mur de 2 m), 3 m sous plafond. */
const DEMI_LARGEUR = 7
const DEMI_PROFONDEUR = 6
const HAUTEUR = 3
const MODULE = 2
/** Face intérieure du mur d'écrans (nord). */
const Z_MUR_ECRANS = -DEMI_PROFONDEUR + 0.1

/**
 * Salle de surveillance : mur d'écrans, pupitres d'opérateurs, poste superviseur,
 * baie de serveurs, coin café et coin repos. Tous les objets viennent du pack
 * « VNB Low Poly Office Set 2 » (voir outils/export-surveillance.py).
 *
 * Les écrans affichent des contenus provisoires. Pour y brancher un vrai flux plus tard
 * (ex. le labyrinthe du Laser Game / Escape Game) : `salle.brancherFlux("principal", renderTarget.texture)`.
 * Identifiants : « principal », « mur-1 » à « mur-14 », « poste-1-1 »… « superviseur-… », « portable ».
 */
export default class Surveillance extends Room {
  static modeles = [BUREAU]

  constructor(ctx) {
    super(ctx)
    this.nom = "Salle de surveillance"
    /** @type {Map<string, ReturnType<typeof brancherEcran>>} */
    this.ecrans = new Map()
    this.materiauxLocaux = []
    /** @type {THREE.InstancedMesh[]} */
    this.instances = []
    /** Qualité basse : moins de lumières dynamiques (chacune coûte sur chaque pixel). */
    this.economie = !ctx.qualite.ombres
    this.frustum = new THREE.Frustum()
    this.matriceVue = new THREE.Matrix4()
    this.sphere = new THREE.Sphere()
    this.apparitions.depart = { position: new THREE.Vector3(0, 0, 3.4), orientation: Math.PI }
  }

  async construire() {
    this.pack = new PoseurGlb(this, BUREAU)
    this.#materiaux()
    this.ajouterCiel({ haut: "#04050d", horizon: "#121a35", bas: "#04050d", nebuleuseA: "#2b6cff", nebuleuseB: "#59d6ff", etoiles: 500 })
    this.#lumieres()
    this.#structure()
    this.#plafond()
    this.#murEcrans()
    this.#postesOperateurs()
    this.#posteSuperviseur()
    this.#baieServeurs()
    this.#coinCafe()
    this.#coinRepos()
    this.#rangements()
    this.#entree()
    // Dalles, roulettes, unités centrales… : un appel de dessin par modèle au lieu d'un par copie
    this.instances = instancierStatiques(this.racine, { exclure: this.bloqueursCamera })
  }

  /** Branche un vrai flux vidéo (texture) sur un écran, à la place de son contenu provisoire. */
  brancherFlux(id, texture) {
    const ecran = this.ecrans.get(id)
    if (!ecran) throw new Error(`Écran inconnu : ${id}`)
    ecran.brancherTexture(texture)
  }

  // ---------- Matériaux ----------

  #materiaux() {
    const scene = this.ctx.loader.cache.get(BUREAU).scene
    scene.traverse((o) => {
      if (!o.isMesh) return
      const m = o.material
      if (m.name === "Light") {
        m.emissive.set("#ffffff")
        m.emissiveIntensity = 2.4
      } else if (m.name === "Palette") {
        m.roughness = 0.75
        m.metalness = 0
      }
    })
    // Murs, sol et plafond : la palette du pack, assombrie pour une ambiance de salle de contrôle
    const palette = this.pack.source("Wall_Standard").material
    const teinte = (couleur, rugosite = 0.85) => {
      const m = palette.clone()
      m.color.set(couleur)
      m.roughness = rugosite
      this.materiauxLocaux.push(m)
      return m
    }
    this.matMurs = teinte("#5b6782")
    this.matSol = teinte("#3a4356", 0.6)
    this.matPlafond = teinte("#2b3142")
  }

  #lumieres() {
    this.ajouter(new THREE.HemisphereLight("#aebfe6", "#1b1f2a", 0.65))
    const points = [
      // [couleur, x, y, z, intensité, portée]
      ["#e3ecff", -2.6, 2.3, -2.4, 5, 7],
      ["#e3ecff", 2.6, 2.3, -2.4, 5, 7],
      ["#e3ecff", 0, 2.3, 1.2, 5, 7],
      ["#3f9dff", 0, 1.7, -4.5, 8, 7],
      ["#ffcf8a", -5.2, 2.2, 3.4, 4, 5],
      ["#3dff9a", 5.9, 1.4, -2.85, 2.5, 4, true],
      ["#e3ecff", -5.3, 2.3, -3.2, 4, 6, true],
    ]
    for (const [couleur, x, y, z, intensite, portee, secondaire] of points) {
      if (secondaire && this.economie) continue
      const l = new THREE.PointLight(couleur, intensite, portee, 1.5)
      l.position.set(x, y, z)
      this.ajouter(l)
    }
    // Un néon fatigué qui vacille de temps en temps
    this.neonFatigue = new THREE.PointLight("#e3ecff", 3, 5, 1.5)
    this.neonFatigue.position.set(4.5, 2.3, 3.4)
    this.ajouter(this.neonFatigue)
  }

  // ---------- Architecture ----------

  /** Sol en dalles, murs modulaires (porte au sud), colonnes d'angle. */
  #structure() {
    const { pack } = this
    for (let x = -DEMI_LARGEUR; x < DEMI_LARGEUR; x += MODULE) {
      for (let z = -DEMI_PROFONDEUR; z < DEMI_PROFONDEUR; z += MODULE) {
        const dalle = pack.poser("Floor", { x, z, centrer: false, materiau: this.matSol })
        dalle.traverse((o) => (o.castShadow = false))
      }
    }

    const murs = []
    const mur = (nom, x, z, rot) => murs.push(pack.poser(nom, { x, z, rot, centrer: false, materiau: this.matMurs }))
    for (let x = -DEMI_LARGEUR; x < DEMI_LARGEUR; x += MODULE) {
      mur("Wall_Standard", x, -DEMI_PROFONDEUR, 0)
      mur(x === -1 ? "Wall_Standard_Door" : "Wall_Standard", x, DEMI_PROFONDEUR, 0)
    }
    for (let z = -DEMI_PROFONDEUR; z < DEMI_PROFONDEUR; z += MODULE) {
      // Une rotation de ±90° fait partir le module vers -Z (ouest) ou +Z (est)
      mur("Wall_Standard", -DEMI_LARGEUR, z + MODULE, Math.PI / 2)
      mur("Wall_Standard", DEMI_LARGEUR, z, -Math.PI / 2)
    }
    for (const m of murs) m.traverse((o) => o.isMesh && this.bloqueursCamera.push(o))

    for (const x of [-DEMI_LARGEUR + 0.05, DEMI_LARGEUR - 0.05]) {
      for (const z of [-DEMI_PROFONDEUR + 0.05, DEMI_PROFONDEUR - 0.05]) {
        pack.poser("Wall_Standard_Column", { x, z, materiau: this.matMurs })
      }
    }

    const e = 0.5
    this.ajouterObstacle(0, -DEMI_PROFONDEUR, DEMI_LARGEUR * 2 + e, e)
    this.ajouterObstacle(0, DEMI_PROFONDEUR, DEMI_LARGEUR * 2 + e, e)
    this.ajouterObstacle(-DEMI_LARGEUR, 0, e, DEMI_PROFONDEUR * 2 + e)
    this.ajouterObstacle(DEMI_LARGEUR, 0, e, DEMI_PROFONDEUR * 2 + e)
  }

  /** Plafond (dalles retournées) et néons suspendus. */
  #plafond() {
    const { pack } = this
    for (let x = -DEMI_LARGEUR; x < DEMI_LARGEUR; x += MODULE) {
      for (let z = -DEMI_PROFONDEUR; z < DEMI_PROFONDEUR; z += MODULE) {
        // Retournée autour de X, la dalle couvre [z, z + 2] quand on la pose en z + 2
        const dalle = pack.poser("Floor", { x, y: HAUTEUR, z: z + MODULE, rotX: Math.PI, centrer: false, materiau: this.matPlafond })
        dalle.traverse((o) => (o.castShadow = false))
      }
    }
    const longueurTige = 0.58
    const neons = [
      [-2.6, -4.4],
      [2.6, -4.4],
      [-2.6, -2.4],
      [2.6, -2.4],
      [-2.6, 1.2],
      [2.6, 1.2],
      [4.5, 3.4],
      [-5.3, -3.2],
    ]
    for (const [x, z] of neons) {
      for (const dx of [-0.42, 0.42]) pack.poser("Ceiling_Lamp_1_B", { x: x + dx, y: HAUTEUR, z, centrer: false })
      pack.poser("Ceiling_Lamp_2", { x, y: HAUTEUR - longueurTige, z, centrer: false })
    }
    // Suspension chaleureuse au-dessus du coin repos
    pack.poser("Ceiling_Lamp_4", { x: -5.2, y: HAUTEUR, z: 3.4, centrer: false })
  }

  // ---------- Mur d'écrans ----------

  /**
   * Mur d'écrans au nord : un grand écran central (le futur flux du labyrinthe),
   * deux écrans au-dessus et deux colonnes de trois TV de chaque côté, posés sur une rangée de meubles.
   */
  #murEcrans() {
    const { pack } = this
    const zMeubles = Z_MUR_ECRANS + 0.39
    for (let i = 0; i < 7; i++) {
      pack.poser(i % 3 === 1 ? "Counter_3_C" : "Counter_3_B", { x: -3 + i, z: zMeubles })
    }
    this.ajouterObstacle(0, zMeubles, 7.1, 0.8)
    const dessus = 0.95
    const zEcrans = Z_MUR_ECRANS + 0.3
    const hTv = 0.64

    const principal = pack.poser("TV", { x: 0, y: dessus, z: zEcrans, echelle: 2 })
    const grand = this.#ecran("principal", principal, DESSINS.laser, {}, { resolution: 1024, frequence: 8 })

    const contenus = [
      [DESSINS.couloir, { titre: "CAM 01 · ENTRÉE", graine: 1 }],
      [DESSINS.couloir, { titre: "CAM 02 · COULOIR A", graine: 2, teinte: "#8fe3ff" }],
      [DESSINS.neige, { titre: "CAM 03 · SALLE DES MIROIRS" }],
      [DESSINS.couloir, { titre: "CAM 04 · CARREFOUR", graine: 4 }],
      [DESSINS.graphes, { titre: "CAPTEURS LASER", couleur: "#ff5a6e", graine: 2 }],
      [DESSINS.couloir, { titre: "CAM 05 · IMPASSE", graine: 5, teinte: "#8fe3ff" }],
      [DESSINS.couloir, { titre: "CAM 06 · SORTIE", graine: 6 }],
      [DESSINS.journal, { titre: "ALERTES", graine: 3 }],
      [DESSINS.couloir, { titre: "CAM 07 · TOUR", graine: 7, teinte: "#c9ff8f" }],
      [DESSINS.neige, { titre: "CAM 08 · HORS LIGNE" }],
      [DESSINS.couloir, { titre: "CAM 09 · ESCALIER", graine: 9 }],
      [DESSINS.graphes, { titre: "ÉNERGIE", couleur: "#9dff7a", graine: 5 }],
    ]
    let n = 0
    for (const x of [-2.5, -1.5, 1.5, 2.5]) {
      for (let rangee = 0; rangee < 3; rangee++) {
        const tv = pack.poser("TV", { x, y: dessus + rangee * hTv, z: zEcrans })
        const [dessin, options] = contenus[n++]
        this.#ecran(`mur-${n}`, tv, dessin, options)
      }
    }
    // Deux écrans au-dessus de l'écran principal
    const carte = pack.poser("TV", { x: -0.5, y: dessus + 2 * hTv, z: zEcrans })
    this.#ecran("mur-13", carte, DESSINS.carte, {})
    const journal = pack.poser("TV", { x: 0.5, y: dessus + 2 * hTv, z: zEcrans })
    this.#ecran("mur-14", journal, DESSINS.journal, { titre: "JOURNAL DES ACCÈS" })

    // Aérations au-dessus des meubles, de chaque côté du mur
    for (const x of [-5, 5]) pack.poser("Vent", { x, y: 2.1, z: Z_MUR_ECRANS + 0.03, materiau: this.matMurs })

    // La télé du fond est jouable : on s'installe devant, le Laser Game passe en plein écran.
    const habillage = creerTeleJeu(grand.mesh)
    this.ajouter(habillage.ecran)
    const tele = { habillage, debout: new THREE.Vector3(0, 0, zMeubles + 1.35), lacet: 0 }
    this.tele = tele
    this.ctx.borne?.enregistrer(tele)
    this.interactifs.push({
      position: new THREE.Vector3(0, 0, zMeubles + 0.9),
      rayon: 1.7,
      hauteur: 2.6,
      nom: "Laser Game",
      get texte() {
        return defi2Actif() ? "Laser Game · Jouer" : "Laser Game · Hors service"
      },
      action: () => {
        if (!defi2Actif()) {
          this.ctx.ui.toast("Télé hors service : active le défi 2 dans le panneau « Défis »", 3000)
          return
        }
        this.ctx.borne?.ouvrir(tele)
      },
    })
  }

  #ecran(id, modele, dessin, options, { resolution = 512, frequence = 2 } = {}) {
    const ecran = brancherEcran(modele, { dessin, options, resolution, frequence })
    this.ecrans.set(id, ecran)
    return ecran
  }

  // ---------- Pupitres ----------

  /**
   * Un poste de travail : bureau, écrans, clavier, souris, unité centrale et chaise.
   * @param {{ x: number, z: number, rot?: number, id: string, ecrans: [Function, object][], decor?: (g: THREE.Group, dessus: number) => void }} p
   */
  #poste({ x, z, rot = 0, id, ecrans, decor, bureau = "Desk" }) {
    const { pack } = this
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = rot
    this.ajouter(g)
    const meuble = pack.poser(bureau, { parent: g })
    g.updateMatrixWorld(true)
    const dessus = new THREE.Box3().setFromObject(meuble).max.y
    this.obstacles.push(boiteDepuisObjet(meuble, 0.02))

    const n = ecrans.length
    const largeur = n === 3 ? 0.46 : 0.42
    ecrans.forEach(([dessin, options], i) => {
      const k = i - (n - 1) / 2
      const moniteur = pack.poser("PC_Monitor", { parent: g, x: k * largeur, y: dessus, z: -0.14 + Math.abs(k) * 0.06, rot: -k * 0.32 })
      this.#ecran(`${id}-${i + 1}`, moniteur, dessin, options, { resolution: 320, frequence: 1 })
    })
    if (n) {
      pack.poser("PC_Keyboard", { parent: g, x: -0.05, y: dessus, z: 0.18 })
      pack.poser("PC_Mouse_Pad", { parent: g, x: 0.42, y: dessus, z: 0.17 })
      pack.poser("PC_Mouse", { parent: g, x: 0.42, y: dessus + 0.015, z: 0.17, rot: 0.15 })
      pack.poser("PC_Case", { parent: g, x: 0.52, z: -0.1 })
    }
    decor?.(g, dessus)
    this.#chaiseBureau(g, 0, 0.8, Math.PI + (Math.random() - 0.5) * 0.5)
    return { groupe: g, dessus }
  }

  /** Chaise de bureau assemblée : piètement, assise, accoudoirs et quatre roulettes. */
  #chaiseBureau(parent, x, z, rot) {
    const { pack } = this
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = rot
    parent.add(g)
    for (const nom of ["Chair_Base", "Chair_Body", "Chair_Body_Ac"]) pack.poser(nom, { parent: g, centrer: false })
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      pack.poser("Chair_Wheel", { parent: g, x: Math.sin(a) * 0.33, y: 0.056, z: Math.cos(a) * 0.33, rot: a, centrer: false })
    }
    g.updateMatrixWorld(true)
    const p = new THREE.Vector3()
    g.getWorldPosition(p)
    this.ajouterObstacle(p.x, p.z, 0.5, 0.5)
    return g
  }

  /** Première rangée : quatre opérateurs face au mur d'écrans, en léger arc de cercle. */
  #postesOperateurs() {
    const { pack } = this
    const z = -2.4
    const postes = [
      {
        x: -2.55,
        z: z + 0.3,
        rot: -0.22,
        ecrans: [
          [DESSINS.couloir, { titre: "CAM 01", graine: 11 }],
          [DESSINS.couloir, { titre: "CAM 02", graine: 12, teinte: "#8fe3ff" }],
        ],
        decor: (g, dessus) => {
          pack.poser("Sticky_Note", { parent: g, x: -0.62, y: dessus, z: 0.1, rot: 0.4 })
          pack.poser("Deco_2", { parent: g, x: -0.66, y: dessus, z: -0.2 })
        },
        info: "Caméras de l'entrée et des premiers couloirs du labyrinthe.",
      },
      {
        x: -0.82,
        z,
        rot: -0.05,
        ecrans: [
          [DESSINS.couloir, { titre: "CAM 03", graine: 13 }],
          [DESSINS.graphes, { titre: "CAPTEURS", couleur: "#ff5a6e", graine: 8 }],
          [DESSINS.couloir, { titre: "CAM 04", graine: 14 }],
        ],
        decor: (g, dessus) => pack.poser("Notepad", { parent: g, x: -0.55, y: dessus, z: 0.18, rot: -0.3 }),
        info: "Surveillance des capteurs laser et des caméras centrales.",
      },
      {
        x: 0.82,
        z,
        rot: 0.05,
        ecrans: [
          [DESSINS.journal, { titre: "ACCÈS", graine: 15 }],
          [DESSINS.carte, {}],
          [DESSINS.couloir, { titre: "CAM 05", graine: 16, teinte: "#c9ff8f" }],
        ],
        decor: (g, dessus) => pack.poser("Deco_4", { parent: g, x: 0.66, y: dessus, z: -0.22 }),
        info: "Contrôle des accès : portes, badges et plan de la station.",
      },
      {
        x: 2.55,
        z: z + 0.3,
        rot: 0.22,
        ecrans: [
          [DESSINS.neige, { titre: "CAM 06" }],
          [DESSINS.graphes, { titre: "RÉSEAU", graine: 9 }],
        ],
        decor: (g, dessus) => pack.poser("Book_Pile_2", { parent: g, x: 0.6, y: dessus, z: -0.15, rot: 0.3 }),
        info: "Réseau et caméras de la sortie. La caméra 6 ne répond plus depuis ce matin…",
      },
    ]
    postes.forEach((p, i) => {
      const { groupe } = this.#poste({ ...p, id: `poste-${i + 1}` })
      const devant = new THREE.Vector3(0, 0, 1.25).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.rot).add(groupe.position)
      this.interactifs.push({
        position: devant,
        rayon: 1.1,
        hauteur: 1.9,
        texte: "Consulter",
        action: () => this.ctx.ui.ouvrirInfo({ categorie: "Poste opérateur", titre: `Poste ${i + 1}`, texte: p.info }),
      })
    })
  }

  /** Deuxième rangée : le poste du superviseur, avec portable, lampe et donuts. */
  #posteSuperviseur() {
    const { pack } = this
    const z = 1.0
    const gauche = this.#poste({
      x: -0.79,
      z,
      id: "superviseur-gauche",
      ecrans: [],
      decor: (g, dessus) => {
        const base = pack.poser("Laptop_Base", { parent: g, x: -0.1, y: dessus, z: 0.02, rot: 0.15, centrer: false })
        const ecran = pack.poser("Laptop_Screen", { parent: base, y: 0.035, z: -0.15, rotX: -0.25, centrer: false })
        this.#ecran("portable", ecran, DESSINS.carte, { titre: "RONDE DU ROBOT" }, { resolution: 320, frequence: 1 })
        const lampe = pack.poser("Table_Lamp_1", { parent: g, x: -0.6, y: dessus, z: -0.2, centrer: false })
        pack.poser("Table_Lamp_1_Ac", { parent: lampe, y: 0.25, rot: Math.PI * 0.75, centrer: false })
        pack.poser("Notepad", { parent: g, x: 0.42, y: dessus, z: 0.12, rot: 0.2 })
        pack.poser("Book_Pile_1", { parent: g, x: 0.55, y: dessus, z: -0.2, rot: -0.2 })
      },
    })
    if (!this.economie) {
      const l = new THREE.PointLight("#ffd9a0", 2.5, 3, 1.6)
      l.position.set(gauche.groupe.position.x - 0.6, gauche.dessus + 0.35, z - 0.1)
      this.ajouter(l)
    }

    this.#poste({
      x: 0.79,
      z,
      id: "superviseur-droite",
      ecrans: [
        [DESSINS.couloir, { titre: "CAM 07", graine: 17 }],
        [DESSINS.journal, { titre: "ALERTES", graine: 18 }],
      ],
      decor: (g, dessus) => {
        pack.poser("Plate", { parent: g, x: -0.55, y: dessus, z: 0.15 })
        pack.poser("Simple_Donut", { parent: g, x: -0.6, y: dessus + 0.04, z: 0.12, rot: 0.4 })
        pack.poser("Simple_Donut_alt", { parent: g, x: -0.48, y: dessus + 0.04, z: 0.2, rot: -0.8 })
        pack.poser("Sticky_Note", { parent: g, x: 0.66, y: dessus, z: 0.12, rot: -0.3 })
      },
    })
    this.interactifs.push({
      position: new THREE.Vector3(0, 0, z + 1.3),
      rayon: 1.1,
      hauteur: 1.9,
      texte: "Consulter",
      nom: "Supervision",
      action: () =>
        this.ctx.ui.ouvrirInfo({
          categorie: "Poste superviseur",
          titre: "Supervision",
          texte: "D'ici, on suit toute la station : la ronde du robot, les alertes et… une assiette de donuts qui ne restera pas pleine longtemps.",
        }),
    })
  }

  // ---------- Équipements ----------

  /**
   * Hauteurs des étagères d'un meuble (surfaces horizontales trouvées en lançant des rayons vers le bas).
   * @returns {number[]} hauteurs triées du bas vers le haut
   */
  #etageres(meuble, centre) {
    meuble.updateMatrixWorld(true)
    const rayon = new THREE.Raycaster(new THREE.Vector3(centre.x, 4, centre.z), new THREE.Vector3(0, -1, 0))
    const hauteurs = []
    for (const touche of rayon.intersectObject(meuble, true)) {
      const y = touche.point.y
      if (touche.face && touche.face.normal.y > 0.5 && y > 0.05 && !hauteurs.some((h) => Math.abs(h - y) < 0.05)) hauteurs.push(y)
    }
    return hauteurs.sort((a, b) => a - b)
  }

  /** Baie de serveurs contre le mur est : étagères remplies d'unités centrales aux voyants clignotants. */
  #baieServeurs() {
    const { pack } = this
    const x = DEMI_LARGEUR - 0.1 - 0.16
    const voyants = []
    for (const z of [-4.3, -2.95, -1.6]) {
      const baie = pack.poser("Modern_Shelves_3", { x, z, rot: -Math.PI / 2, collision: true, marge: 0.05 })
      const niveaux = this.#etageres(baie, new THREE.Vector3(x, 0, z))
      // Le dessus de la baie (dernier niveau) reste libre
      for (let i = 0; i < niveaux.length - 1; i++) {
        const bas = niveaux[i]
        const haut = niveaux[i + 1]
        const echelle = Math.min(1, (haut - bas - 0.04) / 0.44)
        if (echelle < 0.45) continue
        for (const dz of [-0.42, -0.14, 0.14, 0.42]) {
          pack.poser("PC_Case", { x, y: bas, z: z + dz, rot: -Math.PI / 2, echelle })
          voyants.push(new THREE.Vector3(x - 0.19 * echelle - 0.01, bas + 0.36 * echelle, z + dz))
          voyants.push(new THREE.Vector3(x - 0.19 * echelle - 0.01, bas + 0.3 * echelle, z + dz))
        }
      }
    }
    // Voyants : un seul InstancedMesh, couleurs changées au hasard pour simuler l'activité
    const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.018, 0.03), new THREE.MeshBasicMaterial({ toneMapped: false }), voyants.length)
    const m = new THREE.Matrix4()
    voyants.forEach((p, i) => {
      leds.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))
      leds.setColorAt(i, new THREE.Color("#2bff88"))
    })
    this.ajouter(leds)
    this.leds = leds
    this.couleursLeds = [new THREE.Color("#2bff88").multiplyScalar(2.2), new THREE.Color("#0c3a20"), new THREE.Color("#ffb020").multiplyScalar(2)]
    this.prochainClignotement = 0

    pack.poser("Drawer_1", { x: DEMI_LARGEUR - 0.38, z: -0.5, rot: -Math.PI / 2, collision: true })
    pack.poser("Vent", { x: DEMI_LARGEUR - 0.13, y: 2.6, z: -2.95, rot: -Math.PI / 2, materiau: this.matMurs })

    this.interactifs.push({
      position: new THREE.Vector3(DEMI_LARGEUR - 1.4, 0, -2.95),
      rayon: 1.6,
      hauteur: 2.4,
      texte: "Observer",
      nom: "Baie de serveurs",
      action: () =>
        this.ctx.ui.ouvrirInfo({
          categorie: "Équipement",
          titre: "Baie de serveurs",
          texte: "Ces machines enregistrent toutes les caméras de la station. Elles serviront bientôt à diffuser le labyrinthe sur le mur d'écrans.",
        }),
    })
  }

  /** Coin café contre le mur ouest : comptoirs, donuts, livres et étagère. */
  #coinCafe() {
    const { pack } = this
    const x = -DEMI_LARGEUR + 0.1 + 0.4
    for (const z of [-3.6, -2.6]) pack.poser("Counter_1", { x, z, rot: Math.PI / 2, collision: true })
    const dessus = 0.95
    pack.poser("Plate", { x: x + 0.05, y: dessus, z: -3.75 })
    pack.poser("Simple_Donut", { x: x, y: dessus + 0.04, z: -3.8, rot: 1 })
    pack.poser("Simple_Donut_alt", { x: x + 0.1, y: dessus + 0.04, z: -3.68, rot: 2.2 })
    pack.poser("Simple_Donut", { x: x + 0.02, y: dessus + 0.04, z: -3.66, rot: -0.6 })
    pack.poser("Book_Pile_2_alt", { x, y: dessus, z: -2.4, rot: Math.PI / 2 + 0.2 })
    pack.poser("Deco", { x: x + 0.1, y: dessus, z: -2.95 })
    pack.poser("Deco_3", { x: x - 0.1, y: dessus, z: -3.05 })
    pack.poser("Painting_Small", { x: -DEMI_LARGEUR + 0.12, y: 1.75, z: -3.1, rot: Math.PI / 2 })
    pack.poser("Stool", { x: x + 0.9, z: -3.2, collision: true })

    const etagere = pack.poser("Modern_Shelves", { x: -DEMI_LARGEUR + 0.26, z: -5.0, rot: Math.PI / 2, collision: true })
    const niveaux = this.#etageres(etagere, new THREE.Vector3(-DEMI_LARGEUR + 0.26, 0, -5.0))
    const livres = ["Book_Pile_1", "Book_Pile_2", "Book_Pile_1_alt", "Book_Pile_2_alt"]
    niveaux.forEach((y, i) => {
      if (i === niveaux.length - 1 && y > 1.4) return
      pack.poser(livres[i % livres.length], { x: -DEMI_LARGEUR + 0.26, y, z: -5.0 + (i % 2 ? 0.25 : -0.25), rot: Math.PI / 2 + i })
    })

    this.interactifs.push({
      position: new THREE.Vector3(x + 0.9, 0, -3.7),
      rayon: 1.0,
      hauteur: 1.7,
      texte: "Prendre un donut",
      action: () => {
        this.ctx.ui.toast("Miam ! Le donut du surveillant… personne ne remarquera rien")
        this.ctx.reagir?.("content")
      },
    })
  }

  /** Coin repos au sud-ouest : canapé, fauteuil, table basse. */
  #coinRepos() {
    const { pack } = this
    pack.poser("Sofa_3", { x: -DEMI_LARGEUR + 0.6, z: 3.4, rot: Math.PI / 2, collision: true })
    pack.poser("Coffee_Table", { x: -5.15, z: 3.4, rot: Math.PI / 2, collision: true })
    pack.poser("Book_Pile_1_alt", { x: -5.15, y: 0.38, z: 3.1, rot: 0.6 })
    pack.poser("Simple_Donut_alt", { x: -5.1, y: 0.4, z: 3.7, rot: 1.3 })
    pack.poser("Sofa_2_Alt", { x: -5.2, z: 5.1, rot: Math.PI, collision: true })
    pack.poser("Painting", { x: -DEMI_LARGEUR + 0.12, y: 1.75, z: 3.4, rot: Math.PI / 2 })
  }

  /** Rangements au sud-est : armoires de classement, étagère, escabeau. */
  #rangements() {
    const { pack } = this
    for (const x of [3.9, 4.5, 5.1]) pack.poser("Drawer_1", { x, z: DEMI_PROFONDEUR - 0.1 - 0.26, rot: Math.PI, collision: true })
    const etagere = pack.poser("Shelves", { x: DEMI_LARGEUR - 0.24, z: 3.6, rot: -Math.PI / 2, collision: true })
    const niveaux = this.#etageres(etagere, new THREE.Vector3(DEMI_LARGEUR - 0.24, 0, 3.6))
    niveaux.slice(0, 3).forEach((y, i) => {
      pack.poser(i % 2 ? "Book_Pile_2" : "Book_Pile_1", { x: DEMI_LARGEUR - 0.24, y, z: 3.6 + (i - 1) * 0.2, rot: -Math.PI / 2 + i * 0.7 })
    })
    pack.poser("Ladder", { x: 5.6, z: 2.3, rot: -0.6, collision: true })
    pack.poser("Painting_Photo", { x: 1.9, y: 1.6, z: DEMI_PROFONDEUR - 0.12, rot: Math.PI })
    pack.poser("Painting_Photo", { x: 2.4, y: 1.5, z: DEMI_PROFONDEUR - 0.12, rot: Math.PI })
  }

  /** Porte au sud (fermée) et portail de retour vers le musée. */
  #entree() {
    const { pack } = this
    const z = DEMI_PROFONDEUR
    pack.poser("Door_Frame", { x: -0.531, z, centrer: false, materiau: this.matMurs })
    pack.poser("Door_2", { x: -0.505, z, centrer: false })
    pack.poser("Door_Handle_1", { x: 0.36, y: 1.0, z: z - 0.08, rot: Math.PI, centrer: false })

    const { objet, animer } = creerPortail({ texte: "Retour au Musée", couleur: "#ffd36e", lumiere: !this.economie })
    objet.position.set(0, 0, z - 1.1)
    objet.rotation.y = Math.PI
    objet.scale.setScalar(0.72)
    this.ajouter(objet)
    this.animations.push(animer)
    this.portails.push({ position: new THREE.Vector3(0, 0, z - 1.5), rayon: 0.9, vers: "musee", arrivee: "retourSurveillance" })
  }

  // ---------- Animation ----------

  animer(dt, temps) {
    // Les écrans hors champ ne sont pas redessinés (dessin canvas + envoi de texture = coûteux)
    const camera = this.ctx.camera
    this.matriceVue.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.matriceVue)
    for (const ecran of this.ecrans.values()) {
      if (!ecran.actif || temps < ecran.prochain) continue
      const { mesh } = ecran
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
      this.sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld)
      if (this.frustum.intersectsSphere(this.sphere)) ecran.update(temps)
    }

    if (temps > this.prochainClignotement) {
      this.prochainClignotement = temps + 0.12
      for (let k = 0; k < 6; k++) {
        const i = Math.floor(Math.random() * this.leds.count)
        const r = Math.random()
        this.leds.setColorAt(i, this.couleursLeds[r < 0.6 ? 0 : r < 0.92 ? 1 : 2])
      }
      this.leds.instanceColor.needsUpdate = true
    }

    // Le néon fatigué : quelques secondes de vacillement de temps en temps
    const cycle = temps % 9
    this.neonFatigue.intensity = cycle < 1.2 && Math.random() < 0.5 ? 0.4 : 3
  }

  dispose() {
    this.ctx.borne?.oublierTout()
    for (const m of this.materiauxLocaux) m.dispose()
    this.leds?.geometry.dispose()
    this.leds?.material.dispose()
    this.leds?.dispose()
    for (const i of this.instances) i.dispose()
    super.dispose()
  }
}
