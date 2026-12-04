import * as THREE from "three"

import { COLLECTIONS, QUOTIDIEN, SLOGAN } from "./quotidien.js"

/**
 * Panneaux de l'exposition « Musée 2046 », peints dans des canvas et posés dans les cadres du pack
 * (à la place des anciennes peintures cosmiques). Chaque panneau s'adapte aux proportions de son cadre.
 */

const POLICE = `"Nunito", "Segoe UI", system-ui, sans-serif`

/** Coupe un texte en lignes qui tiennent dans `largeur` (police déjà réglée sur ctx). */
function couper(ctx, texte, largeur) {
  const lignes = []
  let ligne = ""
  for (const mot of texte.split(" ")) {
    const essai = ligne ? `${ligne} ${mot}` : mot
    if (ctx.measureText(essai).width > largeur && ligne) {
      lignes.push(ligne)
      ligne = mot
    } else ligne = essai
  }
  if (ligne) lignes.push(ligne)
  return lignes
}

/** Écrit un paragraphe et renvoie la position verticale suivante. */
function paragraphe(ctx, texte, x, y, largeur, taille, { poids = 600, couleur = "#e8e2f7", interligne = 1.35, italique = false } = {}) {
  ctx.font = `${italique ? "italic " : ""}${poids} ${taille}px ${POLICE}`
  ctx.fillStyle = couleur
  for (const ligne of couper(ctx, texte, largeur)) {
    ctx.fillText(ligne, x, y)
    y += taille * interligne
  }
  return y
}

/** Fond commun : bleu nuit, quadrillage léger, bandeau de couleur, filet du musée. */
function fond(ctx, w, h, couleur) {
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, "#161033")
  g.addColorStop(1, "#0a0718")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = "rgba(255,255,255,0.035)"
  ctx.lineWidth = 1
  const pas = Math.round(Math.min(w, h) / 24)
  for (let x = 0; x < w; x += pas) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = 0; y < h; y += pas) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  const halo = ctx.createRadialGradient(w * 0.85, h * 0.1, 0, w * 0.85, h * 0.1, Math.max(w, h) * 0.7)
  halo.addColorStop(0, `${couleur}33`)
  halo.addColorStop(1, `${couleur}00`)
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = couleur
  ctx.fillRect(0, 0, w, Math.max(6, h * 0.012))
}

/** Pied de panneau : nom de l'exposition. */
function pied(ctx, w, h, u) {
  ctx.font = `800 ${u * 0.62}px ${POLICE}`
  ctx.fillStyle = "rgba(232,226,247,0.45)"
  ctx.textAlign = "left"
  ctx.fillText("MUSÉE 2046 · LES ARCHIVES DE NOTRE CIVILISATION", u * 1.4, h - u * 1.1)
}

function surtitre(ctx, texte, x, y, u, couleur) {
  ctx.font = `900 ${u * 0.8}px ${POLICE}`
  ctx.fillStyle = couleur
  ctx.fillText(texte.toUpperCase(), x, y)
}

// ---------- Les panneaux ----------

const PANNEAUX = {
  /** Une collection et la liste de ses pièces. */
  collection(ctx, w, h, { cle, accroche }) {
    const c = COLLECTIONS[cle]
    const u = Math.min(w, h) / 20
    fond(ctx, w, h, c.couleur)
    ctx.textAlign = "left"
    ctx.textBaseline = "alphabetic"
    const x = u * 1.4
    const largeur = w - u * 2.8
    surtitre(ctx, `Collection ${c.numero}`, x, u * 2.6, u, c.couleur)
    let y = paragraphe(ctx, c.nom, x, u * 4.4, largeur, u * 1.55, { poids: 900, couleur: "#ffffff", interligne: 1.1 })
    y = paragraphe(ctx, accroche, x, y + u * 0.4, largeur, u * 0.78, { couleur: "#bfb3e6", italique: true })
    y += u * 0.6
    const pieces = Object.values(QUOTIDIEN).filter((f) => f.cartel.collection.startsWith(`Collection ${c.numero}`))
    const pasLigne = Math.min(u * 1.5, (h - y - u * 2.6) / Math.max(1, pieces.length))
    for (const f of pieces) {
      const numero = f.cartel.numero.replace("N° ", "")
      ctx.font = `900 ${pasLigne * 0.5}px ${POLICE}`
      ctx.fillStyle = c.couleur
      ctx.fillText(numero, x, y + pasLigne * 0.6)
      ctx.font = `700 ${pasLigne * 0.5}px ${POLICE}`
      ctx.fillStyle = "#f3eeff"
      ctx.fillText(f.cartel.titre, x + pasLigne * 1.5, y + pasLigne * 0.6, largeur - pasLigne * 1.5)
      ctx.fillStyle = "rgba(255,255,255,0.08)"
      ctx.fillRect(x, y + pasLigne * 0.85, largeur, 1)
      y += pasLigne
    }
    if (cle === "speciale") satellite(ctx, w * 0.5, y + (h - y - u * 2) * 0.5, Math.min(w, h - y) * 0.28, c.couleur)
    pied(ctx, w, h, u)
  },

  /** Frise chronologique 2026 → 2046, avec les dates des récits du musée. */
  frise(ctx, w, h) {
    const u = Math.min(w, h) / 20
    fond(ctx, w, h, "#ffd36e")
    ctx.textBaseline = "alphabetic"
    ctx.textAlign = "left"
    const x = u * 1.4
    surtitre(ctx, "De 2026 à 2046", x, u * 2.6, u, "#ffd36e")
    const finTitre = paragraphe(ctx, "Vingt ans d'objets, d'habitudes et d'inventions.", x, u * 4.3, w - u * 2.8, u * 1.1, { poids: 900, couleur: "#ffffff", interligne: 1.15 })
    const etapes = [
      ["2026", "Le smartphone, le gobelet et le sac sont partout", "#ffb45a"],
      ["2038", "Premières batteries réparables (n°\u00a0009)", "#5ee6ff"],
      ["2040", "Les lunettes connectées entrent dans le quotidien (n°\u00a0012)", "#5ee6ff"],
      ["2041", "Bouteilles intelligentes dans les écoles (n°\u00a0008)", "#5ee6ff"],
      ["2042", "Stations de réparation robotisées (n°\u00a0010)", "#5ee6ff"],
      ["2043", "Cartes météo vivantes dans les villes (n°\u00a0013)", "#5ee6ff"],
      ["2045", "Programme de conservation des souvenirs (n°\u00a0014)", "#5ee6ff"],
      ["2046", "Ouverture du Musée 2046", "#c9a6ff"],
    ]
    const haut = finTitre + u * 0.9
    const bas = h - u * 2.6
    const pas = (bas - haut) / (etapes.length - 1)
    const axe = x + u * 1.3
    ctx.strokeStyle = "rgba(255,211,110,0.5)"
    ctx.lineWidth = Math.max(2, u * 0.12)
    ctx.beginPath()
    ctx.moveTo(axe, haut)
    ctx.lineTo(axe, bas)
    ctx.stroke()
    etapes.forEach(([annee, texte, couleur], i) => {
      const y = haut + i * pas
      ctx.fillStyle = couleur
      ctx.beginPath()
      ctx.arc(axe, y, u * 0.32, 0, Math.PI * 2)
      ctx.fill()
      ctx.font = `900 ${u * 0.85}px ${POLICE}`
      ctx.fillText(annee, axe + u * 0.8, y + u * 0.3)
      // Le texte de l'étape passe à la ligne si le cadre est étroit
      const taille = Math.min(u * 0.72, pas * 0.34)
      paragraphe(ctx, texte, axe + u * 3.4, y + u * 0.28, w - axe - u * 4.4, taille, { interligne: 1.2 })
    })
    pied(ctx, w, h, u)
  },

  /** Panneau de texte : titre et paragraphes. */
  texte(ctx, w, h, { surtitre: sur, titre, paragraphes, couleur = "#c9a6ff" }) {
    const u = Math.min(w, h) / 20
    fond(ctx, w, h, couleur)
    ctx.textAlign = "left"
    ctx.textBaseline = "alphabetic"
    const x = u * 1.4
    const largeur = w - u * 2.8
    surtitre(ctx, sur, x, u * 2.6, u, couleur)
    let y = paragraphe(ctx, titre, x, u * 4.4, largeur, u * 1.4, { poids: 900, couleur: "#ffffff", interligne: 1.1 })
    y += u * 0.5
    for (const p of paragraphes) y = paragraphe(ctx, p, x, y + u * 0.5, largeur, u * 0.82) + u * 0.2
    pied(ctx, w, h, u)
  },

  /** Archives sonores : onde sonore et invitation à écouter. */
  archives(ctx, w, h) {
    const u = Math.min(w, h) / 20
    const couleur = "#ff8fc7"
    fond(ctx, w, h, couleur)
    ctx.textAlign = "left"
    ctx.textBaseline = "alphabetic"
    const x = u * 1.4
    const largeur = w - u * 2.8
    surtitre(ctx, "Archives sonores", x, u * 2.6, u, couleur)
    let y = paragraphe(ctx, "Ils ont connu ces objets", x, u * 4.4, largeur, u * 1.4, { poids: 900, couleur: "#ffffff", interligne: 1.1 })
    // Onde sonore
    const milieu = y + u * 2.6
    ctx.fillStyle = couleur
    const barres = Math.floor(largeur / (u * 0.55))
    for (let i = 0; i < barres; i++) {
      const amplitude = (0.25 + 0.75 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21))) * u * 1.8
      ctx.fillRect(x + i * u * 0.55, milieu - amplitude, u * 0.3, amplitude * 2)
    }
    y = milieu + u * 3
    y = paragraphe(ctx, "Chaque pièce du musée a son archive audio : le témoignage d'une personne de son époque.", x, y, largeur, u * 0.82)
    y = paragraphe(ctx, "Approche-toi d'un objet et demande à Bip : il te lit son cartel, puis te fait écouter l'archive.", x, y + u * 0.5, largeur, u * 0.82)
    paragraphe(ctx, "Témoignages reconstitués et fictifs.", x, y + u * 0.6, largeur, u * 0.7, { couleur: "#bfb3e6", italique: true })
    pied(ctx, w, h, u)
  },

  /** Devise du musée, sur la façade de la mezzanine. */
  slogan(ctx, w, h) {
    const u = Math.min(w, h) / 12
    fond(ctx, w, h, "#ffd36e")
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `900 ${u * 0.7}px ${POLICE}`
    ctx.fillStyle = "#ffd36e"
    ctx.fillText("MUSÉE 2046", w / 2, h * 0.2)
    ctx.font = `700 ${u * 0.5}px ${POLICE}`
    ctx.fillStyle = "#bfb3e6"
    ctx.fillText("Les archives de notre civilisation", w / 2, h * 0.31)
    const [hier, demain] = SLOGAN.split(". ")
    ctx.font = `italic 900 ${u * 1.05}px ${POLICE}`
    ctx.fillStyle = "#ffffff"
    ctx.fillText(`« ${hier}.`, w / 2, h * 0.53, w * 0.92)
    ctx.fillText(`${demain} »`, w / 2, h * 0.72, w * 0.92)
  },
}

/** Petit satellite stylisé (panneau de la collection 03). */
function satellite(ctx, cx, cy, taille, couleur) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.35)
  ctx.fillStyle = "#2b4a8f"
  ctx.strokeStyle = couleur
  ctx.lineWidth = Math.max(2, taille * 0.02)
  for (const s of [-1, 1]) {
    ctx.fillRect(s > 0 ? taille * 0.22 : -taille * 0.92, -taille * 0.18, taille * 0.7, taille * 0.36)
    ctx.strokeRect(s > 0 ? taille * 0.22 : -taille * 0.92, -taille * 0.18, taille * 0.7, taille * 0.36)
  }
  ctx.fillStyle = "#c9c2d8"
  ctx.fillRect(-taille * 0.2, -taille * 0.26, taille * 0.4, taille * 0.52)
  ctx.beginPath()
  ctx.moveTo(0, -taille * 0.26)
  ctx.lineTo(0, -taille * 0.5)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, -taille * 0.56, taille * 0.08, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/**
 * Texture d'un panneau, aux proportions du cadre.
 * @param {{ type: keyof typeof PANNEAUX } & Record<string, unknown>} contenu
 * @param {number} ratio largeur / hauteur du cadre
 */
export function peindrePanneau(contenu, ratio) {
  const largeur = ratio >= 1 ? 1024 : Math.round(1024 * ratio)
  const hauteur = ratio >= 1 ? Math.round(1024 / ratio) : 1024
  const canvas = document.createElement("canvas")
  canvas.width = largeur
  canvas.height = hauteur
  PANNEAUX[contenu.type](canvas.getContext("2d"), largeur, hauteur, contenu)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
