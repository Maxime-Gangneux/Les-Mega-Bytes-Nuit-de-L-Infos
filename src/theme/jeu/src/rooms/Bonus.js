import * as THREE from "three"

import { creerConeLumiere, creerPanneau, creerPortail } from "./elements.js"
import { habillerToile } from "./musee/toiles.js"
import { PoseurGlb } from "./poseur-glb.js"
import { fichePersonne, GROUPES, imagePortrait, PERSONNES, texturePlaque } from "./remerciements/personnes.js"
import { Room } from "./Room.js"

/** Même pack que le hall du musée (« MuseumAsset », Vira Voloshyn) : murs, cadres, bancs, colonnes… */
const DECOR = "models/musee/decor.glb"
const MOBILIER = {
  plante: "models/kenney/pottedPlant.glb",
  lampe: "models/kenney/lampRoundFloor.glb",
}

/** La galerie va de x = -8 à 8 et de z = -10 à 10 ; murs de 4 m, modules de 2 m. */
const DX = 8
const DZ = 10
const CASE = 2
/** Hauteur du centre des grands cadres (Picture2, Picture3). */
const Y_CADRE = 2.05

/**
 * Accrochage des 10 portraits : 4 professeurs au fond (mur nord), 3 développeurs sur chaque mur latéral.
 * `mur` : n (nord), o (ouest), e (est) ; `le` : position le long du mur.
 */
const ACCROCHAGE = [
  { id: "developpeur-1", mur: "o", le: -5 },
  { id: "developpeur-2", mur: "o", le: 0 },
  { id: "developpeur-3", mur: "o", le: 5 },
  { id: "developpeur-4", mur: "e", le: -5 },
  { id: "developpeur-5", mur: "e", le: 0 },
  { id: "developpeur-6", mur: "e", le: 5 },
  { id: "professeur-1", mur: "n", le: -5.25 },
  { id: "professeur-2", mur: "n", le: -1.75 },
  { id: "professeur-3", mur: "n", le: 1.75 },
  { id: "professeur-4", mur: "n", le: 5.25 },
]

/** Position (au pied du mur, côté salle) et rotation d'un objet accroché à un mur. */
const MURS = {
  n: (le) => [new THREE.Vector3(le, 0, -DZ + 0.27), 0],
  o: (le) => [new THREE.Vector3(-DX + 0.27, 0, le), Math.PI / 2],
  e: (le) => [new THREE.Vector3(DX - 0.27, 0, le), -Math.PI / 2],
}

/**
 * Salle bonus : la galerie des remerciements. Une galerie de portraits chaleureuse, en hommage aux
 * développeurs et aux professeurs du projet. Chaque portrait ouvre sa fiche, présentée par Bip.
 */
export default class Bonus extends Room {
  static modeles = [DECOR, ...Object.values(MOBILIER)]

  constructor(ctx) {
    super(ctx)
    this.nom = "Galerie des remerciements"
    this.accueil = [
      "Bienvenue dans la galerie des remerciements ! Ici, on rend hommage à celles et ceux qui ont construit ce projet.",
      "Sur les murs de côté, les six développeurs. Au fond, nos quatre professeurs. Approche-toi d'un portrait et appuie sur E : je te présente la personne.",
    ]
    this.retour = "Te revoilà dans la galerie des remerciements !"
    this.astuces = [
      "Chaque portrait a sa fiche : approche-toi et appuie sur E.",
      "Au fond, le livre d'or attend les mots de toute l'équipe.",
      "Les bancs sont là pour prendre le temps d'admirer les portraits.",
    ]
    this.apparitions.depart = { position: new THREE.Vector3(0, 0, DZ - 4.2), orientation: Math.PI }
    this.textures = []
  }

  async construire() {
    this.pack = new PoseurGlb(this, DECOR)
    // Lumière dorée de fin de journée : une galerie chaleureuse
    this.ajouterCiel({ haut: "#24112e", horizon: "#c97a4a", bas: "#2a1020", nebuleuseA: "#ffb36b", nebuleuseB: "#ff7aa8" })
    this.ajouterEclairage({ ciel: "#ffe2c4", sol: "#5a3a2a", intensiteAmbiante: 1.05, soleil: "#ffd9a8", intensiteSoleil: 1.5, taille: 12 })
    this.#ile()
    this.#sols()
    this.#murs()
    this.#portraits()
    this.#bandeaux()
    this.#mobilier()
    this.#entree()
    this.#lumieres()
  }

  // ---------- Outils ----------

  poser(nom, x, z, options = {}) {
    return this.pack.poser(nom, { x, z, ...options })
  }

  /** Fiche présentée par Bip, avec un nom compté dans « ce qu'il reste à voir ». */
  #fiche(position, fiche, { rayon = 2, hauteur = 2, texte = "Voir la fiche" } = {}) {
    this.interactifs.push({
      position,
      rayon,
      hauteur,
      texte,
      nom: fiche.titre,
      article: fiche.article,
      remarque: fiche.remarque,
      action: () => {
        this.ctx.ui.ouvrirInfo(fiche)
        this.ctx.reagir?.("content")
      },
    })
  }

  #dalles(nom, cases) {
    if (!cases.length) return
    const source = this.pack.source(nom)
    const dalles = new THREE.InstancedMesh(source.geometry, source.material, cases.length)
    const m = new THREE.Matrix4()
    cases.forEach(([x, z], i) => dalles.setMatrixAt(i, m.makeTranslation(x, 0, z)))
    dalles.receiveShadow = true
    dalles.userData.partage = true
    this.ajouter(dalles)
  }

  // ---------- Architecture ----------

  /** Rocher sous la galerie : elle flotte, comme le musée. */
  #ile() {
    const rocher = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 4, 9, 10, 1),
      new THREE.MeshStandardMaterial({ color: "#7a5a6f", roughness: 1, flatShading: true }),
    )
    rocher.position.y = -4.75
    this.ajouter(rocher)
  }

  /** Dallage clair et grand tapis rouge de l'entrée jusqu'au mur des professeurs. */
  #sols() {
    const types = { Floor6: [], Floor3: [] }
    for (let x = -DX + 1; x < DX; x += CASE) {
      for (let z = -DZ + 1; z < DZ; z += CASE) types[Math.abs(x) <= 1 ? "Floor3" : "Floor6"].push([x, z])
    }
    for (const [nom, cases] of Object.entries(types)) this.#dalles(nom, cases)
  }

  /** Murs moulurés du pack et leurs collisions. */
  #murs() {
    const mur = (nom, x, z, rot) => this.poser(nom, x, z, { rot, centrer: false })
    for (let x = -DX + 3; x <= DX - 3; x += CASE) {
      mur("WallBig2", x, -DZ + 1, 0)
      mur("WallBig2", x, DZ - 1, Math.PI)
    }
    for (let z = -DZ + 3; z <= DZ - 3; z += CASE) {
      mur("WallBig2", -DX + 1, z, Math.PI / 2)
      mur("WallBig2", DX - 1, z, -Math.PI / 2)
    }
    mur("WallBigCorner2", -DX + 1, -DZ + 1, 0)
    mur("WallBigCorner2", DX - 1, -DZ + 1, -Math.PI / 2)
    mur("WallBigCorner2", DX - 1, DZ - 1, Math.PI)
    mur("WallBigCorner2", -DX + 1, DZ - 1, Math.PI / 2)
    const e = 0.6
    this.ajouterObstacle(0, -DZ, DX * 2 + e, e)
    this.ajouterObstacle(0, DZ, DX * 2 + e, e)
    this.ajouterObstacle(-DX, 0, e, DZ * 2 + e)
    this.ajouterObstacle(DX, 0, e, DZ * 2 + e)
  }

  // ---------- Portraits ----------

  /** Les 10 portraits : cadre du pack, photo (ou portrait provisoire), plaque en laiton, rampe de spots. */
  #portraits() {
    this.doree = new THREE.MeshStandardMaterial({ color: "#d9a640", metalness: 0.85, roughness: 0.28 })
    for (const { id, mur, le } of ACCROCHAGE) {
      const personne = PERSONNES.find((p) => p.id === id)
      const [p, rot] = MURS[mur](le)
      const devant = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot))
      // Grand cadre portrait du pack, personnalisé par groupe : dorure pour les professeurs, bois sombre pour les développeurs
      const materiau = personne.groupe === "professeurs" ? this.doree : null
      this.poser("Picture2", p.x, p.z, { y: Y_CADRE, rot, centrer: false, materiau })
      const toile = this.poser("Picture2Image", p.x, p.z, { y: Y_CADRE, rot, centrer: false })
      const { texture, url } = imagePortrait(personne)
      this.textures.push(texture)
      habillerToile(toile, () => texture)

      // Plaque nominative sous le cadre, sur un socle de bois sombre
      const plaque = new THREE.Group()
      const socle = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.03), new THREE.MeshStandardMaterial({ color: "#2a1a12", roughness: 0.6 }))
      const textePlaque = texturePlaque(personne)
      this.textures.push(textePlaque)
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.21),
        new THREE.MeshStandardMaterial({ map: textePlaque, metalness: 0.65, roughness: 0.32 }),
      )
      face.position.z = 0.0155
      plaque.add(socle, face)
      plaque.position.copy(p).addScaledVector(devant, 0.03)
      plaque.position.y = 0.62
      plaque.rotation.y = rot
      this.ajouter(plaque)

      // Rampe de spots et faisceau doré sur le portrait
      this.poser("LightWallSmall", p.x, p.z, { y: 3.85, rot, centrer: false })
      const cone = creerConeLumiere({ hauteur: 3.2, rayon: 1.05, couleur: personne.groupe === "professeurs" ? "#ffe2a8" : "#e6f6ff", opacite: 0.06 })
      const sol = p.clone().addScaledVector(devant, 0.7)
      cone.position.set(sol.x, 3.85, sol.z)
      this.ajouter(cone)

      // Fiche consultable devant le portrait
      this.#fiche(p.clone().addScaledVector(devant, 1.2), fichePersonne(personne, url), { rayon: 2.1, hauteur: 2.6 })
    }
  }

  /** Bandeaux de titre : « Nos professeurs » au fond, « Nos développeurs » et « Merci ! » sur les côtés. */
  #bandeaux() {
    const bandeau = (texte, couleur, mur, le) => {
      const [p, rot] = MURS[mur](le)
      const panneau = creerPanneau(texte, { largeur: 1.75, couleurBord: couleur, texture: { largeur: 1024, hauteur: 256, taille: 104, fond: "#1c0f0b" } })
      panneau.position.copy(p).add(new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot)).multiplyScalar(0.04))
      panneau.position.y = 3.5
      panneau.rotation.y = rot
      this.ajouter(panneau)
    }
    bandeau(GROUPES.professeurs.titre, GROUPES.professeurs.couleur, "n", 0)
    for (const mur of ["o", "e"]) {
      bandeau(GROUPES.developpeurs.titre, GROUPES.developpeurs.couleur, mur, -2.5)
      bandeau("Merci !", "#ff9bd2", mur, 2.5)
    }
  }

  // ---------- Décor ----------

  /** Bancs face aux portraits, colonnes, plantes, lampes et livre d'or. */
  #mobilier() {
    // Bancs au milieu : on s'assoit face aux développeurs, et face aux professeurs
    this.poser("Bench", -2.6, 0, { rot: Math.PI / 2, collision: true })
    this.poser("Bench", 2.6, 0, { rot: -Math.PI / 2, collision: true })
    this.poser("Bench1", 0, -4.2, { rot: Math.PI, collision: true })
    for (const [x, z] of [[-2.6, 0], [2.6, 0], [0, -4.2]]) {
      this.interactifs.push({
        position: new THREE.Vector3(x, 0, z),
        rayon: 1.2,
        hauteur: 1.2,
        texte: "S'asseoir",
        action: () => {
          this.ctx.ui.toast("Tu t'assois un instant pour admirer les portraits…")
          this.ctx.reagir?.("content")
        },
      })
    }

    // Colonnes aux quatre coins
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) this.poser("Column", sx * (DX - 1.4), sz * (DZ - 1.4), { collision: true })
    }

    // Plantes et lampes chaleureuses
    const kenney = (chemin, x, z, echelle, rot = 0) => {
      const objet = this.ctx.loader.instance(chemin)
      objet.position.set(x, 0, z)
      objet.rotation.y = rot
      objet.scale.setScalar(echelle)
      objet.traverse((o) => {
        if (o.isMesh) o.castShadow = true
      })
      this.ajouter(objet)
      this.ajouterObstacle(x, z, 0.6, 0.6)
    }
    for (const s of [-1, 1]) {
      kenney(MOBILIER.plante, s * (DX - 1.4), -2.5, 2.8)
      kenney(MOBILIER.plante, s * (DX - 1.4), 2.5, 2.8)
      kenney(MOBILIER.lampe, s * 4.2, -1.6, 2.4, s * 0.5)
    }

    // Livre d'or devant le mur des professeurs
    this.poser("Pedestal1", 0, -6.3, { collision: true })
    this.poser("BookWithBookStand", 0, -6.3, { y: 0.74, echelle: 1.8 })
    this.#fiche(
      new THREE.Vector3(0, 0, -5.6),
      {
        titre: "Le livre d'or",
        article: "",
        categorie: "Galerie des remerciements",
        remarque: "Le livre d'or ! Il attend les mots de toute l'équipe.",
        texte: "Le livre d'or de la galerie. Ses pages attendent les remerciements de toute l'équipe : on le remplira ensemble.",
      },
      { rayon: 1.6, hauteur: 1.4, texte: "Lire le livre d'or" },
    )
  }

  /** Mur d'entrée : portail de retour vers le musée et panneau d'accueil de la galerie. */
  #entree() {
    const { objet, animer } = creerPortail({ texte: "Retour au Musée", couleur: "#ffd36e" })
    objet.position.set(0, 0, DZ - 1.2)
    objet.rotation.y = Math.PI
    this.ajouter(objet)
    this.animations.push(animer)
    this.portails.push({ position: new THREE.Vector3(0, 0, DZ - 1.7), rayon: 1.1, vers: "musee", arrivee: "retourBonus" })

    const pos = new THREE.Vector3(-3.4, 0, DZ - 2.4)
    const panneau = this.poser("ExhibitPanel", pos.x, pos.z, { rot: Math.PI + 0.35, collision: true })
    const affiche = creerPanneau("Galerie des remerciements", {
      largeur: 0.92,
      couleurBord: "#ffd36e",
      texture: { largeur: 1024, hauteur: 256, taille: 70, fond: "#1c0f0b" },
    })
    affiche.position.set(0, 1.2, 0.105)
    panneau.add(affiche)
    const total = PERSONNES.length
    this.#fiche(
      pos.clone(),
      {
        titre: "Galerie des remerciements",
        article: "la ",
        categorie: "Salle bonus",
        remarque: "Une galerie pour dire merci !",
        texte: `Cette galerie rend hommage aux ${total} personnes qui ont fait ce projet : six développeurs, sur les murs de côté, et quatre professeurs, au fond. Approche-toi d'un portrait pour découvrir sa fiche.`,
      },
      { rayon: 1.7, hauteur: 2, texte: "Lire le panneau" },
    )
  }

  /** Lumières chaudes : deux lustres invisibles au-dessus de la galerie. */
  #lumieres() {
    for (const z of [-4, 4]) {
      const l = new THREE.PointLight("#ffc890", 9, 12, 1.4)
      l.position.set(0, 3.6, z)
      this.ajouter(l)
    }
  }

  dispose() {
    for (const t of this.textures) t.dispose()
    this.doree?.dispose()
    super.dispose()
  }
}
