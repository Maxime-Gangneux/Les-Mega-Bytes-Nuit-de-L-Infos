import { CanvasTexture, SRGBColorSpace } from "three"

import { couleurDe, libelleNumero } from "../../data/roue"
import { C, CENTRE_Z, HAUTEUR, LARGEUR, zoneNumero, xCol, zRang } from "../../lib/tapis"

/** Pixels par unité de la scène. */
const ECHELLE = 190
const SYMBOLES = { rouge: "◆", noir: "●", vert: "★" } as const
const COULEURS = { rouge: "#b3121f", noir: "#15151a", vert: "#0d7a3a" } as const

/** Dessine le tapis de jeu : feutre vert, cases numérotées (couleur + symbole), chances extérieures. */
export function creerTextureTapis(): CanvasTexture | null {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(LARGEUR * ECHELLE)
  canvas.height = Math.round(HAUTEUR * ECHELLE)
  const ctx = canvas.getContext("2d")
  if (!ctx) return null

  const px = (x: number) => (x + LARGEUR / 2) * ECHELLE
  const pz = (z: number) => (z - (CENTRE_Z - HAUTEUR / 2)) * ECHELLE

  ctx.fillStyle = "#0b5d34"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.lineWidth = 3
  ctx.strokeStyle = "#e9e2c8"
  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"

  const rect = (x: number, z: number, l: number, p: number, fond?: string) => {
    const x0 = px(x - l / 2)
    const z0 = pz(z - p / 2)
    if (fond) {
      ctx.fillStyle = fond
      ctx.fillRect(x0, z0, l * ECHELLE, p * ECHELLE)
    }
    ctx.strokeRect(x0, z0, l * ECHELLE, p * ECHELLE)
  }
  const texte = (t: string, x: number, z: number, taille: number, couleur = "#ffffff") => {
    ctx.fillStyle = couleur
    ctx.font = `bold ${taille}px sans-serif`
    ctx.fillText(t, px(x), pz(z))
  }

  for (let n = 0; n <= 37; n++) {
    const zone = zoneNumero(n)
    const couleur = couleurDe(n)
    rect(zone.x, zone.z, zone.largeur, zone.profondeur, COULEURS[couleur])
    texte(libelleNumero(n), zone.x, zone.z - 0.05, 40)
    texte(SYMBOLES[couleur], zone.x, zone.z + 0.2, 24)
  }

  // « 2 contre 1 » (colonnes)
  for (const r of [0, 1, 2]) {
    rect(xCol(13), zRang(r), C, C)
    texte("2:1", xCol(13), zRang(r), 34)
  }
  // Douzaines
  ;["1re 12", "2e 12", "3e 12"].forEach((t, d) => {
    rect(xCol(4 * d + 2.5), zRang(3), 4 * C, C)
    texte(t, xCol(4 * d + 2.5), zRang(3), 36)
  })
  // Chances simples : le texte porte l'information, pas seulement la couleur
  const simples: [string, string][] = [
    ["MANQUE 1-18", "#ffffff"],
    ["PAIR", "#ffffff"],
    ["◆ ROUGE", "#ff7b7b"],
    ["● NOIR", "#ffffff"],
    ["IMPAIR", "#ffffff"],
    ["PASSE 19-36", "#ffffff"],
  ]
  simples.forEach(([t, couleur], j) => {
    rect(xCol(1.5 + 2 * j), zRang(4), 2 * C, C, j === 2 ? "#7a0f19" : j === 3 ? "#0f0f12" : undefined)
    texte(t, xCol(1.5 + 2 * j), zRang(4), 30, couleur)
  })

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Dessus d'un jeton : le chiffre de sa valeur, en plus de sa couleur. */
export function creerTextureJeton(valeur: number, fond: string, bord: string): CanvasTexture | null {
  const canvas = document.createElement("canvas")
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.fillStyle = fond
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = bord
  ctx.lineWidth = 8
  ctx.setLineDash([14, 10])
  ctx.beginPath()
  ctx.arc(64, 64, 52, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = "#ffffff"
  ctx.font = "bold 44px sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(String(valeur), 64, 66)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
