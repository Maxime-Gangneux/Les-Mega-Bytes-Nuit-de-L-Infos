import * as THREE from "three"

/**
 * Écrans de la salle de surveillance.
 *
 * Chaque écran d'un modèle du pack (matériau « Screens » des TV, moniteurs et portables)
 * est remplacé par un canvas qui affiche un contenu provisoire (caméras, plan, journaux…).
 * Plus tard, un vrai flux pourra y être branché avec `ecran.brancherTexture(texture)`,
 * par exemple la texture d'un WebGLRenderTarget filmant le labyrinthe.
 */

const POLICE = `"Nunito", "Segoe UI", system-ui, sans-serif`
const MONO = `ui-monospace, "SF Mono", Menlo, Consolas, monospace`
/** Heure affichée sur les caméras au chargement de la salle. */
const HEURE_DEPART = 2 * 3600 + 13 * 60 + 7

/**
 * Remplace l'écran d'un modèle par un canvas dessiné par `dessin`.
 * @param {THREE.Object3D} modele copie posée d'un TV / PC_Monitor / Laptop_Screen
 * @param {{ resolution?: number, dessin: (ctx: CanvasRenderingContext2D, w: number, h: number, temps: number, options: object) => void, options?: object, frequence?: number }} reglages
 */
export function brancherEcran(modele, { resolution = 512, dessin, options = {}, frequence = 2 }) {
  let mesh = null
  modele.traverse((o) => {
    if (o.isMesh && o.material?.name === "Screens") mesh = o
  })
  if (!mesh) throw new Error(`Aucun écran trouvé sur ${modele.name}`)

  // UV planaires : l'écran fait face à +Z, on projette x/y sur toute la dalle
  const geometrie = mesh.geometry.clone()
  geometrie.computeBoundingBox()
  const { min, max } = geometrie.boundingBox
  const positions = geometrie.attributes.position
  const uv = new Float32Array(positions.count * 2)
  for (let i = 0; i < positions.count; i++) {
    uv[i * 2] = (positions.getX(i) - min.x) / (max.x - min.x)
    uv[i * 2 + 1] = (positions.getY(i) - min.y) / (max.y - min.y)
  }
  geometrie.setAttribute("uv", new THREE.BufferAttribute(uv, 2))

  const ratio = (max.x - min.x) / (max.y - min.y)
  const canvas = document.createElement("canvas")
  canvas.width = resolution
  canvas.height = Math.round(resolution / ratio)
  const ctx = canvas.getContext("2d")
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const materiau = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })

  mesh.geometry = geometrie
  mesh.material = materiau
  // Géométrie et matériau propres à cet écran : ils seront libérés avec la salle
  mesh.userData.partage = false
  mesh.castShadow = false

  const ecran = {
    mesh,
    canvas,
    texture,
    materiau,
    options,
    actif: true,
    prochain: Math.random() / frequence,
    /** Redessine si nécessaire (appelé à chaque image). */
    update(temps) {
      if (!this.actif || temps < this.prochain) return
      this.prochain = temps + 1 / frequence
      dessin(ctx, canvas.width, canvas.height, temps, options)
      texture.needsUpdate = true
    },
    /** Branche un vrai flux (ex. renderTarget.texture) à la place du contenu provisoire. */
    brancherTexture(nouvelle) {
      this.actif = false
      materiau.map = nouvelle
      materiau.needsUpdate = true
    },
  }
  dessin(ctx, canvas.width, canvas.height, 0, options)
  return ecran
}

// ---------- Outils de dessin ----------

function heure(temps) {
  const s = Math.floor(HEURE_DEPART + temps)
  const hh = String(Math.floor(s / 3600) % 24).padStart(2, "0")
  const mm = String(Math.floor(s / 60) % 60).padStart(2, "0")
  const ss = String(s % 60).padStart(2, "0")
  return `${hh}:${mm}:${ss}`
}

/** Générateur pseudo-aléatoire reproductible. */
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

function texte(ctx, chaine, x, y, { taille = 16, couleur = "#d8f6ff", police = MONO, alignement = "left", gras = false } = {}) {
  ctx.font = `${gras ? "800" : "500"} ${taille}px ${police}`
  ctx.textAlign = alignement
  ctx.textBaseline = "top"
  ctx.fillStyle = couleur
  ctx.fillText(chaine, x, y)
}

/** Habillage commun d'un flux caméra : titre, REC clignotant, horodatage, lignes de balayage. */
function habillage(ctx, w, h, temps, { titre, rec = true, couleur = "#d8f6ff" }) {
  const t = Math.max(12, Math.round(h * 0.06))
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)"
  ctx.fillRect(0, 0, w, t * 1.8)
  texte(ctx, titre, t * 0.6, t * 0.4, { taille: t, couleur, gras: true })
  if (rec && Math.floor(temps * 1.5) % 2 === 0) {
    ctx.fillStyle = "#ff3b4a"
    ctx.beginPath()
    ctx.arc(w - t * 3.6, t * 0.9, t * 0.35, 0, Math.PI * 2)
    ctx.fill()
    texte(ctx, "REC", w - t * 3, t * 0.4, { taille: t, couleur: "#ff6b76", gras: true })
  }
  texte(ctx, heure(temps), t * 0.6, h - t * 1.5, { taille: t, couleur })
  // Lignes de balayage et vignettage
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)"
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1)
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75)
  v.addColorStop(0, "rgba(0,0,0,0)")
  v.addColorStop(1, "rgba(0,0,0,0.55)")
  ctx.fillStyle = v
  ctx.fillRect(0, 0, w, h)
}

function bruit(ctx, w, h, densite, alpha) {
  for (let i = 0; i < densite; i++) {
    const g = Math.floor(Math.random() * 255)
    ctx.fillStyle = `rgba(${g},${g},${g},${alpha})`
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1)
  }
}

/** Petit labyrinthe parfait (parcours en profondeur), reproductible. */
function genererLabyrinthe(colonnes, lignes, graine) {
  const rand = aleatoire(graine)
  // murs[y][x] = { n, s, e, o }
  const murs = Array.from({ length: lignes }, () => Array.from({ length: colonnes }, () => ({ n: true, s: true, e: true, o: true })))
  const vu = Array.from({ length: lignes }, () => Array(colonnes).fill(false))
  const pile = [[0, 0]]
  vu[0][0] = true
  const dirs = [
    [0, -1, "n", "s"],
    [0, 1, "s", "n"],
    [1, 0, "e", "o"],
    [-1, 0, "o", "e"],
  ]
  while (pile.length) {
    const [x, y] = pile[pile.length - 1]
    const voisins = dirs.filter(([dx, dy]) => {
      const nx = x + dx
      const ny = y + dy
      return nx >= 0 && ny >= 0 && nx < colonnes && ny < lignes && !vu[ny][nx]
    })
    if (!voisins.length) {
      pile.pop()
      continue
    }
    const [dx, dy, a, b] = voisins[Math.floor(rand() * voisins.length)]
    murs[y][x][a] = false
    murs[y + dy][x + dx][b] = false
    vu[y + dy][x + dx] = true
    pile.push([x + dx, y + dy])
  }
  return murs
}

const LABYRINTHE = genererLabyrinthe(14, 8, 42)
/** Emplacements des futures caméras dans le labyrinthe (colonne, ligne). */
const CAMERAS = [
  [1, 1],
  [5, 2],
  [9, 1],
  [12, 3],
  [3, 5],
  [7, 6],
  [11, 6],
]

// ---------- Contenus provisoires ----------

export const DESSINS = {
  /** Écran principal : affiche animée du Laser Game (la télé est jouable). */
  laser(ctx, w, h, temps) {
    ctx.fillStyle = "#020617"
    ctx.fillRect(0, 0, w, h)
    const pas = w / 16
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y * pas < h; y++) {
        const mur = (x * 7 + y * 13) % 5 < 2
        ctx.fillStyle = mur ? "#12324a" : "#07101f"
        ctx.fillRect(x * pas + 1, y * pas + 1, pas - 2, pas - 2)
      }
    }
    // Cône de lumière qui balaie le labyrinthe
    const angle = Math.sin(temps * 0.8) * 0.9
    const g = ctx.createRadialGradient(0, h / 2, 0, 0, h / 2, w)
    g.addColorStop(0, "rgba(56, 189, 248, 0.65)")
    g.addColorStop(1, "rgba(56, 189, 248, 0)")
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, h / 2)
    ctx.arc(0, h / 2, w, angle - 0.3, angle + 0.3)
    ctx.fill()
    ctx.fillStyle = "rgba(2, 6, 23, 0.72)"
    ctx.fillRect(0, h * 0.28, w, h * 0.48)
    ctx.shadowColor = "#d946ef"
    ctx.shadowBlur = 25
    texte(ctx, "LASER GAME", w / 2, h * 0.34, { taille: Math.round(h * 0.17), couleur: "#f5d0fe", police: POLICE, alignement: "center", gras: true })
    ctx.shadowBlur = 0
    if (Math.floor(temps * 1.4) % 2 === 0) {
      texte(ctx, "▶ APPROCHE-TOI POUR JOUER", w / 2, h * 0.6, { taille: Math.round(h * 0.07), couleur: "#fde68a", alignement: "center", gras: true })
    }
  },

  /** Écran principal : plan du labyrinthe, caméras et message d'attente du flux. */
  plan(ctx, w, h, temps, { titre = "LABYRINTHE · VUE GÉNÉRALE" }) {
    const fond = ctx.createLinearGradient(0, 0, 0, h)
    fond.addColorStop(0, "#04131f")
    fond.addColorStop(1, "#071d2e")
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, w, h)
    // Grille de fond
    ctx.strokeStyle = "rgba(80, 200, 255, 0.07)"
    ctx.lineWidth = 1
    for (let x = 0; x < w; x += w / 32) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += w / 32) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    // Plan
    const lignes = LABYRINTHE.length
    const colonnes = LABYRINTHE[0].length
    const marge = w * 0.08
    const cell = Math.min((w - marge * 2) / colonnes, (h - marge * 2.4) / lignes)
    const ox = (w - cell * colonnes) / 2
    const oy = (h - cell * lignes) / 2 + h * 0.03
    ctx.strokeStyle = "#5fd8ff"
    ctx.lineWidth = Math.max(2, cell * 0.08)
    ctx.lineCap = "round"
    ctx.shadowColor = "#3fb8ff"
    ctx.shadowBlur = 8
    ctx.beginPath()
    LABYRINTHE.forEach((ligne, y) =>
      ligne.forEach((c, x) => {
        const px = ox + x * cell
        const py = oy + y * cell
        if (c.n) {
          ctx.moveTo(px, py)
          ctx.lineTo(px + cell, py)
        }
        if (c.o) {
          ctx.moveTo(px, py)
          ctx.lineTo(px, py + cell)
        }
        if (y === lignes - 1 && c.s) {
          ctx.moveTo(px, py + cell)
          ctx.lineTo(px + cell, py + cell)
        }
        if (x === colonnes - 1 && c.e) {
          ctx.moveTo(px + cell, py)
          ctx.lineTo(px + cell, py + cell)
        }
      }),
    )
    ctx.stroke()
    ctx.shadowBlur = 0
    // Caméras : points pulsants avec leur numéro
    CAMERAS.forEach(([cx, cy], i) => {
      const px = ox + (cx + 0.5) * cell
      const py = oy + (cy + 0.5) * cell
      const pulse = 0.5 + 0.5 * Math.sin(temps * 3 + i)
      ctx.fillStyle = `rgba(255, 196, 70, ${0.25 + pulse * 0.35})`
      ctx.beginPath()
      ctx.arc(px, py, cell * (0.28 + pulse * 0.12), 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "#ffc446"
      ctx.beginPath()
      ctx.arc(px, py, cell * 0.12, 0, Math.PI * 2)
      ctx.fill()
      texte(ctx, `C${i + 1}`, px + cell * 0.18, py - cell * 0.45, { taille: Math.round(cell * 0.3), couleur: "#ffd98a", gras: true })
    })
    // Bandeau d'état
    const t = Math.round(h * 0.045)
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)"
    ctx.fillRect(0, h - t * 2.6, w, t * 2.6)
    const clignote = Math.floor(temps * 2) % 2 === 0
    texte(ctx, clignote ? "● EN ATTENTE DU SIGNAL" : "○ EN ATTENTE DU SIGNAL", w / 2, h - t * 2.05, {
      taille: t,
      couleur: "#ffb84d",
      alignement: "center",
      gras: true,
    })
    texte(ctx, "Laser Game · Escape Game — flux vidéo bientôt disponible", w / 2, h - t * 0.95, {
      taille: Math.round(t * 0.62),
      couleur: "#9fcfe6",
      alignement: "center",
      police: POLICE,
    })
    habillage(ctx, w, h, temps, { titre, rec: false })
  },

  /** Caméra de couloir (perspective centrale), en attendant le vrai rendu du labyrinthe. */
  couloir(ctx, w, h, temps, { titre, teinte = "#7dffb0", graine = 1 }) {
    const rand = aleatoire(graine)
    ctx.fillStyle = "#020806"
    ctx.fillRect(0, 0, w, h)
    const cx = w * (0.4 + rand() * 0.2)
    const cy = h * 0.5
    const scintille = 0.75 + Math.sin(temps * 7 + graine) * 0.05 + (Math.random() < 0.03 ? -0.3 : 0)
    ctx.globalAlpha = scintille
    ctx.strokeStyle = teinte
    ctx.lineWidth = 1.5
    // Cadres de portes successifs
    for (let i = 1; i <= 6; i++) {
      const k = Math.pow(0.62, i)
      const rw = w * 0.9 * k
      const rh = h * 1.0 * k
      ctx.globalAlpha = scintille * (0.25 + k)
      ctx.strokeRect(cx - rw / 2, cy - rh / 2, rw, rh)
    }
    ctx.globalAlpha = scintille * 0.6
    ctx.beginPath()
    for (const [x, y] of [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
    ]) {
      ctx.moveTo(x, y)
      ctx.lineTo(cx, cy)
    }
    // Lignes du sol
    for (let i = 1; i < 8; i++) {
      const y = cy + (h - cy) * Math.pow(i / 8, 2)
      const k = (y - cy) / (h - cy)
      ctx.moveTo(cx - (cx * k), y)
      ctx.lineTo(cx + (w - cx) * k, y)
    }
    ctx.stroke()
    // Passage latéral : un mur du labyrinthe
    ctx.fillStyle = teinte
    ctx.globalAlpha = 0.08 * scintille
    ctx.fillRect(rand() < 0.5 ? cx - w * 0.3 : cx + w * 0.12, cy - h * 0.2, w * 0.18, h * 0.4)
    ctx.globalAlpha = 1
    bruit(ctx, w, h, 220, 0.18)
    habillage(ctx, w, h, temps, { titre, couleur: "#c9ffe0" })
  },

  /** Neige : caméra sans signal. */
  neige(ctx, w, h, temps, { titre }) {
    ctx.fillStyle = "#111"
    ctx.fillRect(0, 0, w, h)
    bruit(ctx, w, h, w * 4, 0.55)
    const t = Math.round(h * 0.1)
    ctx.fillStyle = "rgba(0,0,0,0.6)"
    ctx.fillRect(w * 0.18, h / 2 - t, w * 0.64, t * 2)
    texte(ctx, "PAS DE SIGNAL", w / 2, h / 2 - t * 0.5, { taille: t, couleur: "#ffffff", alignement: "center", gras: true })
    habillage(ctx, w, h, temps, { titre, rec: false })
  },

  /** Tableau de bord : jauges et courbe d'activité. */
  graphes(ctx, w, h, temps, { titre = "RÉSEAU · ACTIVITÉ", couleur = "#59d6ff", graine = 3 }) {
    ctx.fillStyle = "#0a1020"
    ctx.fillRect(0, 0, w, h)
    const t = Math.round(h * 0.07)
    const haut = t * 2.2
    // Courbe
    ctx.strokeStyle = couleur
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i <= 40; i++) {
      const x = w * 0.06 + (w * 0.88 * i) / 40
      const y = haut + (h * 0.45) * (0.5 + 0.35 * Math.sin(i * 0.5 + temps * 1.3 + graine) * Math.cos(i * 0.17 + graine))
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    // Barres
    const n = 8
    for (let i = 0; i < n; i++) {
      const valeur = 0.3 + 0.6 * Math.abs(Math.sin(temps * 0.8 + i * 1.7 + graine))
      const bw = (w * 0.88) / n - 4
      const x = w * 0.06 + i * (bw + 4)
      const bh = h * 0.28 * valeur
      ctx.fillStyle = valeur > 0.8 ? "#ff8a5c" : couleur
      ctx.fillRect(x, h - t * 1.4 - bh, bw, bh)
    }
    texte(ctx, titre, t * 0.6, t * 0.5, { taille: t, couleur: "#e8f6ff", gras: true, police: POLICE })
    texte(ctx, `${(42 + Math.sin(temps) * 6).toFixed(1)} Mb/s`, w - t * 0.6, t * 0.5, { taille: t, couleur, alignement: "right" })
  },

  /** Journal des événements qui défile. */
  journal(ctx, w, h, temps, { titre = "JOURNAL DES ACCÈS", graine = 7 }) {
    ctx.fillStyle = "#06090f"
    ctx.fillRect(0, 0, w, h)
    const t = Math.max(10, Math.round(h * 0.075))
    texte(ctx, titre, t * 0.6, t * 0.5, { taille: t, couleur: "#ffd36e", gras: true, police: POLICE })
    const evenements = ["Porte B3 · badge OK", "Caméra C4 · mouvement", "Zone labyrinthe · verrouillée", "Ronde robot · RAS", "Casino · accès VIP", "Musée · alarme désactivée", "Serveur 2 · sauvegarde"]
    const decalage = Math.floor(temps / 2)
    const rand = aleatoire(graine)
    const lignes = Math.floor((h - t * 2.2) / (t * 1.3))
    for (let i = 0; i < lignes; i++) {
      const index = (decalage + i + Math.floor(rand() * 7)) % evenements.length
      const couleur = evenements[index].includes("mouvement") ? "#ff8a5c" : "#9fe8b8"
      texte(ctx, `${heure(temps - (lignes - i) * 37)}  ${evenements[index]}`, t * 0.6, t * 2.2 + i * t * 1.3, { taille: Math.round(t * 0.8), couleur })
    }
  },

  /** Plan de la station : musée, casino, salle de contrôle, labyrinthe. */
  carte(ctx, w, h, temps, { titre = "PLAN DE LA STATION" }) {
    ctx.fillStyle = "#0b0f1d"
    ctx.fillRect(0, 0, w, h)
    const t = Math.round(h * 0.07)
    const zones = [
      ["MUSÉE", 0.36, 0.28, 0.3, 0.26, "#ffd36e"],
      ["CASINO", 0.06, 0.32, 0.24, 0.2, "#ff5a6e"],
      ["CONTRÔLE", 0.72, 0.32, 0.22, 0.18, "#59d6ff"],
      ["LABYRINTHE", 0.3, 0.62, 0.44, 0.26, "#9dff7a"],
    ]
    for (const [nom, x, y, zw, zh, c] of zones) {
      ctx.strokeStyle = c
      ctx.lineWidth = 2
      ctx.strokeRect(x * w, y * h, zw * w, zh * h)
      ctx.fillStyle = c + "22"
      ctx.fillRect(x * w, y * h, zw * w, zh * h)
      texte(ctx, nom, (x + zw / 2) * w, (y + zh / 2) * h - t * 0.4, { taille: Math.round(t * 0.7), couleur: c, alignement: "center", gras: true, police: POLICE })
    }
    // Le robot, en salle de contrôle
    const pulse = 0.5 + 0.5 * Math.sin(temps * 4)
    ctx.fillStyle = `rgba(255,255,255,${0.4 + pulse * 0.6})`
    ctx.beginPath()
    ctx.arc(0.83 * w, 0.41 * h, 4 + pulse * 3, 0, Math.PI * 2)
    ctx.fill()
    texte(ctx, titre, t * 0.6, t * 0.5, { taille: t, couleur: "#e8f6ff", gras: true, police: POLICE })
  },
}
