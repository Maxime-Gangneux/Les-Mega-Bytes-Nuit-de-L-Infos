import * as THREE from "three"

import { libererObjet } from "../AssetLoader.js"
import { boite } from "../Collisions.js"
import { creerCiel } from "../Sky.js"
import { Visibilite } from "../Visibilite.js"

/**
 * Base commune de toutes les salles : racine 3D, collisions, objets interactifs,
 * portails, lumières et libération de la mémoire.
 *
 * Une salle concrète implémente `async construire()` et éventuellement `animer(dt, temps)`.
 */
export class Room {
  /** Modèles GLB à charger avant la construction (chemins relatifs à assets/). */
  static modeles = []

  /**
   * @param {object} ctx contexte partagé (scene, camera, qualite, loader, ui, sauvegarde, allerA…)
   */
  constructor(ctx) {
    this.ctx = ctx
    this.racine = new THREE.Group()
    this.nom = "Salle"
    /** @type {THREE.Box3[]} */
    this.obstacles = []
    /** @type {THREE.Object3D[]} murs que la caméra ne traverse pas */
    this.bloqueursCamera = []
    /**
     * `nom` (facultatif) : objet à voir, que Bip compte, indique, et vers lequel le copilote IA peut emmener le visiteur.
     * @type {{position: THREE.Vector3, rayon: number, texte: string, nom?: string, hauteur?: number, action: () => void}[]}
     */
    this.interactifs = []
    /** @type {{position: THREE.Vector3, rayon: number, vers: string, arrivee?: string}[]} */
    this.portails = []
    /** Points d'apparition nommés : { nom: { position, orientation } } */
    this.apparitions = { depart: { position: new THREE.Vector3(), orientation: 0 } }
    this.animations = []
    this.tireur = false
    /** Affichage selon le regard : objets cachés hors champ / au loin, tâches différées. */
    this.visibilite = new Visibilite()
  }

  async construire() {}

  /** Appelée à chaque image. */
  update(dt, temps) {
    this.visibilite.update(this.ctx.camera)
    this.ciel?.userData.update(temps, this.ctx.camera)
    for (const a of this.animations) a(dt, temps)
    this.animer?.(dt, temps)
  }

  // ---------- Aides de construction ----------

  ajouter(...objets) {
    this.racine.add(...objets)
    return objets[0]
  }

  /**
   * Animation exécutée seulement quand `objet` est affiché (inutile d'animer ce qu'on ne voit pas).
   * Le temps continue de s'écouler : l'animation reprend au bon endroit.
   */
  animerSiVisible(objet, animer) {
    this.animations.push((dt, temps) => {
      if (this.visibilite.estVisible(objet)) animer(dt, temps)
    })
  }

  ajouterCiel(options) {
    this.ciel = creerCiel(options)
    this.racine.add(this.ciel)
  }

  /** Lumière d'ambiance + soleil avec ombres douces (selon la qualité). */
  ajouterEclairage({ ciel = "#c9b8ff", sol = "#3b2a5c", intensiteAmbiante = 0.9, soleil = "#fff1dc", intensiteSoleil = 1.7, taille = 20 } = {}) {
    const qualite = this.ctx.qualite
    this.ajouter(new THREE.HemisphereLight(ciel, sol, intensiteAmbiante))
    const lumiere = new THREE.DirectionalLight(soleil, intensiteSoleil)
    lumiere.position.set(8, 18, 10)
    lumiere.castShadow = qualite.ombres
    if (qualite.ombres) {
      lumiere.shadow.mapSize.set(qualite.tailleOmbre, qualite.tailleOmbre)
      lumiere.shadow.camera.left = -taille
      lumiere.shadow.camera.right = taille
      lumiere.shadow.camera.top = taille
      lumiere.shadow.camera.bottom = -taille
      lumiere.shadow.camera.near = 1
      lumiere.shadow.camera.far = 60
      lumiere.shadow.bias = -0.0004
      lumiere.shadow.normalBias = 0.03
      lumiere.shadow.radius = 4
    }
    this.ajouter(lumiere, lumiere.target)
    return lumiere
  }

  /** Mur plein : visuel + collision + bloqueur de caméra. */
  ajouterMur(cx, cz, largeur, profondeur, hauteur, materiau) {
    const mur = new THREE.Mesh(new THREE.BoxGeometry(largeur, hauteur, profondeur), materiau)
    mur.position.set(cx, hauteur / 2, cz)
    mur.castShadow = true
    mur.receiveShadow = true
    this.ajouter(mur)
    this.obstacles.push(boite(cx, cz, largeur, profondeur))
    this.bloqueursCamera.push(mur)
    return mur
  }

  ajouterObstacle(cx, cz, largeur, profondeur) {
    this.obstacles.push(boite(cx, cz, largeur, profondeur))
  }

  dispose() {
    this.detruite = true
    this.visibilite.dispose()
    libererObjet(this.racine)
    this.racine.removeFromParent()
    this.ctx.loader.liberer(this.constructor.modeles)
  }
}
