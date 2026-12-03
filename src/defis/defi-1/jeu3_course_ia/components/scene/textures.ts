/** Textures dessinées par le code. Chacune se libère avec `dispose()`. */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three"

import { mulberry32 } from "../../lib/aleatoire"

function toile(l: number, h: number, dessiner: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas")
  c.width = l
  c.height = h
  const ctx = c.getContext("2d")
  if (ctx) dessiner(ctx)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

function grain(fond: string, teintes: string[], graine: number, bandes?: string) {
  const t = toile(256, 256, (ctx) => {
    const alea = mulberry32(graine)
    ctx.fillStyle = fond
    ctx.fillRect(0, 0, 256, 256)
    if (bandes) {
      ctx.fillStyle = bandes
      ctx.fillRect(0, 0, 128, 256)
    }
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle = teintes[i % teintes.length]
      ctx.globalAlpha = 0.25 + alea() * 0.5
      ctx.fillRect(alea() * 256, alea() * 256, 1 + alea() * 3, 1 + alea() * 3)
    }
  })
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

export const creerSable = () => grain("#9c6b43", ["#6f4a2d", "#bd8c5e", "#86592f", "#d2a679"], 3)

export function creerHerbe(repetitionX: number, repetitionY: number) {
  const t = grain("#3d7a35", ["#2c5e28", "#579a45", "#6aa84f", "#2f6b2c"], 8, "#468a3b")
  t.repeat.set(repetitionX, repetitionY)
  return t
}

/** Ciel de fin d'après-midi, plaqué sur une sphère. */
export const creerCiel = () =>
  toile(32, 512, (ctx) => {
    const d = ctx.createLinearGradient(0, 0, 0, 512)
    d.addColorStop(0, "#274c86")
    d.addColorStop(0.3, "#5f8fc4")
    d.addColorStop(0.44, "#f3c995")
    d.addColorStop(0.5, "#f6dcb4")
    d.addColorStop(1, "#f6dcb4")
    ctx.fillStyle = d
    ctx.fillRect(0, 0, 32, 512)
  })

export const creerNuage = () =>
  toile(256, 128, (ctx) => {
    const alea = mulberry32(5)
    for (let i = 0; i < 22; i++) {
      const x = 55 + alea() * 146
      const y = 55 + alea() * 30
      const r = 18 + alea() * 28
      const d = ctx.createRadialGradient(x, y, 0, x, y, r)
      d.addColorStop(0, "rgba(255,248,235,0.55)")
      d.addColorStop(1, "rgba(255,248,235,0)")
      ctx.fillStyle = d
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
  })
