import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js"

/** URL d'un asset de public/theme/jeu/assets/, valable en dev comme en production. */
export function assetUrl(chemin) {
  return (import.meta.env.DEV ? "/" : "./assets/") + chemin
}

/** Dossier d'un chemin d'asset (pour les ressources externes éventuelles d'un GLB). */
function dossierDe(url) {
  return url.slice(0, url.lastIndexOf("/") + 1)
}

/**
 * Charge les modèles GLB (compressés meshopt) avec suivi de progression.
 *
 * - `cache` : modèles analysés (mémoire GPU), par salle, libérés quand on la quitte.
 * - `bruts` : fichiers GLB téléchargés mais pas encore analysés (préchargement des
 *   salles voisines en arrière-plan, sans coût GPU). Ils rendent le changement de
 *   salle quasi instantané.
 * - Les chargements en cours sont dédupliqués (un même fichier n'est jamais demandé deux fois).
 */
export class AssetLoader {
  constructor() {
    this.manager = new THREE.LoadingManager()
    this.gltf = new GLTFLoader(this.manager)
    this.gltf.setMeshoptDecoder(MeshoptDecoder)
    this.cache = new Map()
    /** @type {Map<string, ArrayBuffer>} */
    this.bruts = new Map()
    /** @type {Map<string, Promise<ArrayBuffer>>} téléchargements en cours */
    this.telechargements = new Map()
    /** @type {Map<string, Promise<unknown>>} analyses en cours */
    this.enCours = new Map()
    /** Chemins à ne pas libérer (modèles nécessaires à la salle suivante). */
    this.garder = new Set()
  }

  /**
   * Télécharge un GLB (sans l'analyser) avec progression en octets.
   * @param {string} chemin
   * @param {(charge: number, total: number) => void} [surOctets]
   * @returns {Promise<ArrayBuffer>}
   */
  telecharger(chemin, surOctets) {
    const brut = this.bruts.get(chemin)
    if (brut) {
      surOctets?.(brut.byteLength, brut.byteLength)
      return Promise.resolve(brut)
    }
    let promesse = this.telechargements.get(chemin)
    if (!promesse) {
      const ecouteurs = new Set()
      promesse = (async () => {
        const reponse = await fetch(assetUrl(chemin))
        if (!reponse.ok) throw new Error(`${reponse.status} ${chemin}`)
        const total = Number(reponse.headers.get("content-length")) || 0
        if (!reponse.body || !total) {
          const tampon = await reponse.arrayBuffer()
          for (const f of ecouteurs) f(tampon.byteLength, tampon.byteLength)
          return tampon
        }
        const lecteur = reponse.body.getReader()
        const tampon = new Uint8Array(total)
        let charge = 0
        for (;;) {
          const { done, value } = await lecteur.read()
          if (done) break
          if (charge + value.length > tampon.length) {
            // content-length inexact (compression) : on repasse en mode simple
            const plus = new Uint8Array(Math.max(tampon.length * 2, charge + value.length))
            plus.set(tampon.subarray(0, charge))
            plus.set(value, charge)
            charge += value.length
            return await finirLecture(lecteur, plus, charge)
          }
          tampon.set(value, charge)
          charge += value.length
          for (const f of ecouteurs) f(charge, total)
        }
        return tampon.buffer.slice(0, charge)
      })()
        .then((tampon) => {
          this.bruts.set(chemin, tampon)
          return tampon
        })
        .finally(() => this.telechargements.delete(chemin))
      promesse.ecouteurs = ecouteurs
      this.telechargements.set(chemin, promesse)
    }
    if (surOctets) promesse.ecouteurs?.add(surOctets)
    return promesse
  }

  /** Préchargement en arrière-plan : télécharge sans analyser. Les erreurs sont ignorées. */
  async precharger(chemins) {
    for (const chemin of chemins) {
      if (this.cache.has(chemin) || this.bruts.has(chemin)) continue
      try {
        await this.telecharger(chemin)
      } catch {
        /* le vrai chargement réessaiera */
      }
    }
  }

  /** Télécharge (si besoin) puis analyse un modèle. Dédupliqué. */
  charger(chemin, surOctets) {
    if (this.cache.has(chemin)) return Promise.resolve(this.cache.get(chemin))
    let promesse = this.enCours.get(chemin)
    if (!promesse) {
      promesse = (async () => {
        const url = assetUrl(chemin)
        const tampon = await this.telecharger(chemin, surOctets)
        const gltf = await this.gltf.parseAsync(tampon, dossierDe(url))
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true
            o.receiveShadow = true
          }
        })
        // Le fichier brut reste en mémoire (quelques Mo) : revenir dans la salle
        // ne redemande rien au réseau.
        this.cache.set(chemin, gltf)
        return gltf
      })().finally(() => this.enCours.delete(chemin))
      this.enCours.set(chemin, promesse)
    } else if (surOctets) {
      this.telechargements.get(chemin)?.ecouteurs?.add(surOctets)
    }
    return promesse
  }

  /**
   * @param {string[]} chemins chemins relatifs à assets/ (ex. "models/robot.glb")
   * @param {(ratio: number) => void} [surProgression] progression pondérée par la taille des fichiers
   */
  async chargerTout(chemins, surProgression) {
    const aCharger = [...new Set(chemins)].filter((c) => !this.cache.has(c))
    if (aCharger.length === 0) {
      surProgression?.(1)
      return
    }
    // Téléchargement = 85 % du travail, analyse (décodage meshopt) = 15 %
    const octets = new Map(aCharger.map((c) => [c, { charge: 0, total: 0, analyse: false }]))
    const signaler = () => {
      let somme = 0
      let connus = 0
      let totalConnu = 0
      for (const e of octets.values()) {
        if (e.total) {
          connus++
          totalConnu += e.total
        }
      }
      const tailleMoyenne = connus ? totalConnu / connus : 1
      let total = 0
      for (const e of octets.values()) {
        const poids = e.total || tailleMoyenne
        total += poids
        const dl = e.total ? e.charge / e.total : 0
        somme += poids * (e.analyse ? 1 : dl * 0.85)
      }
      surProgression?.(total ? Math.min(1, somme / total) : 0)
    }
    await Promise.all(
      aCharger.map(async (chemin) => {
        const etat = octets.get(chemin)
        await this.charger(chemin, (charge, total) => {
          etat.charge = charge
          etat.total = total
          signaler()
        })
        etat.analyse = true
        if (!etat.total) etat.total = 1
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

  /** Libère de la mémoire GPU les modèles donnés (sauf ceux de `garder`). */
  liberer(chemins) {
    for (const chemin of chemins) {
      if (this.garder.has(chemin)) continue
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

async function finirLecture(lecteur, tampon, charge) {
  for (;;) {
    const { done, value } = await lecteur.read()
    if (done) break
    if (charge + value.length > tampon.length) {
      const plus = new Uint8Array(Math.max(tampon.length * 2, charge + value.length))
      plus.set(tampon.subarray(0, charge))
      tampon = plus
    }
    tampon.set(value, charge)
    charge += value.length
  }
  return tampon.buffer.slice(0, charge)
}

export function libererMateriau(materiau) {
  for (const valeur of Object.values(materiau)) {
    if (valeur && valeur.isTexture) valeur.dispose()
  }
  // Shaders personnalisés : leurs textures sont dans les uniforms, pas sur le matériau
  if (materiau.uniforms) {
    for (const { value } of Object.values(materiau.uniforms)) {
      if (value?.isTexture && !value.isRenderTargetTexture) value.dispose()
    }
  }
  materiau.dispose()
}

/** Libère tout ce qui n'est pas marqué comme partagé dans une hiérarchie d'objets. */
export function libererObjet(racine) {
  racine.traverse((o) => {
    // Lumières : leur carte d'ombres (render target 2048²) reste sinon en mémoire GPU après la salle
    if (o.isLight) o.dispose?.()
    if (o.userData.partage) return
    if (o.geometry) o.geometry.dispose()
    if (o.material) for (const m of [].concat(o.material)) libererMateriau(m)
  })
}
