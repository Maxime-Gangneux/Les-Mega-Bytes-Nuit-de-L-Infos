import * as THREE from "three"

/**
 * Collisions simples sur le plan XZ : le joueur est un cercle, les obstacles des boîtes AABB.
 */

/** Crée une boîte de collision à partir d'un centre et d'une taille (x, z). */
export function boite(cx, cz, largeur, profondeur) {
  return new THREE.Box3(
    new THREE.Vector3(cx - largeur / 2, 0, cz - profondeur / 2),
    new THREE.Vector3(cx + largeur / 2, 3, cz + profondeur / 2),
  )
}

/** Boîte de collision englobant un objet 3D (déjà placé dans la scène). */
export function boiteDepuisObjet(objet, marge = 0) {
  objet.updateWorldMatrix(true, true)
  const b = new THREE.Box3().setFromObject(objet)
  b.expandByVector(new THREE.Vector3(marge, 0, marge))
  return b
}

/**
 * Repousse un cercle hors des boîtes. Modifie `position` en place.
 * @param {THREE.Vector3} position
 * @param {number} rayon
 * @param {THREE.Box3[]} boites
 */
export function resoudreCollisions(position, rayon, boites) {
  for (let iteration = 0; iteration < 2; iteration++) {
    for (const b of boites) {
      const px = THREE.MathUtils.clamp(position.x, b.min.x, b.max.x)
      const pz = THREE.MathUtils.clamp(position.z, b.min.z, b.max.z)
      let dx = position.x - px
      let dz = position.z - pz
      const d2 = dx * dx + dz * dz
      if (d2 >= rayon * rayon) continue
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2)
        position.x = px + (dx / d) * rayon
        position.z = pz + (dz / d) * rayon
      } else {
        // Centre à l'intérieur de la boîte : on sort par le côté le plus proche
        const gauche = position.x - b.min.x
        const droite = b.max.x - position.x
        const avant = position.z - b.min.z
        const arriere = b.max.z - position.z
        const m = Math.min(gauche, droite, avant, arriere)
        if (m === gauche) position.x = b.min.x - rayon
        else if (m === droite) position.x = b.max.x + rayon
        else if (m === avant) position.z = b.min.z - rayon
        else position.z = b.max.z + rayon
        dx = dz = 0
      }
    }
  }
}

/**
 * Part libre d'un segment sur le plan XZ (0 à 1) avant de toucher la première boîte.
 * @param {{x:number,z:number}} depart
 * @param {{x:number,z:number}} arrivee
 * @param {THREE.Box3[]} boites
 */
export function fractionLibre(depart, arrivee, boites) {
  const dx = arrivee.x - depart.x
  const dz = arrivee.z - depart.z
  let tMin = 1
  for (const b of boites) {
    let t0 = 0
    let t1 = 1
    for (const [p, d, min, max] of [
      [depart.x, dx, b.min.x, b.max.x],
      [depart.z, dz, b.min.z, b.max.z],
    ]) {
      if (Math.abs(d) < 1e-9) {
        if (p < min || p > max) t0 = 2
        continue
      }
      let a = (min - p) / d
      let c = (max - p) / d
      if (a > c) [a, c] = [c, a]
      t0 = Math.max(t0, a)
      t1 = Math.min(t1, c)
    }
    if (t0 <= t1 && t0 < tMin) tMin = t0
  }
  return tMin
}
