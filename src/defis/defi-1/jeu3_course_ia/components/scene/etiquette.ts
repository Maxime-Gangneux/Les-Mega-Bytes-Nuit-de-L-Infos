import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three"

function texture(largeur: number, hauteur: number, dessiner: (ctx: CanvasRenderingContext2D) => void) {
  const toile = document.createElement("canvas")
  toile.width = largeur
  toile.height = hauteur
  const ctx = toile.getContext("2d")
  if (ctx) dessiner(ctx)
  const t = new CanvasTexture(toile)
  t.colorSpace = SRGBColorSpace
  return t
}

/** Pastille portant le numéro d'un cheval. Toutes ces textures se libèrent avec `dispose()`. */
export const creerPastille = (numero: number, couleur: string) =>
  texture(128, 128, (ctx) => {
    ctx.beginPath()
    ctx.arc(64, 64, 58, 0, Math.PI * 2)
    ctx.fillStyle = couleur
    ctx.fill()
    ctx.lineWidth = 8
    ctx.strokeStyle = "#ffffff"
    ctx.stroke()
    ctx.fillStyle = "#0b0f0e"
    ctx.font = "bold 76px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(String(numero), 64, 70)
  })

export const creerBanniere = (texte: string, fond: string, encre: string) =>
  texture(512, 96, (ctx) => {
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = encre
    ctx.lineWidth = 6
    ctx.strokeRect(6, 6, 500, 84)
    ctx.fillStyle = encre
    ctx.font = "bold 50px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(texte, 256, 52, 470)
  })

export function creerDamier() {
  const t = texture(64, 64, (ctx) => {
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, 64, 64)
    ctx.fillStyle = "#111111"
    ctx.fillRect(0, 0, 32, 32)
    ctx.fillRect(32, 32, 32, 32)
  })
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(2, 12)
  return t
}
