import * as THREE from "three"

/**
 * Toiles et signalétique du musée, peintes dans des canvas.
 * Les cadres du pack « MuseumAsset » ont une toile séparée (PictureNImage) : on remplace
 * son image par une de ces peintures cosmiques, ou on garde la photo d'origine.
 */

const POLICE = `"Nunito", "Segoe UI", system-ui, sans-serif`

function aleatoire(graine) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function etoiles(ctx, w, h, rand, nombre, alpha = 1) {
  for (let i = 0; i < nombre; i++) {
    const r = rand() < 0.92 ? 0.6 + rand() * 1.2 : 1.8 + rand() * 1.6
    ctx.fillStyle = `rgba(255, ${235 + rand() * 20}, ${220 + rand() * 35}, ${alpha * (0.4 + rand() * 0.6)})`
    ctx.beginPath()
    ctx.arc(rand() * w, rand() * h, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function nuage(ctx, x, y, rayon, couleur, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rayon)
  g.addColorStop(0, couleur.replace("ALPHA", alpha))
  g.addColorStop(1, couleur.replace("ALPHA", 0))
  ctx.fillStyle = g
  ctx.fillRect(x - rayon, y - rayon, rayon * 2, rayon * 2)
}

/** Peintures cosmiques : chaque fonction peint une toile complète. */
const PEINTURES = {
  nebuleuse(ctx, w, h, rand) {
    ctx.fillStyle = "#0b0720"
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = "lighter"
    for (let i = 0; i < 26; i++) {
      const couleurs = ["rgba(255,90,170,ALPHA)", "rgba(110,80,255,ALPHA)", "rgba(80,200,255,ALPHA)", "rgba(255,180,90,ALPHA)"]
      const a = (i / 26) * Math.PI * 3
      const r = Math.min(w, h) * (0.08 + i * 0.012)
      nuage(ctx, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.7, Math.min(w, h) * (0.18 + rand() * 0.15), couleurs[i % 4], 0.16)
    }
    ctx.globalCompositeOperation = "source-over"
    etoiles(ctx, w, h, rand, 260)
  },

  systeme(ctx, w, h, rand) {
    const fond = ctx.createLinearGradient(0, 0, w, h)
    fond.addColorStop(0, "#101a3d")
    fond.addColorStop(1, "#05060f")
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, w, h)
    etoiles(ctx, w, h, rand, 160, 0.8)
    const cx = w * 0.22
    const cy = h * 0.55
    nuage(ctx, cx, cy, h * 0.5, "rgba(255,200,90,ALPHA)", 0.5)
    ctx.fillStyle = "#ffd36e"
    ctx.beginPath()
    ctx.arc(cx, cy, h * 0.13, 0, Math.PI * 2)
    ctx.fill()
    const planetes = [
      ["#7be0ff", 0.035],
      ["#ff8a5c", 0.05],
      ["#9dff7a", 0.04],
      ["#c9a6ff", 0.07],
      ["#ff5a9e", 0.03],
    ]
    planetes.forEach(([couleur, taille], i) => {
      const orbite = h * (0.25 + i * 0.16)
      ctx.strokeStyle = "rgba(255,255,255,0.15)"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(cx, cy, orbite * 1.6, orbite * 0.55, -0.1, 0, Math.PI * 2)
      ctx.stroke()
      const a = 0.4 + i * 0.9
      ctx.fillStyle = couleur
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * orbite * 1.6, cy + Math.sin(a) * orbite * 0.55, h * taille, 0, Math.PI * 2)
      ctx.fill()
    })
  },

  constellation(ctx, w, h, rand) {
    ctx.fillStyle = "#081232"
    ctx.fillRect(0, 0, w, h)
    etoiles(ctx, w, h, rand, 220, 0.7)
    // Une constellation en forme de petit robot (Bip !)
    const points = [
      [0.35, 0.25], [0.65, 0.25], [0.68, 0.5], [0.32, 0.5], [0.35, 0.25],
      [0.42, 0.37], [0.58, 0.37], [0.5, 0.25], [0.5, 0.12], [0.5, 0.5],
      [0.4, 0.75], [0.6, 0.75], [0.5, 0.5], [0.22, 0.42], [0.78, 0.42],
    ].map(([x, y]) => [x * w, y * h])
    const traits = [[0, 1], [1, 2], [2, 3], [3, 0], [7, 8], [9, 10], [9, 11], [3, 13], [2, 14]]
    ctx.strokeStyle = "rgba(160, 220, 255, 0.55)"
    ctx.lineWidth = 3
    ctx.setLineDash([10, 8])
    for (const [a, b] of traits) {
      ctx.beginPath()
      ctx.moveTo(...points[a])
      ctx.lineTo(...points[b])
      ctx.stroke()
    }
    ctx.setLineDash([])
    for (const [x, y] of points) {
      nuage(ctx, x, y, 22, "rgba(190,230,255,ALPHA)", 0.8)
      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  },

  aurore(ctx, w, h, rand) {
    const fond = ctx.createLinearGradient(0, 0, 0, h)
    fond.addColorStop(0, "#050b24")
    fond.addColorStop(1, "#16234a")
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, w, h)
    etoiles(ctx, w, h * 0.6, rand, 140, 0.8)
    ctx.globalCompositeOperation = "lighter"
    for (let bande = 0; bande < 3; bande++) {
      const couleur = ["rgba(80,255,170,ALPHA)", "rgba(120,140,255,ALPHA)", "rgba(255,110,200,ALPHA)"][bande]
      for (let x = 0; x < w; x += 6) {
        const y = h * (0.28 + bande * 0.08) + Math.sin(x * 0.012 + bande * 2) * h * 0.06
        const g = ctx.createLinearGradient(x, y - h * 0.22, x, y + h * 0.05)
        g.addColorStop(0, couleur.replace("ALPHA", 0))
        g.addColorStop(0.8, couleur.replace("ALPHA", 0.22))
        g.addColorStop(1, couleur.replace("ALPHA", 0))
        ctx.fillStyle = g
        ctx.fillRect(x, y - h * 0.22, 6, h * 0.27)
      }
    }
    ctx.globalCompositeOperation = "source-over"
    // Montagnes
    ctx.fillStyle = "#0a0f1f"
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w; x += w / 12) ctx.lineTo(x, h * (0.68 + rand() * 0.14))
    ctx.lineTo(w, h)
    ctx.fill()
  },

  trouNoir(ctx, w, h, rand) {
    ctx.fillStyle = "#04030a"
    ctx.fillRect(0, 0, w, h)
    etoiles(ctx, w, h, rand, 200, 0.6)
    const cx = w / 2
    const cy = h / 2
    const r = Math.min(w, h) * 0.16
    ctx.globalCompositeOperation = "lighter"
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(255, ${140 + i * 2}, ${60 + i}, 0.05)`
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.ellipse(cx, cy, r * (1.6 + i * 0.04), r * (0.42 + i * 0.012), -0.2, 0, Math.PI * 2)
      ctx.stroke()
    }
    nuage(ctx, cx, cy, r * 2.2, "rgba(255,170,90,ALPHA)", 0.35)
    ctx.globalCompositeOperation = "source-over"
    ctx.fillStyle = "#000"
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
    // Le cœur (le trou noir est amoureux)
    ctx.fillStyle = "#ff5a8a"
    ctx.font = `${Math.round(r * 0.6)}px ${POLICE}`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("♥", cx, cy)
  },

  portrait(ctx, w, h) {
    const fond = ctx.createLinearGradient(0, 0, 0, h)
    fond.addColorStop(0, "#5a3a2a")
    fond.addColorStop(1, "#2a1a14")
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, w, h)
    nuage(ctx, w / 2, h * 0.45, h * 0.45, "rgba(255,200,140,ALPHA)", 0.35)
    // Vieux robot, façon portrait classique
    ctx.fillStyle = "#b07a4a"
    ctx.fillRect(w * 0.3, h * 0.55, w * 0.4, h * 0.45)
    ctx.fillStyle = "#c98f5a"
    ctx.beginPath()
    ctx.roundRect(w * 0.27, h * 0.2, w * 0.46, h * 0.32, w * 0.06)
    ctx.fill()
    ctx.fillStyle = "#2a1a14"
    ctx.fillRect(w * 0.33, h * 0.27, w * 0.34, h * 0.15)
    ctx.fillStyle = "#7be0ff"
    for (const x of [0.42, 0.58]) {
      ctx.beginPath()
      ctx.arc(w * x, h * 0.345, w * 0.035, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = "#c98f5a"
    ctx.lineWidth = w * 0.015
    ctx.beginPath()
    ctx.moveTo(w * 0.5, h * 0.2)
    ctx.lineTo(w * 0.5, h * 0.1)
    ctx.stroke()
    ctx.fillStyle = "#ff8a5c"
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 0.09, w * 0.03, 0, Math.PI * 2)
    ctx.fill()
    // Craquelures du vernis
    ctx.strokeStyle = "rgba(0,0,0,0.12)"
    ctx.lineWidth = 1
    const rand = aleatoire(5)
    for (let i = 0; i < 60; i++) {
      const x = rand() * w
      const y = rand() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (rand() - 0.5) * 40, y + (rand() - 0.5) * 40)
      ctx.stroke()
    }
  },
}

/** Texture d'une peinture cosmique, aux proportions de la toile. */
export function peindre(type, ratio, graine = 1) {
  const largeur = ratio >= 1 ? 1024 : Math.round(1024 * ratio)
  const hauteur = ratio >= 1 ? Math.round(1024 / ratio) : 1024
  const canvas = document.createElement("canvas")
  canvas.width = largeur
  canvas.height = hauteur
  PEINTURES[type](canvas.getContext("2d"), largeur, hauteur, aleatoire(graine))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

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
