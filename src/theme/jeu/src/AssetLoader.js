import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js"

/** URL d'un asset de public/theme/jeu/assets/, valable en dev comme en production. */
export function assetUrl(chemin) {
  return (import.meta.env.DEV ? "/" : "./assets/") + chemin
}

/**
 * Charge les modèles GLB (compressés meshopt) avec suivi de progression.
 * Les modèles sont mis en cache par salle et libérés quand on la quitte.
 */
export class AssetLoader {
  constructor() {
    this.manager = new THREE.LoadingManager()
    this.gltf = new GLTFLoader(this.manager)
    this.gltf.setMeshoptDecoder(MeshoptDecoder)
    this.cache = new Map()
  }

  /**
   * @param {string[]} chemins chemins relatifs à assets/ (ex. "models/robot.glb")
   * @param {(ratio: number) => void} [surProgression]
   */
  async chargerTout(chemins, surProgression) {
    const aCharger = chemins.filter((c) => !this.cache.has(c))
    if (aCharger.length === 0) {
      surProgression?.(1)
      return
    }
    const progression = new Map(aCharger.map((c) => [c, 0]))
    const signaler = () => {
      let total = 0
      for (const v of progression.values()) total += v
      surProgression?.(total / aCharger.length)
    }
    await Promise.all(
      aCharger.map(async (chemin) => {
        const gltf = await this.gltf.loadAsync(assetUrl(chemin), (e) => {
          if (e.total) progression.set(chemin, e.loaded / e.total)
          signaler()
        })
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true
            o.receiveShadow = true
          }
        })
        this.cache.set(chemin, gltf)
        progression.set(chemin, 1)
        signaler()
      }),
    )
  }

  /** Copie d'un modèle chargé (géométries et matériaux partagés avec le cache). */
  instance(chemin) {
    const gltf = this.cache.get(chemin)
    if (!gltf) throw new Error(`Modèle non chargé : ${chemin}`)
    const copie = cloneSkinned(gltf.scene)
    copie.traverse((o) => {
      o.userData.partage = true
    })
    return copie
  }

  animations(chemin) {
    return this.cache.get(chemin)?.animations ?? []
  }

  /** Libère de la mémoire GPU les modèles donnés. */
  liberer(chemins) {
    for (const chemin of chemins) {
      const gltf = this.cache.get(chemin)
      if (!gltf) continue
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return
        o.geometry.dispose()
        for (const m of [].concat(o.material)) libererMateriau(m)
      })
      this.cache.delete(chemin)
    }
  }
}

export function libererMateriau(materiau) {
  for (const valeur of Object.values(materiau)) {
    if (valeur && valeur.isTexture) valeur.dispose()
  }
  materiau.dispose()
}

/** Libère tout ce qui n'est pas marqué comme partagé dans une hiérarchie d'objets. */
export function libererObjet(racine) {
  racine.traverse((o) => {
    if (o.userData.partage) return
    if (o.geometry) o.geometry.dispose()
    if (o.material) for (const m of [].concat(o.material)) libererMateriau(m)
  })
}
