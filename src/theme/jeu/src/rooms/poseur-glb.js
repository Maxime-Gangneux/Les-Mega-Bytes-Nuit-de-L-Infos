import * as THREE from "three"

import { boiteDepuisObjet } from "../Collisions.js"

/**
 * Pose des copies des objets d'un GLB « pack » (un nœud racine par objet, à l'origine).
 * Les géométries et matériaux restent partagés avec le cache du loader.
 */
export class PoseurGlb {
  /**
   * @param {import("./Room.js").Room} salle
   * @param {string} fichier chemin relatif à assets/ (doit être dans `static modeles`)
   */
  constructor(salle, fichier) {
    this.salle = salle
    this.fichier = fichier
    this.prototypes = new Map()
  }

  /** Nœud source dans le GLB chargé. */
  source(nom) {
    const source = this.salle.ctx.loader.cache.get(this.fichier).scene.getObjectByName(nom)
    if (!source) throw new Error(`Objet introuvable dans ${this.fichier} : ${nom}`)
    return source
  }

  /**
   * @param {string} nom nom du nœud dans le GLB
   * @param {object} [o]
   * @param {boolean} [o.centrer] true : centré en XZ et posé au sol ; false : origine du modèle conservée
   * @param {THREE.Object3D} [o.parent] groupe parent (déjà ajouté à la salle) ; sinon la racine de la salle
   * @param {THREE.Material} [o.materiau] remplace tous les matériaux de la copie
   * @returns {THREE.Group}
   */
  poser(nom, { x = 0, y = 0, z = 0, rot = 0, rotX = 0, echelle = 1, centrer = true, collision = false, marge = 0, parent = null, materiau = null } = {}) {
    let proto = this.prototypes.get(nom)
    if (!proto) {
      const source = this.source(nom)
      const decalage = new THREE.Vector3()
      if (centrer) {
        const boite = new THREE.Box3().setFromObject(source)
        const centre = boite.getCenter(new THREE.Vector3())
        decalage.set(-centre.x, -boite.min.y, -centre.z)
      }
      proto = { source, decalage }
      this.prototypes.set(nom, proto)
    }
    const copie = proto.source.clone(true)
    copie.position.copy(proto.decalage)
    copie.traverse((o) => {
      o.userData.partage = true
      if (materiau && o.isMesh) o.material = materiau
    })
    const groupe = new THREE.Group()
    groupe.name = nom
    groupe.add(copie)
    groupe.position.set(x, y, z)
    groupe.rotation.set(rotX, rot, 0, "YXZ")
    groupe.scale.setScalar(echelle)
    if (parent) parent.add(groupe)
    else this.salle.ajouter(groupe)
    if (collision) this.salle.obstacles.push(boiteDepuisObjet(groupe, marge))
    return groupe
  }
}

/**
 * Regroupe en InstancedMesh les copies statiques partagées (même géométrie + même matériau)
 * d'une salle : un seul appel de dessin par groupe au lieu d'un par copie.
 * À appeler à la fin de `construire()`, quand plus rien ne bouge.
 * Ignorés : maillages refusés par `filtre` (par défaut : non partagés), animés (skinned),
 * déjà instanciés, à échelle miroir ou listés dans `exclure` (ex. bloqueurs de caméra).
 * Un groupe de maillages non partagés garde sa géométrie, libérée avec la salle.
 * @param {THREE.Object3D} racine
 * @param {{ exclure?: Iterable<THREE.Object3D>, minimum?: number, filtre?: (o: THREE.Mesh) => boolean }} [options]
 * @returns {THREE.InstancedMesh[]} à libérer (`.dispose()`) avec la salle
 */
export function instancierStatiques(racine, { exclure = [], minimum = 2, filtre = (o) => o.userData.partage } = {}) {
  const exclus = new Set(exclure)
  racine.updateMatrixWorld(true)
  const inverse = racine.matrixWorld.clone().invert()
  /** @type {Map<string, THREE.Mesh[]>} */
  const groupes = new Map()
  racine.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || exclus.has(o) || !filtre(o)) return
    if (Array.isArray(o.material) || o.morphTargetInfluences || !o.visible) return
    if (o.matrixWorld.determinant() < 0) return
    const cle = `${o.geometry.uuid}|${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}|${!!o.userData.partage}`
    let liste = groupes.get(cle)
    if (!liste) groupes.set(cle, (liste = []))
    liste.push(o)
  })
  const crees = []
  const m = new THREE.Matrix4()
  for (const liste of groupes.values()) {
    if (liste.length < minimum) continue
    const [premier] = liste
    const instances = new THREE.InstancedMesh(premier.geometry, premier.material, liste.length)
    instances.name = `${premier.name || "statique"}×${liste.length}`
    instances.castShadow = premier.castShadow
    instances.receiveShadow = premier.receiveShadow
    instances.renderOrder = premier.renderOrder
    // Partagé : géométrie et matériau restent ceux du cache. Sinon, libérés avec la salle.
    instances.userData.partage = !!premier.userData.partage
    liste.forEach((mesh, i) => {
      instances.setMatrixAt(i, m.multiplyMatrices(inverse, mesh.matrixWorld))
      mesh.removeFromParent()
    })
    instances.instanceMatrix.needsUpdate = true
    instances.computeBoundingSphere()
    instances.computeBoundingBox()
    instances.matrixAutoUpdate = false
    racine.add(instances)
    instances.updateMatrixWorld(true)
    crees.push(instances)
  }
  return crees
}
