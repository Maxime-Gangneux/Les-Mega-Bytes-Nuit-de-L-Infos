import * as THREE from "three"

/**
 * Toiles et signalétique du musée, peintes dans des canvas.
 * Les cadres du pack « MuseumAsset » ont une toile séparée (PictureNImage) : on remplace son image
 * par une texture (les panneaux de l'exposition, voir panneaux.js).
 */

const POLICE = `"Nunito", "Segoe UI", system-ui, sans-serif`

/**
 * Remplace l'image d'une toile du pack par une texture, sur toute sa surface (UV planaires).
 * @param {THREE.Object3D} toile copie posée d'un « PictureNImage »
 * @param {(ratio: number) => THREE.Texture} fabrique reçoit le ratio largeur/hauteur de la toile
 */
export function habillerToile(toile, fabrique) {
  habillerToileDifferee(toile, fabrique)()
}

/**
 * Comme habillerToile, mais la peinture (dessin coûteux dans un canvas 1024 px) n'est faite
 * qu'à l'appel de la fonction renvoyée : on l'appelle quand la toile entre dans le champ de vision.
 * En attendant, la toile reçoit un aplat sombre.
 * @returns {() => void} peint la toile (sans effet au-delà du premier appel)
 */
export function habillerToileDifferee(toile, fabrique) {
  const aPeindre = []
  toile.traverse((o) => {
    if (!o.isMesh) return
    const geometrie = o.geometry.clone()
    geometrie.computeBoundingBox()
    const { min, max } = geometrie.boundingBox
    const p = geometrie.attributes.position
    const uv = new Float32Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = (p.getX(i) - min.x) / (max.x - min.x)
      uv[i * 2 + 1] = (p.getY(i) - min.y) / (max.y - min.y)
    }
    geometrie.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
    o.geometry = geometrie
    // Même programme de shader avant et après la peinture (carte 1×1) : pas de recompilation
    o.material = new THREE.MeshBasicMaterial({ map: textureAttente(), toneMapped: true })
    o.userData.partage = false
    aPeindre.push([o, (max.x - min.x) / (max.y - min.y)])
  })
  let peinte = false
  return () => {
    if (peinte) return
    peinte = true
    for (const [o, ratio] of aPeindre) {
      // Légèrement auto-éclairée, comme une toile sous son spot
      o.material.map = fabrique(ratio)
      o.material.color.setScalar(0.92)
    }
  }
}

let _attente = null
/** Texture 1×1 sombre affichée sur une toile pas encore peinte. */
function textureAttente() {
  if (!_attente) {
    _attente = new THREE.DataTexture(new Uint8Array([42, 33, 64, 255]), 1, 1)
    _attente.colorSpace = THREE.SRGBColorSpace
    _attente.needsUpdate = true
  }
  return _attente
}

/**
 * Affiche de signalétique (panneaux d'exposition) : titre, sous-titre, pictogramme et flèche.
 * @returns {THREE.Mesh} plan de largeur × hauteur (m), face vers +Z
 */
export function creerAffiche({ titre, sousTitre = "", couleur = "#ffd36e", picto = "", fleche = "", largeur = 0.82, hauteur = 1.18, lignes = [] }) {
  const canvas = document.createElement("canvas")
  canvas.width = 512
  canvas.height = Math.round((512 * hauteur) / largeur)
  const ctx = canvas.getContext("2d")
  const w = canvas.width
  const h = canvas.height
  const fond = ctx.createLinearGradient(0, 0, 0, h)
  fond.addColorStop(0, "#241a3a")
  fond.addColorStop(1, "#140e24")
  ctx.fillStyle = fond
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = couleur
  ctx.lineWidth = 10
  ctx.strokeRect(18, 18, w - 36, h - 36)
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  if (picto) {
    ctx.font = `${Math.round(w * 0.3)}px ${POLICE}`
    ctx.fillText(picto, w / 2, h * 0.26)
  }
  ctx.fillStyle = couleur
  ctx.font = `800 ${Math.round(w * 0.11)}px ${POLICE}`
  ctx.fillText(titre, w / 2, picto ? h * 0.5 : h * 0.2)
  ctx.fillStyle = "#e8defa"
  ctx.font = `600 ${Math.round(w * 0.055)}px ${POLICE}`
  if (sousTitre) ctx.fillText(sousTitre, w / 2, picto ? h * 0.6 : h * 0.3)
  lignes.forEach((ligne, i) => {
    ctx.textAlign = "left"
    ctx.font = `600 ${Math.round(w * 0.05)}px ${POLICE}`
    ctx.fillStyle = ligne.couleur ?? "#e8defa"
    ctx.fillText(ligne.texte, w * 0.12, h * (0.42 + i * 0.09))
  })
  if (fleche) {
    ctx.textAlign = "center"
    ctx.fillStyle = couleur
    ctx.font = `800 ${Math.round(w * 0.2)}px ${POLICE}`
    ctx.fillText(fleche, w / 2, h * 0.8)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const affiche = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), new THREE.MeshBasicMaterial({ map: texture }))
  affiche.material.color.setScalar(0.95)
  return affiche
}
