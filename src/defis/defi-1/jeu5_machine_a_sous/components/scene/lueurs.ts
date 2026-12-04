/** Textures lumineuses partagées par les effets. */
import { CanvasTexture } from "three"

function toile(taille: number, dessiner: (c: CanvasRenderingContext2D) => void) {
  const t = document.createElement("canvas")
  t.width = t.height = taille
  const c = t.getContext("2d")
  if (c) dessiner(c)
  return new CanvasTexture(t)
}

export const halo = () =>
  toile(128, (c) => {
    const d = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    d.addColorStop(0, "rgba(255,255,255,1)")
    d.addColorStop(0.35, "rgba(255,255,255,0.45)")
    d.addColorStop(1, "rgba(255,255,255,0)")
    c.fillStyle = d
    c.fillRect(0, 0, 128, 128)
  })

export const rayons = () =>
  toile(512, (c) => {
    c.translate(256, 256)
    for (let i = 0; i < 20; i++) {
      c.rotate(Math.PI / 10)
      const d = c.createRadialGradient(0, 0, 30, 0, 0, 256)
      d.addColorStop(0, "rgba(255,255,255,0.85)")
      d.addColorStop(1, "rgba(255,255,255,0)")
      c.fillStyle = d
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 256, -0.07, 0.07)
      c.fill()
    }
  })
