import { CanvasTexture, SRGBColorSpace } from "three"

import { NB_CASES, ORDRE_ROUE, couleurDe, libelleNumero } from "../../data/roue"
import { PAS_CASE } from "../../lib/trajectoire"

const TAILLE = 1024
const COULEURS = { rouge: "#b3121f", noir: "#15151a", vert: "#0d7a3a" } as const
/** Symbole sous le numéro : la couleur ne porte jamais seule l'information. */
const SYMBOLES = { rouge: "◆", noir: "●", vert: "★" } as const

/**
 * Disque des alvéoles dessiné une fois dans un canvas : 38 secteurs colorés, numéro + symbole.
 * L'angle α (sens trigonométrique) y est repéré comme dans la scène : x = cos α, y = sin α vers le haut.
 */
export function creerTextureRoue(): CanvasTexture | null {
  const canvas = document.createElement("canvas")
  canvas.width = TAILLE
  canvas.height = TAILLE
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const c = TAILLE / 2
  const rMin = 0.55 * c
  const rMax = 1.0 * c

  ctx.fillStyle = "#2b1b0e"
  ctx.fillRect(0, 0, TAILLE, TAILLE)

  for (let i = 0; i < NB_CASES; i++) {
    const numero = ORDRE_ROUE[i]
    const couleur = couleurDe(numero)
    const alpha = i * PAS_CASE
    ctx.beginPath()
    // Le canvas a l'axe y vers le bas : l'angle trigonométrique devient −α.
    ctx.arc(c, c, rMax, -(alpha + PAS_CASE / 2), -(alpha - PAS_CASE / 2))
    ctx.arc(c, c, rMin, -(alpha - PAS_CASE / 2), -(alpha + PAS_CASE / 2), true)
    ctx.closePath()
    ctx.fillStyle = COULEURS[couleur]
    ctx.fill()

    ctx.save()
    ctx.translate(c + Math.cos(alpha) * 0.84 * c, c - Math.sin(alpha) * 0.84 * c)
    ctx.rotate(-alpha + Math.PI / 2)
    ctx.fillStyle = "#ffffff"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "bold 40px sans-serif"
    ctx.fillText(libelleNumero(numero), 0, 0)
    ctx.font = "26px sans-serif"
    ctx.fillText(SYMBOLES[couleur], 0, 40)
    ctx.restore()
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
