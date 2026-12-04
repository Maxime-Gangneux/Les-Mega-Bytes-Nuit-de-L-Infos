import * as THREE from "three"

import { creerConeLumiere, creerPortail } from "./elements.js"
import { cheminQuotidien, exposerQuotidien, ficheQuotidien, libererQuotidien, MODELES_QUOTIDIEN, rayonQuotidien } from "./musee/quotidien.js"
import { peindrePanneau } from "./musee/panneaux.js"
import { creerAffiche, habillerToileDifferee } from "./musee/toiles.js"
import { figer } from "../Visibilite.js"
import { PoseurGlb } from "./poseur-glb.js"
import { Room } from "./Room.js"

/** Pack « MuseumAsset » (Vira Voloshyn) : architecture et mobilier, sur une grille de 2 m. */
const DECOR = "models/musee/decor.glb"

/** Le hall va de x = -14 à 14 et de z = -12 à 12 ; murs de 4 m. Les portails sont dans des alcôves. */
const DX = 14
const DZ = 12
const CASE = 2
const CENTRE_ANNEAU = new THREE.Vector3(0, 0, -1)
const RAYON_ANNEAU = 5.5
/** Hauteur du dessus des socles à deux étages (Pedestal2 + Pedestal1). */
const DESSUS_SOCLE = 0.42 + 0.74

/**
 * Rotonde chronologique : les sept reliques de 2026 (n° 01 à 07), puis les inventions de 2046
 * exposées au centre du musée (n° 08, 12, 14). Les n° 09, 10, 11 et 13 sont dans les niches et
 * sous cordon, le n° 15 (le satellite) flotte au centre.
 */
const ROTONDE = ["telephone", "gobelet", "sac", "carte", "bitcoin", "casque-vr", "drone", "gourde", "lunettes", "casque-neuronal"]

/**
 * Panneaux de l'exposition « Musée 2046 », dans les cadres du pack.
 * `mur` : n (nord), o (ouest), e (est), m (façade de la mezzanine). `panneau` : contenu peint (musee/panneaux.js).
 */
const TABLEAUX = [
  {
    cadre: "Picture1", mur: "o", le: -6.5, y: 2.05,
    panneau: { type: "collection", cle: "reliques", accroche: "Objets inspirés d'objets réels. Leurs récits sont fictifs." },
    titre: "Collection 01 · Les reliques de 2026", article: "la ",
    remarque: "La première collection : les objets de tous les jours, en 2026.",
    texte: "Sept objets de 2026 : le smartphone fissuré, le gobelet de café jetable, le sac plastique, le plan de ville papier, la pièce Bitcoin, le casque de réalité virtuelle et le drone caméra. Ils sont inspirés d'objets réels, mais leurs récits sont fictifs. Tu les trouveras au début de la rotonde.",
  },
  {
    cadre: "Picture2", mur: "o", le: 7, y: 2.05,
    panneau: { type: "frise" },
    titre: "Frise de 2026 à 2046", article: "la ",
    remarque: "Vingt ans d'histoire sur un seul mur !",
    texte: "En 2026, le smartphone, le gobelet et le sac plastique sont partout. Puis viennent les batteries réparables en 2038, les lunettes connectées en 2040, les bouteilles intelligentes dans les écoles en 2041, les stations de réparation robotisées en 2042, les cartes météo vivantes en 2043, et le programme de conservation des souvenirs en 2045. En 2046, le musée ouvre ses portes.",
  },
  {
    cadre: "Picture3", mur: "e", le: -6.5, y: 2.05,
    panneau: { type: "collection", cle: "inventions", accroche: "Des concepts de science-fiction, pas des prédictions certaines." },
    titre: "Collection 02 · Les inventions imaginées de 2046", article: "la ",
    remarque: "La deuxième collection : des inventions imaginées pour 2046.",
    texte: "Sept inventions imaginées : la bouteille intelligente, la batterie seconde vie, le robot réparateur, la graine de ville, les lunettes connectées, la carte météo vivante et le casque mémoire. Ce sont des concepts de science-fiction, pas des prédictions certaines. Cherche-les dans la rotonde, dans les niches du fond et sous les cordons.",
  },
  {
    cadre: "Picture5", mur: "e", le: 7, y: 1.85,
    panneau: {
      type: "texte",
      surtitre: "À propos de l'exposition",
      titre: "Le vrai, l'inventé et le possible",
      couleur: "#9dff7a",
      paragraphes: [
        "Les objets de 2026 sont inspirés d'objets réels. Leurs récits sont fictifs.",
        "Les objets de 2046 sont des concepts de science-fiction, pas des prédictions certaines.",
        "Les témoignages des archives audio sont reconstitués.",
      ],
    },
    titre: "À propos de l'exposition", article: "le panneau ",
    remarque: "Petit rappel important avant la visite !",
    texte: "Les objets de 2026 sont inspirés d'objets réels, mais leurs récits sont fictifs. Les objets de 2046 sont des concepts de science-fiction, pas des prédictions certaines. Et les témoignages des archives audio sont reconstitués.",
  },
  {
    cadre: "Picture7", mur: "n", le: -6.5, y: 1.85,
    panneau: { type: "collection", cle: "speciale", accroche: "Conservée pour rappeler une nouvelle responsabilité humaine." },
    titre: "Collection 03 · Une pièce spéciale", article: "la ",
    remarque: "Une seule pièce dans cette collection… et elle flotte !",
    texte: "Une seule pièce, mais quelle pièce : le satellite de première génération, qui flotte au centre de la rotonde. Il rappelle qu'il faut aussi protéger l'environnement spatial.",
  },
  {
    cadre: "Picture6", mur: "n", le: 6.5, y: 1.85,
    panneau: { type: "archives" },
    titre: "Archives sonores", article: "les ",
    remarque: "Tu veux entendre les gens de 2026 ? Suis-moi !",
    texte: "Chaque pièce du musée a son archive audio : le témoignage reconstitué d'une personne de son époque. Approche-toi d'un objet et demande-moi : je te lis son cartel, puis je te fais écouter l'archive.",
  },
  {
    cadre: "Picture4", mur: "m", le: -3, y: 1.25,
    panneau: { type: "slogan" },
    titre: "La devise du musée", article: "",
    remarque: "Hier était notre quotidien. Demain sera votre héritage.",
    texte: "« Hier était notre quotidien. Demain sera votre héritage. » C'est la devise du Musée 2046 : les objets ordinaires d'aujourd'hui seront les archives de demain.",
  },
]

/** Fiches des autres pièces exposées (vitrine des archives). */
const FICHES = {
  vitrine: {
    titre: "Registre des inventaires", article: "le ",
    categorie: "Archives du musée",
    remarque: "Le registre du musée ! Chaque objet y a son numéro, de 001 à 015.",
    texte: "Chaque pièce du Musée 2046 y est inscrite avec son numéro d'inventaire, son époque, son thème et son histoire : de N° 001, le smartphone fissuré, à N° 015, le satellite de première génération. Les pages de 2046 sont encore blanches… pour les objets d'aujourd'hui.",
  },
}

/** Les trois ailes : arche dans le mur, alcôve sombre, portail au fond. */
const AILES = [
  {
    vers: "casino", nom: "Casino", couleur: "#ff5a6e", arche: "Arch6", cote: "o", picto: "🎰",
    sousTitre: "Casino Chronos", texte: "Un casino spatial figé dans le temps à 23:59:59. Les machines attendent encore leurs joueurs… et le jackpot flotte dans les airs.",
  },
  {
    vers: "surveillance", nom: "Surveillance", couleur: "#59d6ff", arche: "Arch4", cote: "e", picto: "📹",
    sousTitre: "Salle de contrôle", texte: "La salle de surveillance de la station. Ses écrans gardent un œil sur tout… et bientôt sur le labyrinthe du Laser Game.",
  },
  {
    vers: "bonus", nom: "Merci", couleur: "#ffd36e", arche: "Arch8", cote: "n", picto: "✨",
    sousTitre: "Galerie des remerciements", texte: "Derrière cette arche, une galerie de portraits rend hommage aux six développeurs et aux quatre professeurs qui ont fait ce projet.",
  },
]

/** Mobilier Kenney Furniture Kit (CC0) : la verdure du musée. */
const MOBILIER = {
  plante: "models/kenney/pottedPlant.glb",
  petitePlante: "models/kenney/plantSmall1.glb",
  lampe: "models/kenney/lampRoundFloor.glb",
}

/** Orientation pour qu'un objet (face vers +Z) regarde le point (cx, cz). */
function regarder(x, z, cx, cz) {
  return Math.atan2(cx - x, cz - z)
}

export default class Museum extends Room {
  /**
   * Chargement bloquant : seulement le décor et le mobilier. Les 15 objets du quotidien sont chargés
   * en arrière-plan une fois le joueur arrivé, en commençant par ceux qu'il regarde.
   */
  static modeles = [DECOR, ...Object.values(MOBILIER)]

  constructor(ctx) {
    super(ctx)
    this.nom = "Musée des Étoiles"
    this.accueil = [
      "Salut ! Bienvenue au Musée des Étoiles. Moi, c'est Bip, et ce soir je suis ton guide.",
      "Ce soir, le musée présente « Musée 2046 » : les archives de notre civilisation, des reliques de 2026 aux inventions de 2046.",
      "Approche-toi d'un objet et appuie sur E : je te lis son cartel, et je te fais écouter le témoignage de quelqu'un de son époque.",
      "Au fond des grandes arches, les portails mènent au casino, à la salle de surveillance et à la galerie des remerciements. Suis les tapis rouges !",
    ]
    this.retour = "Nous revoilà au musée ! Il reste peut-être des archives à découvrir."
    this.astuces = [
      "Fais le tour de la rotonde dans l'ordre : on part de 2026… et on arrive en 2046.",
      "Hier était notre quotidien. Demain sera votre héritage. C'est la devise du musée !",
      "Chaque objet a son archive audio : le témoignage de quelqu'un qui l'a connu.",
      "Les tapis rouges mènent aux arches : rouge pour le casino, bleu pour la surveillance, doré pour la galerie des remerciements !",
      "Les panneaux sur les murs présentent les trois collections. Approche-toi, je te les lis !",
      "La galerie du haut est fermée pour restauration. Dommage, la vue y est magnifique.",
      "Si tu veux changer la sensibilité ou le son, appuie sur Échap.",
    ]
    this.apparitions = {
      depart: { position: new THREE.Vector3(0, 0, 6.8), orientation: Math.PI },
      retourCasino: { position: new THREE.Vector3(-11.2, 0, 0), orientation: Math.PI / 2 },
      retourSurveillance: { position: new THREE.Vector3(11.2, 0, 0), orientation: -Math.PI / 2 },
      retourBonus: { position: new THREE.Vector3(0, 0, -9.4), orientation: 0 },
    }
    this.instancesLocales = []
    /** Objets du quotidien en attente de chargement : { id, support } */
    this.objetsDifferes = []
    /** Objets de la racine à ne pas figer ni cacher automatiquement (animés, gérés à part). */
    this.dynamiques = new Set()
    /** Options de visibilité particulières par objet (sinon : réglages par défaut du décor). */
    this.optionsVisibilite = new Map()
    this.chargementLance = false
  }

  async construire() {
    this.pack = new PoseurGlb(this, DECOR)
    this.ajouterCiel({ haut: "#1b1045", horizon: "#6c43b8", bas: "#1a0d35" })
    this.ajouterEclairage({ ciel: "#f3e6ff", sol: "#6a4a3a", intensiteAmbiante: 0.95, intensiteSoleil: 1.6, taille: 19 })
    this.#ile()
    this.#sols()
    this.#murs()
    this.#ailes()
    this.#rotonde()
    this.#tableaux()
    this.#niches()
    this.#piecesSousCordon()
    this.#accueil()
    this.#bibliotheque()
    this.#mezzanine()
    this.#verdure()
    this.#optimiserDecor()
  }

  // ---------- Affichage selon le regard ----------

  /**
   * Décor statique : matrices figées, objets cachés hors du champ de vision (avec une marge pour
   * leurs ombres) et ombres coupées au loin.
   */
  #optimiserDecor() {
    this.racine.updateMatrixWorld(true)
    for (const objet of [...this.racine.children]) {
      if (this.dynamiques.has(objet) || objet.isLight || objet === this.ciel) continue
      figer(objet)
      if (objet.isInstancedMesh) continue // dallages : un seul appel de dessin chacun, toujours utiles
      this.visibilite.enregistrer(objet, { ombresJusqua: 16, ...this.optionsVisibilite.get(objet) })
    }
    this.optionsVisibilite.clear()
  }

  /**
   * Socle vide d'un objet du quotidien : le modèle y sera inséré à son arrivée.
   * @returns {THREE.Group}
   */
  #exposer(id) {
    const support = new THREE.Group()
    support.name = `quotidien-${id}`
    this.ajouter(support)
    this.dynamiques.add(support)
    this.objetsDifferes.push({ id, support })
    return support
  }

  /** Appelée à chaque image (Room.update). */
  animer() {
    if (!this.chargementLance) {
      // 1re image : la caméra est en place, on peut prioriser selon ce que voit le joueur
      this.chargementLance = true
      for (const { id, support } of this.objetsDifferes) {
        this.visibilite.enregistrer(support, { rayon: rayonQuotidien(id), marge: 1.5, statique: true })
      }
      this.#chargerEnArrierePlan()
    }
  }

  /** Priorité d'un support : sa distance, très pénalisée s'il est hors du champ de vision. */
  #priorite(support) {
    const p = support.getWorldPosition(new THREE.Vector3())
    return this.visibilite.distance(p) + (this.visibilite.dansChamp(p, 1.5) ? 0 : 40)
  }

  /** Trois téléchargements à la fois, toujours le plus prioritaire d'abord. */
  async #chargerEnArrierePlan() {
    const file = [...this.objetsDifferes]
    const ouvrier = async () => {
      while (file.length && !this.detruite) {
        file.sort((a, b) => this.#priorite(a.support) - this.#priorite(b.support))
        const { id, support } = file.shift()
        try {
          await this.ctx.loader.chargerTout([cheminQuotidien(id)])
        } catch (erreur) {
          console.warn(`Modèle du quotidien non chargé : ${id}`, erreur)
          continue
        }
        if (this.detruite) return
        // Insertion étalée (une par image), la plus proche d'abord
        this.visibilite.differer(() => this.#inserer(id, support), () => this.#priorite(support))
      }
    }
    await Promise.all([ouvrier(), ouvrier(), ouvrier()])
  }

  /** Place le modèle chargé sur son socle, avec une petite apparition en douceur. */
  async #inserer(id, support) {
    if (this.detruite) return
    const { objet, animer } = exposerQuotidien(id, this.ctx.loader)
    // Shaders compilés avant l'affichage : pas de saccade à l'apparition
    try {
      await this.ctx.renderer.compileAsync(objet, this.ctx.camera, this.ctx.scene)
    } catch {
      /* compilation à la volée au premier rendu */
    }
    if (this.detruite) return
    support.scale.setScalar(0.001)
    support.add(objet)
    let t = 0
    let apparu = false
    this.animerSiVisible(support, (dt, temps) => {
      if (!apparu) {
        t = Math.min(1, t + dt / 0.45)
        const k = 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) // léger rebond
        support.scale.setScalar(Math.max(0.001, k))
        if (t >= 1) {
          support.scale.setScalar(1)
          apparu = true
        }
      }
      animer(dt, temps)
    })
  }

  // ---------- Outils ----------

  /** Pose un objet du pack : raccourci de PoseurGlb.poser. */
  poser(nom, x, z, options = {}) {
    return this.pack.poser(nom, { x, z, ...options })
  }

  /** Interaction avec une fiche présentée par Bip (comptée dans « ce qu'il reste à voir » si `nom`). */
  #fiche(position, fiche, { rayon = 2.2, hauteur = 2, texte = "Demander à Bip", compte = true } = {}) {
    this.interactifs.push({
      position,
      rayon,
      hauteur,
      texte,
      nom: compte ? fiche.titre : undefined,
      article: fiche.article,
      remarque: compte ? fiche.remarque : undefined,
      action: () => {
        this.ctx.ui.ouvrirInfo(fiche)
        this.ctx.reagir?.("content")
      },
    })
  }

  /** Dallage instancié : une seule géométrie par type de dalle. */
  #dalles(nom, cases, y = 0) {
    if (!cases.length) return
    const source = this.pack.source(nom)
    const dalles = new THREE.InstancedMesh(source.geometry, source.material, cases.length)
    const m = new THREE.Matrix4()
    cases.forEach(([x, z], i) => dalles.setMatrixAt(i, m.makeTranslation(x, y, z)))
    dalles.receiveShadow = true
    dalles.userData.partage = true
    this.ajouter(dalles)
    this.instancesLocales.push(dalles)
  }

  // ---------- Architecture ----------

  /** Rocher sous le musée : le bâtiment flotte dans le ciel. */
  #ile() {
    const geo = new THREE.CylinderGeometry(25, 6, 12, 12, 3)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      if (y < 5.9) {
        pos.setX(i, pos.getX(i) * (0.9 + Math.random() * 0.2))
        pos.setZ(i, pos.getZ(i) * (0.9 + Math.random() * 0.2))
        pos.setY(i, y + (Math.random() - 0.5) * 1.2)
      }
    }
    geo.computeVertexNormals()
    const rocher = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#8a6a8f", roughness: 1, flatShading: true }))
    rocher.position.y = -6.25
    this.ajouter(rocher)
    const herbe = new THREE.Mesh(
      new THREE.CylinderGeometry(25.2, 25.2, 0.3, 12),
      new THREE.MeshStandardMaterial({ color: "#8fd0a0", roughness: 0.9, flatShading: true }),
    )
    herbe.position.y = -0.37
    herbe.receiveShadow = true
    this.ajouter(herbe)
  }

  /** Sols : rotonde à carreaux, tapis rouges vers les ailes, dallage clair, alcôves sombres. */
  #sols() {
    const types = { Floor1: [], Floor3: [], Floor6: [], Floor7: [] }
    for (let x = -DX + 1; x < DX; x += CASE) {
      for (let z = -DZ + 1; z < DZ; z += CASE) {
        const rotonde = Math.hypot(x - CENTRE_ANNEAU.x, z - CENTRE_ANNEAU.z) < 7
        const tapis = (Math.abs(z) <= 1 && Math.abs(x) >= 7) || (Math.abs(x) <= 1 && (z <= -7 || (z >= 7 && z < 10)))
        types[rotonde ? "Floor1" : tapis ? "Floor3" : "Floor6"].push([x, z])
      }
    }
    // Alcôves des portails (4 m × 4 m derrière chaque arche)
    for (const a of [-1, 1]) {
      for (const b of [1, 3]) {
        types.Floor7.push([-DX - b, a], [DX + b, a], [a, -DZ - b])
      }
    }
    for (const [nom, cases] of Object.entries(types)) this.#dalles(nom, cases)
  }

  /** Murs moulurés du hall, angles, et ouvertures des trois arches. */
  #murs() {
    const mur = (nom, x, z, rot) => this.poser(nom, x, z, { rot, centrer: false })
    for (let x = -DX + 3; x <= DX - 3; x += CASE) {
      if (Math.abs(x) !== 1) mur("WallBig2", x, -DZ + 1, 0)
      mur("WallBig2", x, DZ - 1, Math.PI)
    }
    for (let z = -DZ + 3; z <= DZ - 3; z += CASE) {
      if (Math.abs(z) !== 1) {
        mur("WallBig2", -DX + 1, z, Math.PI / 2)
        mur("WallBig2", DX - 1, z, -Math.PI / 2)
      }
    }
    mur("WallBigCorner2", -DX + 1, -DZ + 1, 0)
    mur("WallBigCorner2", DX - 1, -DZ + 1, -Math.PI / 2)
    mur("WallBigCorner2", DX - 1, DZ - 1, Math.PI)
    mur("WallBigCorner2", -DX + 1, DZ - 1, Math.PI / 2)

    const e = 0.6
    this.ajouterObstacle(-8, -DZ, 12.5, e)
    this.ajouterObstacle(8, -DZ, 12.5, e)
    this.ajouterObstacle(0, DZ, DX * 2 + e, e)
    for (const s of [-1, 1]) {
      this.ajouterObstacle(s * DX, -7, e, 10.5)
      this.ajouterObstacle(s * DX, 7, e, 10.5)
    }
  }

  /**
   * Les trois ailes : une grande arche dans le mur, encadrée de colonnes, un panneau qui annonce
   * la salle, puis une alcôve sombre au fond de laquelle brille le portail.
   */
  #ailes() {
    for (const aile of AILES) {
      // Repère local de l'aile : `ax` vers l'extérieur du hall, `lat` le long du mur
      const ax = aile.cote === "o" ? new THREE.Vector3(-1, 0, 0) : aile.cote === "e" ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1)
      const lat = new THREE.Vector3(ax.z, 0, -ax.x)
      const bord = aile.cote === "n" ? DZ : DX
      const point = (dehors, cote) => ax.clone().multiplyScalar(dehors).addScaledVector(lat, cote)
      // Rotation qui tourne la face +Z d'un objet vers le hall (et le bord -Z d'un module de mur vers l'extérieur)
      const versHall = Math.atan2(-ax.x, -ax.z)
      // Idem vers le côté `s` de l'alcôve (pour ses murs latéraux)
      const versCote = (s) => Math.atan2(-s * lat.x, -s * lat.z)

      // Arche dans l'ouverture du mur (elle s'étend le long de son axe X local)
      const centre = point(bord, 0)
      this.poser(aile.arche, centre.x, centre.z, { rot: aile.cote === "n" ? 0 : Math.PI / 2 })

      // Colonnes de part et d'autre, côté hall
      for (const s of [-1, 1]) {
        const c = point(bord - 0.7, s * 2.6)
        this.poser("Column1", c.x, c.z, { collision: true })
      }

      // Alcôve : murs sombres et portail
      const murAlcove = (dehors, cote, rot) => {
        const p = point(dehors, cote)
        this.poser("WallBigOuter", p.x, p.z, { rot, centrer: false })
      }
      for (const s of [-1, 1]) {
        murAlcove(bord + 3, s, versHall) // fond
        for (const d of [1, 3]) murAlcove(bord + d, s, versCote(s)) // côtés
      }
      const fond = point(bord + 4, 0)
      const cote1 = point(bord + 2, 2)
      const cote2 = point(bord + 2, -2)
      const horizontal = aile.cote === "n"
      this.ajouterObstacle(fond.x, fond.z, horizontal ? 4.4 : 0.5, horizontal ? 0.5 : 4.4)
      this.ajouterObstacle(cote1.x, cote1.z, horizontal ? 0.5 : 4.4, horizontal ? 4.4 : 0.5)
      this.ajouterObstacle(cote2.x, cote2.z, horizontal ? 0.5 : 4.4, horizontal ? 4.4 : 0.5)

      const { objet, animer } = creerPortail({ texte: aile.nom, couleur: aile.couleur, panneau: false })
      const p = point(bord + 2.4, 0)
      objet.position.copy(p)
      objet.rotation.y = versHall
      this.ajouter(objet)
      this.dynamiques.add(objet) // contient une lumière : jamais caché, mais animé seulement s'il est dans le champ
      this.animations.push((dt, temps) => {
        if (this.visibilite.dansChamp(p, 2.5)) animer(dt, temps)
      })
      const entree = point(bord + 1.9, 0)
      this.portails.push({ position: entree, rayon: 1.1, vers: aile.vers, nom: aile.nom })

      // Rampe de spots au-dessus du portail
      const rampe = point(bord + 3.74, 0)
      this.poser("LightWallBig", rampe.x, rampe.z, { y: 3.9, rot: versHall, centrer: false })

      // Panneau qui annonce l'aile, à côté de l'arche (vu de face, l'arche est sur sa gauche)
      const pos = point(bord - 2.1, aile.cote === "n" ? -2.4 : -3.9)
      const panneau = this.poser("ExhibitPanel", pos.x, pos.z, { rot: regarder(pos.x, pos.z, CENTRE_ANNEAU.x, CENTRE_ANNEAU.z), collision: true })
      const affiche = creerAffiche({ titre: aile.nom.toUpperCase(), sousTitre: aile.sousTitre, couleur: aile.couleur, picto: aile.picto, fleche: "←" })
      affiche.position.set(0, 0.92, 0.105)
      panneau.add(affiche)
      this.interactifs.push({
        position: pos.clone(),
        rayon: 1.8,
        hauteur: 1.9,
        texte: "Lire le panneau",
        action: () => this.ctx.ui.ouvrirInfo({ categorie: "Aile du musée", titre: aile.sousTitre, texte: aile.texte }),
      })
    }
  }

  /** Rotonde centrale : dix pièces dans l'ordre chronologique, le satellite au milieu. */
  #rotonde() {
    // Cœur : dalle de pierre et cordon
    const { x: cx, z: cz } = CENTRE_ANNEAU
    this.poser("Pedestal2", cx, cz)
    this.poser("StoneSlab", cx, cz, { y: 0.42 })
    this.poser("RopeBarrierFull", cx, cz, { echelle: 1.35 })
    this.ajouterObstacle(cx, cz, 2.8, 2.8)
    // Au centre, le satellite flotte au-dessus de la dalle
    const satellite = this.#exposer("satellite")
    satellite.position.set(cx, 2.7, cz)
    this.#fiche(new THREE.Vector3(cx, 0, cz), ficheQuotidien("satellite"), { rayon: 3.1, hauteur: 2.4 })

    // Colonnes autour de la rotonde
    for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
      const x = cx + Math.cos(a) * 8.4
      const z = cz + Math.sin(a) * 8.4
      this.poser("Column", x, z, { collision: true })
    }

    // Banc face au satellite
    this.poser("Bench1", cx, cz + 3.6, { rot: Math.PI, collision: true })

    const spotsReels = this.ctx.qualite.spotsReels
    ROTONDE.forEach((id, i) => {
      const angle = (i * Math.PI * 2) / ROTONDE.length
      const x = cx + Math.cos(angle) * RAYON_ANNEAU
      const z = cz + Math.sin(angle) * RAYON_ANNEAU
      this.poser("Pedestal2", x, z)
      this.poser("Pedestal1", x, z, { y: 0.42, rot: angle })
      this.ajouterObstacle(x, z, 1.6, 1.6)

      const support = this.#exposer(id)
      support.position.set(x, DESSUS_SOCLE, z)
      support.lookAt(cx, DESSUS_SOCLE, cz)
      support.rotateY(Math.PI)
      const fiche = ficheQuotidien(id)

      const cone = creerConeLumiere({ hauteur: 4.4, rayon: 1.15, opacite: 0.07 })
      cone.position.set(x, 5.2, z)
      this.ajouter(cone)
      if (spotsReels) {
        const spot = new THREE.SpotLight("#fff1d6", 12, 7, 0.5, 0.6, 1.5)
        spot.position.set(x, 5, z)
        spot.target.position.set(x, DESSUS_SOCLE, z)
        this.ajouter(spot, spot.target)
      }
      this.#fiche(new THREE.Vector3(x, 0, z), fiche, { rayon: 1.9, hauteur: 2.4 })
    })
  }

  /** Cadres du pack : les panneaux de l'exposition « Musée 2046 », avec leur rampe de spots. */
  #tableaux() {
    const murs = {
      // [position du tableau, rotation] selon le mur et la coordonnée le long du mur
      n: (le) => [new THREE.Vector3(le, 0, -DZ + 0.27), 0],
      o: (le) => [new THREE.Vector3(-DX + 0.27, 0, le), Math.PI / 2],
      e: (le) => [new THREE.Vector3(DX - 0.27, 0, le), -Math.PI / 2],
      m: (le) => [new THREE.Vector3(le, 0, 9.74), Math.PI],
    }
    TABLEAUX.forEach((t) => {
      const [p, rot] = murs[t.mur](t.le)
      this.poser(t.cadre, p.x, p.z, { y: t.y, rot, centrer: false })
      const toile = this.poser(`${t.cadre}Image`, p.x, p.z, { y: t.y, rot, centrer: false })
      // Le panneau n'est peint (canvas 1024 px) qu'à sa première apparition à l'écran
      const peindreToile = habillerToileDifferee(toile, (ratio) => peindrePanneau(t.panneau, ratio))
      this.optionsVisibilite.set(toile, {
        premiereFois: () => this.visibilite.differer(peindreToile, () => this.visibilite.distance(p)),
      })
      if (t.mur !== "m") this.poser("LightWallSmall", p.x, p.z, { y: 3.85, rot, centrer: false })
      const devant = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot))
      this.#fiche(p.clone().addScaledVector(devant, 0.4), { ...t, categorie: "Musée 2046" }, { rayon: 3, hauteur: t.y, texte: "Lire le panneau" })
    })

    // Bancs face aux grands panneaux des murs ouest et est, avec une barrière basse
    for (const s of [-1, 1]) {
      const x = s * (DX - 2.6)
      this.poser("Bench", x, -6.5, { rot: s < 0 ? -Math.PI / 2 : Math.PI / 2, collision: true })
      for (const dz of [-0.6, 0.6]) this.poser("Barrier", s * (DX - 1.05), -6.5 + dz, { rot: Math.PI / 2 })
      this.ajouterObstacle(s * (DX - 1.05), -6.5, 0.3, 2.4)
      this.interactifs.push({
        position: new THREE.Vector3(x, 0, -6.5),
        rayon: 1.3,
        hauteur: 1.2,
        texte: "S'asseoir",
        action: () => {
          this.ctx.ui.toast("Tu t'assois un instant. Bip se pose sur le dossier du banc…")
          this.ctx.reagir?.("content")
        },
      })
    }
  }

  /** Deux niches à colonnes dans le mur nord, chacune abritant une sculpture. */
  #niches() {
    const niches = [
      ["Arch3", -10.5, "robot-reparateur"],
      ["Arch5", 10.5, "serre"],
    ]
    for (const [arche, x, id] of niches) {
      this.poser(arche, x, -DZ)
      // Les deux piliers de l'arche (l'ouverture fait 1,44 m)
      for (const s of [-1, 1]) this.ajouterObstacle(x + s * 1.38, -DZ + 0.6, 1.4, 1.2)
      this.poser("Pedestal", x, -DZ + 0.75)
      this.#exposer(id).position.set(x, 0.79, -DZ + 0.75)
      const fiche = ficheQuotidien(id)
      this.ajouterObstacle(x, -DZ + 0.75, 0.7, 0.7)
      const cone = creerConeLumiere({ hauteur: 3, rayon: 0.6, opacite: 0.09 })
      cone.position.set(x, 3.0, -DZ + 0.75)
      this.ajouter(cone)
      this.#fiche(new THREE.Vector3(x, 0, -DZ + 1.2), fiche, { rayon: 2.4, hauteur: 2.4 })
    }
  }

  /** Écran du climat et caisse « Seconde vie », de part et d'autre de l'aile mystère, protégés par des cordons. */
  #piecesSousCordon() {
    const z = -9.6
    for (const [x, id] of [
      [-4.4, "ecran-climat"],
      [4.4, "caisse"],
    ]) {
      this.poser("Pedestal2", x, z)
      this.poser("RopeBarrierFull", x, z, { echelle: 1.1 })
      this.ajouterObstacle(x, z, 2.3, 2.3)
      this.#exposer(id).position.set(x, 0.42, z) // face avant vers le centre du musée (+Z)
      const fiche = ficheQuotidien(id)
      this.#fiche(new THREE.Vector3(x, 0, z), fiche, { rayon: 2.6, hauteur: 2 })
    }

    for (const x of [-4.4, 4.4]) {
      const cone = creerConeLumiere({ hauteur: 4.4, rayon: 1.2, opacite: 0.07 })
      cone.position.set(x, 5, z)
      this.ajouter(cone)
    }
  }

  /** Accueil et billetterie au sud-ouest. */
  #accueil() {
    const x = -DX + 3.2
    const rot = Math.PI / 2
    this.poser("InfoDeskBig", x, 6.2, { rot })
    this.poser("InfoDeskSmall", x, 6.82, { rot })
    this.poser("CashierDesk", x, 7.58, { rot })
    this.ajouterObstacle(x, 6.9, 0.7, 2.4)
    this.poser("Chair", x - 0.9, 6.4, { rot })
    this.poser("Chair1", x - 0.9, 7.6, { rot: rot + 0.4 })
    this.poser("Book1", x - 0.05, 6.2, { y: 0.79, rot: 0.3 })
    this.poser("BookWithBookStand", x, 7.4, { y: 0.9, rot })

    // Plan du musée, à côté de l'entrée
    const plan = this.poser("ExhibitPanel2_001", 2.8, 8.4, { rot: regarder(2.8, 8.4, CENTRE_ANNEAU.x, CENTRE_ANNEAU.z), collision: true })
    const affiche = creerAffiche({
      titre: "PLAN",
      sousTitre: "Musée des Étoiles",
      largeur: 1.0,
      hauteur: 1.1,
      lignes: [
        { texte: "← Casino Chronos", couleur: "#ff8a9a" },
        { texte: "→ Salle de surveillance", couleur: "#8fe3ff" },
        { texte: "↑ Galerie des remerciements", couleur: "#ffd36e" },
        { texte: "● Rotonde 2026 → 2046", couleur: "#ffd36e" },
      ],
    })
    affiche.position.set(0, 0.95, 0.035)
    plan.add(affiche)
    this.interactifs.push({
      position: new THREE.Vector3(2.8, 0, 8.4),
      rayon: 1.7,
      hauteur: 1.9,
      texte: "Lire le plan",
      action: () =>
        this.ctx.ui.ouvrirInfo({
          categorie: "Plan du musée",
          titre: "Où aller ?",
          texte: "Au centre, la rotonde : les reliques de 2026, puis les inventions de 2046, avec le satellite qui flotte au milieu. Au fond, dans les niches et sous les cordons, d'autres inventions de 2046. À gauche, l'arche rouge du Casino. À droite, l'arche bleue de la Surveillance. Tout au fond, l'arche dorée de la galerie des remerciements.",
        }),
    })

    let jetonsDonnes = false
    this.interactifs.push({
      position: new THREE.Vector3(x + 0.9, 0, 6.9),
      rayon: 1.6,
      hauteur: 1.6,
      texte: "Parler à l'accueil",
      action: () => {
        const { sauvegarde, ui } = this.ctx
        if (!jetonsDonnes && sauvegarde.jetons < 30) {
          jetonsDonnes = true
          sauvegarde.jetons += 30
          ui.toast("Le guichet t'offre 30 jetons pour le casino. Bonne chance !")
          this.ctx.reagir?.("content")
          return
        }
        ui.ouvrirInfo({
          categorie: "Accueil",
          titre: "Billetterie du musée",
          texte: "L'entrée est gratuite pour les robots et leurs amis. Si tu n'as plus de jetons pour le casino, repasse nous voir !",
        })
      },
    })
  }

  /** Salle des archives au sud-est : tables, chaises, livres et vitrines du registre des inventaires. */
  #bibliotheque() {
    const x = DX - 3.4
    this.poser("Table2", x, 5.4, { rot: -Math.PI / 2, collision: true })
    this.poser("Table3", x, 7.6, { rot: -Math.PI / 2, collision: true })
    this.poser("Book", x + 0.05, 5.3, { y: 0.65, rot: 0.4 })
    this.poser("Book1", x - 0.1, 5.6, { y: 0.69, rot: -0.3 })
    this.poser("BookWithBookStand", x, 7.6, { y: 0.73, rot: -Math.PI / 2 })
    for (const [z, nom, r] of [
      [4.7, "Chair", 0.2],
      [6.1, "Chair1", -0.3],
      [8.3, "Chair", 0.1],
    ]) this.poser(nom, x - 0.85, z, { rot: Math.PI / 2 + r })

    // Vitrines contre le mur
    for (const z of [4.4, 8.6]) {
      this.poser("Table1", DX - 0.95, z, { rot: -Math.PI / 2, collision: true })
      this.poser("Book", DX - 0.95, z, { y: 0.62, rot: z })
    }
    this.poser("Table", DX - 4.6, 9.6, { rot: Math.PI, collision: true })
    this.poser("GlassBox", DX - 4.6, 9.6, { y: 0.58 })
    this.poser("Book1", DX - 4.6, 9.6, { y: 0.6, rot: 1.2 })
    this.#fiche(new THREE.Vector3(DX - 1.4, 0, 6.5), FICHES.vitrine, { rayon: 2.6, hauteur: 1.4 })

    // Affiche des archives sur un panneau d'exposition
    const panneau = this.poser("ExhibitPanel2", x - 2.2, 3.6, { rot: -Math.PI / 2 - 0.5, collision: true })
    const archives = creerAffiche({
      titre: "ARCHIVES",
      sousTitre: "du Musée 2046",
      couleur: "#c9a6ff",
      largeur: 0.9,
      hauteur: 1.1,
      lignes: [
        { texte: "● 001–007  Reliques de 2026", couleur: "#ffb45a" },
        { texte: "● 008–014  Inventions de 2046", couleur: "#5ee6ff" },
        { texte: "● 015  Pièce spéciale", couleur: "#c9a6ff" },
        { texte: "Registre · archives sonores", couleur: "#e8defa" },
      ],
    })
    archives.position.set(0, 0.95, 0.035)
    panneau.add(archives)
    this.interactifs.push({
      position: new THREE.Vector3(x, 0, 6.5),
      rayon: 1.6,
      hauteur: 1.3,
      texte: "Feuilleter un livre",
      action: () => {
        const titres = ["« 2026 : une journée ordinaire »", "« Réparer plutôt que jeter »", "« Petite histoire du sac plastique »", "« Villes vertes, mode d'emploi »", "« Le ciel encombré : satellites et débris »"]
        this.ctx.ui.toast(`Tu feuillettes ${titres[Math.floor(Math.random() * titres.length)]}…`)
      },
    })
  }

  /** Galerie haute au-dessus de l'entrée, avec deux escaliers fermés par des cordons. */
  #mezzanine() {
    const yHaut = 2
    for (let x = -7; x <= 7; x += CASE) {
      this.poser("Floor4", x, DZ - 1, { y: yHaut, centrer: false })
      this.poser("WallSmall2", x, DZ - 3, { rot: Math.PI, centrer: false })
      if (Math.abs(x) < 7) this.poser("Railing1", x, DZ - 1, { y: yHaut, rot: Math.PI, centrer: false })
    }
    for (const s of [-1, 1]) {
      this.poser("WallSmall2", s * 7, DZ - 1, { rot: s < 0 ? Math.PI / 2 : -Math.PI / 2, centrer: false })
      this.poser("Railing1", s * 7, DZ - 1, { y: yHaut, rot: s < 0 ? -Math.PI / 2 : Math.PI / 2, centrer: false })
      // Escalier qui monte vers la galerie (+Z), fermé par un cordon
      this.poser("Stairs2", s * 7, DZ - 3, { rot: Math.PI, centrer: false })
      this.poser("RopeBarrier", s * 7, DZ - 4.15)
      this.ajouterObstacle(s * 7, DZ - 3, 1.8, 2.1)
      this.interactifs.push({
        position: new THREE.Vector3(s * 7, 0, DZ - 4.15),
        rayon: 1.5,
        hauteur: 1.4,
        texte: "Monter",
        action: () =>
          this.ctx.ui.ouvrirInfo({
            categorie: "Galerie haute",
            titre: "Fermée pour restauration",
            texte: "La galerie des Anciens est en travaux : on y nettoie des tableaux vieux de mille ans. Elle rouvrira bientôt… promis, bip !",
          }),
      })
    }
    this.ajouterObstacle(0, DZ - 1.1, 16.4, 2.4)

    // Sur la galerie : banc, lampes et plantes visibles depuis le hall
    this.poser("Bench2", -3.2, DZ - 1.1, { y: yHaut, rot: Math.PI })
    this.poser("Bench2", 3.2, DZ - 1.1, { y: yHaut, rot: Math.PI })
    for (const x of [-5.6, 5.6]) {
      const plante = this.ctx.loader.instance(MOBILIER.plante)
      plante.scale.setScalar(2.4)
      plante.position.set(x, yHaut, DZ - 1.2)
      this.ajouter(plante)
    }
    this.poser("LightWall", 0, DZ - 0.27, { y: 3.4, rot: Math.PI, centrer: false })
  }

  /** Plantes et lampes Kenney pour adoucir le hall. */
  #verdure() {
    const poser = (chemin, x, z, echelle, collision = 0.8) => {
      const o = this.ctx.loader.instance(chemin)
      o.scale.setScalar(echelle)
      o.position.set(x, 0, z)
      o.rotation.y = x * 1.7 + z
      this.ajouter(o)
      if (collision) this.ajouterObstacle(x, z, collision, collision)
    }
    // Dans les coins et le long du hall
    for (const s of [-1, 1]) {
      poser(MOBILIER.plante, s * (DX - 0.8), DZ - 0.9, 2.8)
      poser(MOBILIER.plante, s * (DX - 0.9), -DZ + 2.6, 2.8)
      poser(MOBILIER.lampe, s * (DX - 1.2), -8.4, 2.4, 0.5)
      poser(MOBILIER.petitePlante, s * 1.6, 9.3, 3, 0)
    }
  }

  dispose() {
    this.detruite = true
    for (const i of this.instancesLocales) i.dispose()
    super.dispose()
    // Objets du quotidien chargés en arrière-plan (absents de static modeles)
    libererQuotidien()
    this.ctx.loader.liberer(MODELES_QUOTIDIEN)
  }
}
