import * as THREE from "three"

/**
 * Objets exposés du musée : modèles GLB (modélisés dans Blender, fusée Kenney Space Kit)
 * et leurs petites animations. Chaque objet repose sur y = 0 (dessus du socle).
 */
export const MODELES_PIECES = ["statue", "planete", "vieux-robot", "cristal", "fusee", "tableau"].map(
  (id) => `models/musee/${id}.glb`,
)

/**
 * @param {string} id identifiant de la pièce
 * @param {import("../AssetLoader.js").AssetLoader} loader
 * @returns {{ objet: THREE.Object3D, animer: (dt: number, t: number) => void }}
 */
export function exposer(id, loader) {
  const objet = loader.instance(`models/musee/${id}.glb`)
  const trouver = (nom) => objet.getObjectByName(nom)
  const animation = ANIMATIONS[id]
  return { objet, animer: animation ? animation(objet, trouver) : () => {} }
}

const ANIMATIONS = {
  statue: (objet) => (dt) => {
    objet.rotation.y += dt * 0.35
  },

  planete: (objet, trouver) => {
    const planete = trouver("Planete")
    const lune = trouver("Lune")
    const anneau = trouver("Anneau")
    return (dt, t) => {
      if (planete) planete.rotation.y += dt * 0.4
      if (anneau) anneau.rotation.y += dt * 0.1
      if (lune) {
        const a = (t / 8) * Math.PI * 2
        lune.position.set(Math.cos(a) * 0.75, 0.78 + Math.sin(a * 2) * 0.08, Math.sin(a) * 0.75)
      }
    }
  },

  "vieux-robot": (objet, trouver) => {
    const tete = trouver("VR_Tete")
    return (dt, t) => {
      if (tete) tete.rotation.y = Math.sin(t * 0.7) * 0.6
    }
  },

  cristal: (objet, trouver) => {
    const cristal = trouver("Cristal")
    const materiaux = new Set()
    objet.traverse((o) => {
      if (o.isMesh && o.material?.name === "Cristal") materiaux.add(o.material)
    })
    const couleur = new THREE.Color()
    return (dt, t) => {
      if (cristal) {
        cristal.position.y = Math.sin(t * 1.6) * 0.05
        cristal.rotation.y += dt * 0.5
      }
      couleur.setHSL(0.78 + Math.sin(t * 0.4) * 0.1, 0.85, 0.55)
      for (const m of materiaux) {
        m.emissive.copy(couleur)
        m.emissiveIntensity = 1.4 + Math.sin(t * 2) * 0.4
      }
    }
  },

  fusee: (objet, trouver) => {
    const fusee = trouver("Fusee") ?? objet
    // Flamme du réacteur (effet)
    const flamme = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.32, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb347").multiplyScalar(2.5), transparent: true, opacity: 0.9 }),
    )
    flamme.rotation.x = Math.PI
    flamme.position.y = -0.16
    fusee.add(flamme)
    const baseY = fusee.position.y + 0.25
    return (dt, t) => {
      fusee.position.y = baseY + Math.sin(t * 2) * 0.06
      fusee.rotation.y += dt * 0.3
      flamme.scale.set(1, 0.75 + Math.random() * 0.5, 1)
    }
  },

  tableau: (objet, trouver) => {
    const toile = trouver("Toile")
    if (toile?.isMesh) {
      toile.material = new THREE.MeshStandardMaterial({ map: texturePeinture(), roughness: 0.8 })
    }
    return (dt, t) => {
      objet.rotation.y = Math.sin(t * 0.4) * 0.2
    }
  },
}

/** « La Nuit des Circuits » : ciel tourbillonnant peint dans un canvas. */
function texturePeinture() {
  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 320
  const ctx = canvas.getContext("2d")
  const fond = ctx.createLinearGradient(0, 0, 0, 320)
  fond.addColorStop(0, "#1b2a6b")
  fond.addColorStop(1, "#3a5ab0")
  ctx.fillStyle = fond
  ctx.fillRect(0, 0, 256, 320)
  ctx.lineWidth = 6
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = i % 3 ? "rgba(140,190,255,0.5)" : "rgba(255,230,140,0.6)"
    ctx.beginPath()
    ctx.arc((i * 53) % 256, 40 + ((i * 37) % 160), 10 + (i % 5) * 8, i, i + 2.5)
    ctx.stroke()
  }
  ctx.fillStyle = "#ffe48a"
  for (const [x, y, r] of [
    [190, 60, 22],
    [60, 90, 9],
    [120, 40, 7],
    [220, 150, 8],
  ]) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = "#13183a"
  ctx.beginPath()
  ctx.moveTo(0, 320)
  ctx.lineTo(0, 250)
  ctx.quadraticCurveTo(80, 210, 140, 240)
  ctx.quadraticCurveTo(200, 270, 256, 230)
  ctx.lineTo(256, 320)
  ctx.fill()
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.flipY = false // UV glTF
  return texture
}
