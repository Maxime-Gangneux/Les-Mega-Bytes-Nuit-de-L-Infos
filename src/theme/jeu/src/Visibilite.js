import * as THREE from "three"

const _frustum = new THREE.Frustum()
const _matrice = new THREE.Matrix4()
const _sphere = new THREE.Sphere()
const _boite = new THREE.Box3()

/**
 * Affichage « selon ce que le joueur regarde » : cache les groupes enregistrés trop loin de la caméra
 * ou hors du champ de vision, coupe leurs ombres au-delà d'une distance (LOD simple) et exécute
 * des tâches différées (peinture d'une toile, insertion d'un modèle…) une par image, en priorité
 * pour ce qui est visible et proche.
 *
 * Hystérésis : un objet caché ne réapparaît qu'une fois nettement revenu dans les limites,
 * et un objet affiché n'est caché qu'une fois nettement sorti, pour éviter le clignotement.
 */
export class Visibilite {
  constructor() {
    /** @type {Entree[]} */
    this.entrees = []
    /** @type {{ priorite: () => number, executer: () => void }[]} */
    this.taches = []
    this.camera = null
  }

  /**
   * @param {THREE.Object3D} objet groupe à gérer (déjà placé dans la scène)
   * @param {object} [o]
   * @param {number} [o.distanceMax] au-delà, l'objet est caché (Infinity : jamais caché pour la distance)
   * @param {number} [o.ombresJusqua] au-delà, l'objet ne projette plus d'ombre (LOD)
   * @param {boolean} [o.frustum] cacher l'objet quand il est hors du champ de vision
   * @param {number} [o.marge] marge (m) ajoutée au rayon pour le test de champ (ombres projetées, rotation rapide)
   * @param {number} [o.rayon] rayon de la sphère englobante, si on ne veut pas le calculer (objet encore vide)
   * @param {(visible: boolean) => void} [o.surChangement] appelée à chaque changement de visibilité
   * @param {() => void} [o.premiereFois] appelée la première fois que l'objet devient visible
   * @param {boolean} [o.statique] la sphère est calculée une seule fois (sinon recalculée à chaque test)
   */
  enregistrer(objet, { distanceMax = Infinity, ombresJusqua = Infinity, frustum = true, marge = 2.5, rayon = null, surChangement = null, premiereFois = null, statique = true } = {}) {
    objet.updateWorldMatrix(true, true)
    const sphere = new THREE.Sphere()
    if (rayon != null) {
      objet.getWorldPosition(sphere.center)
      sphere.radius = rayon
    } else {
      _boite.setFromObject(objet)
      if (_boite.isEmpty()) objet.getWorldPosition(sphere.center)
      else _boite.getBoundingSphere(sphere)
    }
    // Cacher une lumière changerait le nombre de lumières de la scène et forcerait la recompilation
    // de tous les shaders : un groupe qui en contient n'est jamais caché (seul le LOD des ombres s'applique).
    let lumiere = false
    objet.traverse((o) => {
      if (o.isLight) lumiere = true
    })
    if (lumiere) {
      distanceMax = Infinity
      frustum = false
    }
    /** @typedef {ReturnType<typeof creerEntree>} Entree */
    const entree = creerEntree(objet, sphere, { distanceMax, ombresJusqua, frustum, marge, surChangement, premiereFois, statique, rayonFixe: rayon })
    this.entrees.push(entree)
    return entree
  }

  /** Retire un objet de la gestion (et le rend visible). */
  retirer(objet) {
    const i = this.entrees.findIndex((e) => e.objet === objet)
    if (i < 0) return
    this.entrees[i].objet.visible = true
    this.entrees.splice(i, 1)
  }

  /** Vrai si l'objet (ou l'un de ses parents gérés) est actuellement affiché. */
  estVisible(objet) {
    for (let o = objet; o; o = o.parent) if (!o.visible) return false
    return true
  }

  /**
   * Tâche différée exécutée plus tard, une par image, par priorité croissante.
   * @param {() => void} executer
   * @param {() => number} [priorite] plus petit = plus urgent (ex. distance à la caméra)
   */
  differer(executer, priorite = () => 0) {
    this.taches.push({ executer, priorite })
  }

  /** Distance d'un point du monde à la dernière caméra vue (Infinity si aucune). */
  distance(point) {
    return this.camera ? this.camera.position.distanceTo(point) : Infinity
  }

  /** Vrai si la sphère est dans le champ de la dernière caméra vue. */
  dansChamp(centre, rayon) {
    if (!this.camera) return true
    _sphere.center.copy(centre)
    _sphere.radius = rayon
    return _frustum.intersectsSphere(_sphere)
  }

  /** À appeler à chaque image, après le placement de la caméra. */
  update(camera) {
    this.camera = camera
    camera.updateMatrixWorld()
    _matrice.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    _frustum.setFromProjectionMatrix(_matrice)
    const pos = camera.position

    for (const e of this.entrees) {
      if (!e.statique) recalculerSphere(e)
      const d = pos.distanceTo(e.sphere.center) - e.sphere.radius
      const affiche = e.objet.visible
      // Hystérésis : 10 % de distance et 1 m de marge en plus pour rester affiché
      const limite = affiche ? e.distanceMax * 1.1 + 1 : e.distanceMax
      let visible = d <= limite
      if (visible && e.frustum) {
        _sphere.center.copy(e.sphere.center)
        _sphere.radius = e.sphere.radius + e.marge + (affiche ? 1 : 0)
        visible = _frustum.intersectsSphere(_sphere)
      }
      if (visible !== affiche || e.jamaisEvalue) {
        e.jamaisEvalue = false
        e.objet.visible = visible
        e.surChangement?.(visible)
        if (visible && e.premiereFois) {
          const f = e.premiereFois
          e.premiereFois = null
          f()
        }
      }
      // LOD : ombres coupées au loin (seulement sur les maillages qui en projetaient)
      if (visible && e.ombresJusqua !== Infinity) {
        const ombres = d <= (e.ombres ? e.ombresJusqua * 1.1 : e.ombresJusqua)
        if (ombres !== e.ombres) {
          e.ombres = ombres
          for (const m of e.maillagesOmbre) m.castShadow = ombres
        }
      }
    }

    // Une tâche différée par image : la plus prioritaire
    if (this.taches.length) {
      let meilleure = 0
      let score = Infinity
      for (let i = 0; i < this.taches.length; i++) {
        const s = this.taches[i].priorite()
        if (s < score) {
          score = s
          meilleure = i
        }
      }
      const [tache] = this.taches.splice(meilleure, 1)
      tache.executer()
    }
  }

  dispose() {
    this.entrees.length = 0
    this.taches.length = 0
    this.camera = null
  }
}

function creerEntree(objet, sphere, o) {
  const maillagesOmbre = []
  if (o.ombresJusqua !== Infinity) objet.traverse((m) => m.isMesh && m.castShadow && maillagesOmbre.push(m))
  return { objet, sphere, ...o, maillagesOmbre, ombres: true, jamaisEvalue: true }
}

function recalculerSphere(e) {
  if (e.rayonFixe != null) {
    e.objet.getWorldPosition(e.sphere.center)
    return
  }
  _boite.setFromObject(e.objet)
  if (!_boite.isEmpty()) _boite.getBoundingSphere(e.sphere)
}

/**
 * Fige un objet statique : ses matrices sont calculées une fois puis plus jamais recalculées
 * à chaque image (économie de CPU sur les grands décors).
 */
export function figer(objet) {
  objet.updateMatrixWorld(true)
  objet.traverse((o) => {
    o.matrixAutoUpdate = false
    o.updateMatrix()
  })
}
