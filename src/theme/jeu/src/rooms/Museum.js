import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

import { creerConeLumiere, creerPortail, textureParquet } from "./elements.js"
import { exposer, MODELES_PIECES } from "./museum-pieces.js"
import { Room } from "./Room.js"

const LARGEUR = 30
const PROFONDEUR = 22
const HAUTEUR_MUR = 4.4
const EPAISSEUR = 0.6
const CENTRE_ANNEAU = new THREE.Vector3(0, 0, -1.5)
const RAYON_ANNEAU = 5.5

/** Fiches des 6 objets exposés. */
const PIECES = [
  {
    id: "statue",
    remarque: "Chut… Pas un bruit près des galets, sinon tout tombe.",
    titre: "Équilibre",
    categorie: "Sculpture abstraite",
    texte:
      "Cinq galets de marbre tiennent en équilibre depuis des siècles, sans colle ni magie. Le robot sculpteur qui les a posés n'a jamais osé éternuer depuis.",
  },
  {
    id: "planete",
    remarque: "Une planète entière posée sur un socle ! Approche, tu vas voir.",
    titre: "Planète Doucéane",
    categorie: "Corps céleste miniature",
    texte:
      "Une planète de poche capturée dans un champ de gravité. Ses océans sentent la menthe et sa petite lune fait le tour du socle toutes les huit secondes.",
  },
  {
    id: "vieux-robot",
    remarque: "Oh, c'est mon arrière-arrière-grand-robot ! Je te le présente ?",
    titre: "Rouillé, modèle 1",
    categorie: "Archives robotiques",
    texte:
      "L'ancêtre de tous les robots du musée. Il ne marche plus depuis 300 ans, mais il tourne encore la tête quand on passe devant lui.",
  },
  {
    id: "cristal",
    remarque: "Tu entends ce petit son ? C'est le cristal qui chante.",
    titre: "Cristal d'aurore",
    categorie: "Minéral stellaire",
    texte:
      "Né au cœur d'une étoile filante, ce cristal flotte et chante très doucement. Il change de couleur selon l'humeur des visiteurs.",
  },
  {
    id: "fusee",
    remarque: "La Pionnière ronronne encore… Viens, j'ai une histoire à te raconter.",
    titre: "La Pionnière",
    categorie: "Histoire de l'exploration",
    texte:
      "La toute première fusée à avoir atteint le musée flottant. Ses réacteurs ronronnent encore, par habitude.",
  },
  {
    id: "tableau",
    remarque: "Mon tableau préféré ! Regarde comme les étoiles tourbillonnent.",
    titre: "La Nuit des Circuits",
    categorie: "Peinture numérique",
    texte:
      "Un ciel tourbillonnant vu par les yeux d'un robot rêveur. Les étoiles sont peintes avec de la poussière de condensateur.",
  },
]

/** Mobilier Kenney Furniture Kit (CC0). */
const MOBILIER = {
  banc: "models/kenney/loungeDesignSofa.glb",
  plante: "models/kenney/pottedPlant.glb",
  petitePlante: "models/kenney/plantSmall1.glb",
  lampe: "models/kenney/lampRoundFloor.glb",
}

export default class Museum extends Room {
  static modeles = [...MODELES_PIECES, ...Object.values(MOBILIER)]

  constructor(ctx) {
    super(ctx)
    this.nom = "Musée des Étoiles"
    this.accueil = [
      "Salut ! Bienvenue au Musée des Étoiles. Moi, c'est Bip, et ce soir je suis ton guide.",
      "Je marche à côté de toi. Approche-toi d'un objet et appuie sur E : je te raconte son histoire.",
      "Les portails lumineux mènent au casino, à la salle de surveillance et à la salle bonus. Mais d'abord, visitons !",
    ]
    this.retour = "Nous revoilà au musée ! Il reste peut-être des trésors à voir."
    this.astuces = [
      "Il y a six trésors dans ce musée. Tu les as tous vus ?",
      "Le portail rouge mène au casino, le bleu à la salle de surveillance. Le vert… c'est une surprise !",
      "Si tu veux changer la sensibilité ou le son, appuie sur Échap.",
    ]
    this.apparitions = {
      depart: { position: new THREE.Vector3(0, 0, 8), orientation: Math.PI },
      retourCasino: { position: new THREE.Vector3(-10.8, 0, 0), orientation: Math.PI / 2 },
      retourSurveillance: { position: new THREE.Vector3(10.8, 0, 0), orientation: -Math.PI / 2 },
      retourBonus: { position: new THREE.Vector3(0, 0, -7.9), orientation: 0 },
    }
  }

  async construire() {
    this.ajouterCiel({ haut: "#1b1045", horizon: "#6c43b8", bas: "#1a0d35" })
    this.ajouterEclairage({ ciel: "#e6dcff", sol: "#5a3d2a", intensiteAmbiante: 0.8, intensiteSoleil: 1.7, taille: 18 })
    this.#sol()
    this.#ile()
    this.#murs()
    this.#colonnes()
    this.#centre()
    this.#socles()
    this.#mobilier()
    this.#portails()
  }

  /** Bancs, plantes et lampes le long des murs. */
  #mobilier() {
    const lx = LARGEUR / 2 - EPAISSEUR / 2
    const lz = PROFONDEUR / 2 - EPAISSEUR / 2
    const poser = (chemin, x, z, rotation, echelle, collision) => {
      const o = this.ctx.loader.instance(chemin)
      o.scale.setScalar(echelle)
      o.position.set(x, 0, z)
      o.rotation.y = rotation
      this.ajouter(o)
      if (collision) this.ajouterObstacle(x, z, collision[0], collision[1])
      return o
    }
    // Canapés face au centre, le long des murs latéraux
    for (const z of [-5.5, 5]) {
      poser(MOBILIER.banc, -lx + 0.75, z, Math.PI / 2, 2.4, [1.1, 2.8])
      poser(MOBILIER.banc, lx - 0.75, z, -Math.PI / 2, 2.4, [1.1, 2.8])
    }
    // Grandes plantes dans les coins et de chaque côté des portails
    const plantes = [
      [-lx + 0.7, -lz + 0.7], [lx - 0.7, -lz + 0.7], [-lx + 0.7, lz - 0.7], [lx - 0.7, lz - 0.7],
      [-lx + 0.6, -2.4], [-lx + 0.6, 2.4], [lx - 0.6, -2.4], [lx - 0.6, 2.4],
      [-2.5, -lz + 0.6], [2.5, -lz + 0.6],
    ]
    plantes.forEach(([x, z], i) => poser(MOBILIER.plante, x, z, i * 1.3, 2.8, [0.8, 0.8]))
    // Lampes près du mur d'entrée
    for (const x of [-9, 9]) poser(MOBILIER.lampe, x, lz - 0.6, 0, 2.4, [0.5, 0.5])
    // Petites plantes au pied des colonnes de l'entrée
    for (const x of [-4.5, 4.5]) poser(MOBILIER.petitePlante, x + (x > 0 ? 0.75 : -0.75), 8.5, 0, 3, null)
  }

  #sol() {
    const parquet = textureParquet()
    parquet.repeat.set(LARGEUR / 4, PROFONDEUR / 4)
    const sol = new THREE.Mesh(
      new THREE.PlaneGeometry(LARGEUR, PROFONDEUR),
      new THREE.MeshStandardMaterial({ map: parquet, roughness: 0.55, metalness: 0.05 }),
    )
    sol.rotation.x = -Math.PI / 2
    sol.receiveShadow = true
    this.ajouter(sol)

    // Tapis central
    const tapis = new THREE.Mesh(
      new THREE.CircleGeometry(8.2, 64),
      new THREE.MeshStandardMaterial({ color: "#6b3f8f", roughness: 0.95 }),
    )
    tapis.rotation.x = -Math.PI / 2
    tapis.position.set(CENTRE_ANNEAU.x, 0.012, CENTRE_ANNEAU.z)
    tapis.receiveShadow = true
    this.ajouter(tapis)
    const lisere = new THREE.Mesh(
      new THREE.RingGeometry(7.9, 8.1, 64),
      new THREE.MeshStandardMaterial({ color: "#ffd36e", roughness: 0.4, metalness: 0.6 }),
    )
    lisere.rotation.x = -Math.PI / 2
    lisere.position.set(CENTRE_ANNEAU.x, 0.016, CENTRE_ANNEAU.z)
    this.ajouter(lisere)
  }

  /** Rocher sous le musée : le bâtiment flotte dans le ciel. */
  #ile() {
    const geo = new THREE.CylinderGeometry(21, 5, 11, 10, 3)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      if (y < 5.4) {
        pos.setX(i, pos.getX(i) * (0.9 + Math.random() * 0.2))
        pos.setZ(i, pos.getZ(i) * (0.9 + Math.random() * 0.2))
        pos.setY(i, y + (Math.random() - 0.5) * 1.2)
      }
    }
    geo.computeVertexNormals()
    const rocher = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#8a6a8f", roughness: 1, flatShading: true }))
    rocher.position.y = -5.55
    this.ajouter(rocher)
    const herbe = new THREE.Mesh(
      new THREE.CylinderGeometry(21.2, 21.2, 0.3, 10),
      new THREE.MeshStandardMaterial({ color: "#8fd0a0", roughness: 0.9, flatShading: true }),
    )
    herbe.position.y = -0.17
    herbe.receiveShadow = true
    this.ajouter(herbe)
  }

  #murs() {
    const creme = new THREE.MeshStandardMaterial({ color: "#f1e6d8", roughness: 0.85 })
    const bois = new THREE.MeshStandardMaterial({ color: "#7a4a2b", roughness: 0.6 })
    const or = new THREE.MeshStandardMaterial({ color: "#ffd36e", roughness: 0.35, metalness: 0.8 })
    const lx = LARGEUR / 2
    const lz = PROFONDEUR / 2

    this.ajouterMur(0, -lz, LARGEUR + EPAISSEUR, EPAISSEUR, HAUTEUR_MUR, creme)
    this.ajouterMur(0, lz, LARGEUR + EPAISSEUR, EPAISSEUR, HAUTEUR_MUR, creme)
    this.ajouterMur(-lx, 0, EPAISSEUR, PROFONDEUR, HAUTEUR_MUR, creme)
    this.ajouterMur(lx, 0, EPAISSEUR, PROFONDEUR, HAUTEUR_MUR, creme)

    // Plinthes et corniches (décor sans collision)
    const decor = (largeur, profondeur, x, z, y, h, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(largeur, h, profondeur), mat)
      m.position.set(x, y, z)
      m.receiveShadow = true
      this.ajouter(m)
    }
    const e = EPAISSEUR / 2 + 0.06
    for (const [y, h, mat] of [
      [0.15, 0.3, bois],
      [HAUTEUR_MUR - 0.1, 0.2, or],
    ]) {
      decor(LARGEUR, 0.12, 0, -lz + e, y, h, mat)
      decor(LARGEUR, 0.12, 0, lz - e, y, h, mat)
      decor(0.12, PROFONDEUR, -lx + e, 0, y, h, mat)
      decor(0.12, PROFONDEUR, lx - e, 0, y, h, mat)
    }
  }

  #colonnes() {
    const marbre = new THREE.MeshPhysicalMaterial({ color: "#fbf7f2", roughness: 0.35, clearcoat: 0.5 })
    const or = new THREE.MeshStandardMaterial({ color: "#ffd36e", roughness: 0.35, metalness: 0.8 })
    const fut = new THREE.CylinderGeometry(0.34, 0.38, HAUTEUR_MUR - 0.7, 20)
    const chapiteau = new RoundedBoxGeometry(1, 0.35, 1, 2, 0.08)
    const anneau = new THREE.TorusGeometry(0.38, 0.05, 8, 24)

    const positions = [
      [-9, -6.5],
      [9, -6.5],
      [-9, 5.5],
      [9, 5.5],
      [-4.5, 8.5],
      [4.5, 8.5],
    ]
    for (const [x, z] of positions) {
      const colonne = new THREE.Group()
      const f = new THREE.Mesh(fut, marbre)
      f.position.y = HAUTEUR_MUR / 2
      const bas = new THREE.Mesh(chapiteau, marbre)
      bas.position.y = 0.18
      const haut = new THREE.Mesh(chapiteau, marbre)
      haut.position.y = HAUTEUR_MUR - 0.18
      const a1 = new THREE.Mesh(anneau, or)
      a1.rotation.x = Math.PI / 2
      a1.position.y = 0.5
      const a2 = a1.clone()
      a2.position.y = HAUTEUR_MUR - 0.5
      colonne.add(f, bas, haut, a1, a2)
      colonne.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      colonne.position.set(x, 0, z)
      this.ajouter(colonne)
      this.ajouterObstacle(x, z, 1, 1)
      this.bloqueursCamera.push(f)
    }
  }

  /** Étoile holographique au centre de l'anneau d'exposition. */
  #centre() {
    const socle = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.25, 0.25, 40),
      new THREE.MeshPhysicalMaterial({ color: "#2b2050", roughness: 0.3, metalness: 0.5, clearcoat: 1 }),
    )
    socle.position.set(CENTRE_ANNEAU.x, 0.125, CENTRE_ANNEAU.z)
    socle.receiveShadow = true
    this.ajouter(socle)
    this.ajouterObstacle(CENTRE_ANNEAU.x, CENTRE_ANNEAU.z, 2.1, 2.1)

    const etoile = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffd36e", emissiveIntensity: 2.2, flatShading: true }),
    )
    etoile.position.set(CENTRE_ANNEAU.x, 2, CENTRE_ANNEAU.z)
    this.ajouter(etoile)

    this.animations.push((dt, temps) => {
      etoile.rotation.y += dt * 0.6
      etoile.rotation.x = Math.sin(temps * 0.5) * 0.3
      etoile.position.y = 2 + Math.sin(temps * 1.4) * 0.15
    })
  }

  #socles() {
    const marbre = new THREE.MeshPhysicalMaterial({ color: "#fbf7f2", roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 })
    const or = new THREE.MeshStandardMaterial({ color: "#ffd36e", roughness: 0.3, metalness: 0.85 })
    const geoSocle = new THREE.CylinderGeometry(0.62, 0.7, 1.05, 32)
    const geoDessus = new THREE.CylinderGeometry(0.72, 0.72, 0.08, 32)
    const geoBase = new THREE.CylinderGeometry(0.8, 0.82, 0.12, 32)
    const spotsReels = this.ctx.qualite.spotsReels

    PIECES.forEach((piece, i) => {
      const angle = (i * Math.PI) / 3
      const x = CENTRE_ANNEAU.x + Math.cos(angle) * RAYON_ANNEAU
      const z = CENTRE_ANNEAU.z + Math.sin(angle) * RAYON_ANNEAU

      const socle = new THREE.Group()
      socle.position.set(x, 0, z)
      const base = new THREE.Mesh(geoBase, or)
      base.position.y = 0.06
      const corps = new THREE.Mesh(geoSocle, marbre)
      corps.position.y = 0.6
      const dessus = new THREE.Mesh(geoDessus, or)
      dessus.position.y = 1.16
      socle.add(base, corps, dessus)
      socle.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      this.ajouter(socle)
      this.ajouterObstacle(x, z, 1.5, 1.5)

      // Objet exposé (modèle GLB)
      const { objet, animer } = exposer(piece.id, this.ctx.loader)
      objet.position.set(x, 1.2, z)
      objet.lookAt(CENTRE_ANNEAU.x, 1.2, CENTRE_ANNEAU.z)
      objet.rotateY(Math.PI)
      this.ajouter(objet)
      this.animations.push(animer)

      // Lumière : cône visible + vrai spot en qualité haute
      const cone = creerConeLumiere({ hauteur: 4.2, rayon: 1.15, opacite: 0.07 })
      cone.position.set(x, 4.6, z)
      this.ajouter(cone)
      if (spotsReels) {
        const spot = new THREE.SpotLight("#fff1d6", 12, 7, 0.5, 0.6, 1.5)
        spot.position.set(x, 4.8, z)
        spot.target.position.set(x, 1.2, z)
        this.ajouter(spot, spot.target)
      }

      this.interactifs.push({
        position: new THREE.Vector3(x, 0, z),
        rayon: 2.1,
        hauteur: 2.9,
        texte: "Demander à Bip",
        nom: piece.titre,
        remarque: piece.remarque,
        action: () => {
          this.ctx.ui.ouvrirInfo(piece)
          this.ctx.reagir?.("content")
        },
      })
    })
  }

  #portails() {
    const lx = LARGEUR / 2 - EPAISSEUR / 2 - 0.25
    const lz = PROFONDEUR / 2 - EPAISSEUR / 2 - 0.25
    const liste = [
      { texte: "Casino", couleur: "#ff5a6e", vers: "casino", x: -lx, z: 0, rot: Math.PI / 2 },
      { texte: "Surveillance", couleur: "#59d6ff", vers: "surveillance", x: lx, z: 0, rot: -Math.PI / 2 },
      { texte: "Salle bonus", couleur: "#9dff7a", vers: "bonus", x: 0, z: -lz, rot: 0 },
    ]
    for (const p of liste) {
      const { objet, animer } = creerPortail({ texte: p.texte, couleur: p.couleur })
      objet.position.set(p.x, 0, p.z)
      objet.rotation.y = p.rot
      this.ajouter(objet)
      this.animations.push(animer)
      const devant = new THREE.Vector3(Math.sin(p.rot), 0, Math.cos(p.rot)).multiplyScalar(0.5)
      this.portails.push({ position: new THREE.Vector3(p.x, 0, p.z).add(devant), rayon: 1.1, vers: p.vers, nom: p.texte })
    }
  }
}
