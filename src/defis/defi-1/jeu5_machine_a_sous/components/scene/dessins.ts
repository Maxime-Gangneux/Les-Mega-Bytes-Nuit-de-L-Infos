/** Symboles dessinés par le code : trésors étoilés, déchets ternes et version « chat ». */
import { CanvasTexture, SRGBColorSpace } from "three"

import { SYMBOLES } from "../../data/symboles"
import type { Symbole } from "../../types"

export const TOUS: Symbole[] = ["A", "B", "C", "D", "E", "W", "X"]

type Ctx = CanvasRenderingContext2D

const disque = (c: Ctx, x: number, y: number, rx: number, ry: number, couleur: string) => {
  c.fillStyle = couleur
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fill()
}
const forme = (c: Ctx, couleur: string, points: number[]) => {
  c.fillStyle = couleur
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.fill()
}
const trait = (c: Ctx, couleur: string, largeur: number, tracer: () => void) => {
  c.strokeStyle = couleur
  c.lineWidth = largeur
  c.lineCap = "round"
  c.beginPath()
  tracer()
  c.stroke()
}
const fond = (c: Ctx, haut: string, bas: string) => {
  const d = c.createLinearGradient(0, 0, 0, 180)
  d.addColorStop(0, haut)
  d.addColorStop(1, bas)
  c.fillStyle = d
  c.fillRect(0, 0, 260, 180)
}

/** Fond rayonnant réservé aux trésors : on les repère d'un coup d'œil. */
const ecrin = (c: Ctx, centre: string, bord: string) => {
  const d = c.createRadialGradient(130, 90, 10, 130, 90, 170)
  d.addColorStop(0, centre)
  d.addColorStop(1, bord)
  c.fillStyle = d
  c.fillRect(0, 0, 260, 180)
  for (let k = 0; k < 12; k++) {
    const a = k / 1.91
    forme(c, "rgba(255,255,255,0.13)", [130, 90, 130 + Math.cos(a) * 220, 90 + Math.sin(a) * 220, 130 + Math.cos(a + 0.2) * 220, 90 + Math.sin(a + 0.2) * 220])
  }
}
const eclat = (c: Ctx, x: number, y: number, r: number) => forme(c, "#fff", [x, y - r, x + r / 4, y - r / 4, x + r, y, x + r / 4, y + r / 4, x, y + r, x - r / 4, y + r / 4, x - r, y, x - r / 4, y - r / 4])
const metal = (c: Ctx) => {
  const d = c.createLinearGradient(50, 20, 210, 170)
  d.addColorStop(0, "#fff7ae")
  d.addColorStop(0.45, "#fbbf24")
  d.addColorStop(0.6, "#fde68a")
  d.addColorStop(1, "#b45309")
  return d as unknown as string
}

/** Dessins dans un cadre de 260 × 180. */
const PEINTURES: Record<Symbole, (c: Ctx) => void> = {
  A: (c) => {
    ecrin(c, "#b91c1c", "#2a0505")
    forme(c, metal(c), [55, 140, 42, 52, 92, 90, 130, 28, 168, 90, 218, 52, 205, 140])
    c.fillStyle = metal(c)
    c.fillRect(55, 138, 150, 24)
    for (const [x, y] of [[42, 50], [130, 26], [218, 50]]) disque(c, x, y, 10, 10, "#fde68a")
    for (const [x, col] of [[82, "#2563eb"], [130, "#e11d48"], [178, "#16a34a"]] as const) disque(c, x, 150, 11, 8, col)
    disque(c, 130, 98, 13, 18, "#38bdf8")
    eclat(c, 70, 40, 14)
    eclat(c, 200, 110, 11)
  },
  B: (c) => {
    ecrin(c, "#1d4ed8", "#06102e")
    forme(c, metal(c), [58, 175, 70, 50, 100, 12, 160, 12, 190, 50, 202, 175, 165, 175, 160, 110, 100, 110, 95, 175])
    for (let y = 45; y < 170; y += 20) {
      trait(c, "#1e3a8a", 6, () => {
        c.moveTo(66, y)
        c.lineTo(92, y)
        c.moveTo(168, y)
        c.lineTo(194, y)
      })
    }
    disque(c, 130, 80, 37, 48, "#f5c451")
    for (const x of [115, 145]) {
      disque(c, x, 70, 10, 5, "#fff")
      disque(c, x, 70, 4, 4, "#111")
    }
    trait(c, "#92400e", 4, () => {
      c.moveTo(118, 103)
      c.lineTo(142, 103)
    })
    c.fillStyle = metal(c)
    c.fillRect(120, 128, 20, 45)
    disque(c, 130, 28, 9, 9, "#ef4444")
    eclat(c, 80, 30, 12)
  },
  C: (c) => {
    ecrin(c, "#047857", "#022018")
    for (const [x, y] of [[40, 125], [135, 125], [88, 80], [88, 35]].slice(0, 3)) {
      forme(c, metal(c), [x, y + 42, x + 14, y, x + 72, y, x + 86, y + 42])
      forme(c, "#fff3b0", [x + 14, y, x + 22, y + 9, x + 64, y + 9, x + 72, y])
      c.fillStyle = "#92400e"
      c.font = "bold 15px sans-serif"
      c.textAlign = "center"
      c.fillText("999,9", x + 43, y + 31)
    }
    eclat(c, 70, 55, 15)
    eclat(c, 190, 65, 10)
    eclat(c, 205, 140, 13)
  },
  D: (c) => {
    ecrin(c, "#0e7490", "#041c26")
    forme(c, "#f8fafc", [108, 22, 152, 22, 146, 48, 188, 90, 180, 135, 152, 168, 108, 168, 80, 135, 72, 90, 114, 48])
    for (const y of [60, 140])
      trait(c, "#1d4ed8", 7, () => {
        c.moveTo(92, y + 10)
        c.quadraticCurveTo(130, y - 8, 168, y + 10)
      })
    for (let k = 0; k < 7; k++) disque(c, 130 + Math.cos(k * 0.9) * 22, 103 + Math.sin(k * 0.9) * 18, 9, 9, "#2563eb")
    disque(c, 130, 103, 9, 9, "#fbbf24")
    c.fillStyle = metal(c)
    c.fillRect(104, 14, 52, 11)
    c.fillRect(104, 166, 52, 11)
    eclat(c, 185, 45, 12)
  },
  E: (c) => {
    ecrin(c, "#9a5b22", "#241204")
    disque(c, 130, 92, 72, 72, "#92400e")
    disque(c, 130, 90, 68, 68, metal(c))
    trait(c, "#92400e", 5, () => c.arc(130, 90, 52, 0, Math.PI * 2))
    c.fillStyle = "#92400e"
    c.font = "bold 76px serif"
    c.textAlign = "center"
    c.fillText("⚜", 130, 117)
    eclat(c, 185, 45, 11)
  },
  W: (c) => {
    ecrin(c, "#c026d3", "#2e0548")
    forme(c, metal(c), [130, 8, 152, 62, 212, 66, 165, 102, 182, 160, 130, 126, 78, 160, 95, 102, 48, 66, 108, 62])
    c.fillStyle = "#4a044e"
    c.font = "900 34px sans-serif"
    c.textAlign = "center"
    c.fillText("JOKER", 130, 108)
  },
  X: (c) => DECHETS[0](c),
}

/** Les déchets : ternes, sales, sans le moindre éclat. */
const DECHETS: ((c: Ctx) => void)[] = [
  // Chaussette trouée
  (c) => {
    fond(c, "#8b8f94", "#5b5f64")
    forme(c, "#a8a29e", [95, 20, 150, 20, 150, 100, 205, 130, 200, 165, 150, 168, 95, 125])
    for (let y = 30; y < 60; y += 12) {
      c.fillStyle = "#78716c"
      c.fillRect(95, y, 55, 5)
    }
    disque(c, 180, 145, 13, 10, "#44403c")
    disque(c, 116, 95, 8, 11, "#44403c")
    for (const x of [55, 75, 210])
      trait(c, "#65732f", 4, () => {
        c.moveTo(x, 110)
        c.bezierCurveTo(x - 16, 90, x + 16, 70, x, 45)
      })
  },
  // Peau de banane pourrie
  (c) => {
    fond(c, "#7c7f73", "#4d5046")
    forme(c, "#8a7a2c", [130, 40, 148, 100, 225, 150, 150, 135, 135, 170, 115, 132, 35, 155, 112, 98])
    forme(c, "#5c4a1e", [122, 20, 140, 22, 136, 50, 126, 50])
    for (const [x, y, r] of [[120, 105, 9], [148, 120, 6], [75, 142, 7], [188, 138, 8], [133, 75, 5]]) disque(c, x, y, r, r, "#33270f")
    for (const [x, y] of [[60, 55], [200, 70]]) {
      disque(c, x, y, 5, 4, "#111")
      disque(c, x - 5, y - 5, 6, 3, "#cbd5e1")
      disque(c, x + 5, y - 5, 6, 3, "#cbd5e1")
    }
  },
  // Boîte de conserve rouillée
  (c) => {
    fond(c, "#858585", "#525252")
    c.fillStyle = "#9ca3af"
    c.fillRect(82, 45, 96, 110)
    disque(c, 130, 155, 48, 14, "#6b7280")
    disque(c, 130, 45, 48, 14, "#374151")
    forme(c, "#d1d5db", [95, 40, 150, 4, 172, 22, 120, 48])
    for (const [x, y, r] of [[100, 75, 15], [158, 120, 19], [112, 138, 9], [165, 68, 8]]) disque(c, x, y, r, r * 0.7, "#92400e")
    c.fillStyle = "#374151"
    c.font = "bold 24px sans-serif"
    c.textAlign = "center"
    c.fillText("BEURK", 130, 105)
  },
]

export const NOMBRE_DECHETS = 3
const NOMS_DECHETS = ["Chaussette trouée", "Banane pourrie", "Vieille conserve"]

function chat(c: Ctx, couleur: string) {
  fond(c, "#334155", "#0f172a")
  forme(c, couleur, [72, 80, 80, 14, 125, 52])
  forme(c, couleur, [188, 80, 180, 14, 135, 52])
  disque(c, 130, 100, 66, 58, couleur)
  for (const x of [106, 154]) {
    disque(c, x, 90, 13, 15, "#fef08a")
    disque(c, x, 90, 4, 13, "#111")
  }
  forme(c, "#fb7185", [122, 112, 138, 112, 130, 122])
  trait(c, "#fff", 2.5, () => {
    for (const s of [-1, 1])
      for (const d of [-8, 4, 16]) {
        c.moveTo(130 + s * 20, 120 + d / 3)
        c.lineTo(130 + s * 100, 112 + d)
      }
  })
}

export function dessinerSymbole(symbole: Symbole, enChat = false, variante = 0): HTMLCanvasElement {
  const toile = document.createElement("canvas")
  toile.width = 320
  toile.height = 240
  const c = toile.getContext("2d")
  if (!c) return toile
  const { couleur, etoiles } = SYMBOLES[symbole]
  const nul = symbole === "X"
  const nom = nul ? NOMS_DECHETS[variante % NOMBRE_DECHETS] : SYMBOLES[symbole].nom
  c.fillStyle = nul ? "#3f3f46" : "#f6efe0"
  c.fillRect(0, 0, 320, 240)
  const or = c.createLinearGradient(0, 0, 320, 240)
  or.addColorStop(0, "#fff3b0")
  or.addColorStop(0.4, "#d99e0b")
  or.addColorStop(0.6, "#fde68a")
  or.addColorStop(1, "#92600a")
  c.fillStyle = nul ? "#52525b" : or
  c.fillRect(12, 7, 296, 226)
  c.fillStyle = "#1c1208"
  c.fillRect(24, 17, 272, 192)
  c.save()
  c.translate(30, 23)
  c.beginPath()
  c.rect(0, 0, 260, 180)
  c.clip()
  if (enChat) chat(c, couleur)
  else if (nul) DECHETS[variante % NOMBRE_DECHETS](c)
  else PEINTURES[symbole](c)
  c.restore()
  c.textAlign = "center"
  if (etoiles && !enChat) {
    c.font = "bold 24px sans-serif"
    c.lineWidth = 5
    c.strokeStyle = "#1c1208"
    c.fillStyle = "#fde047"
    c.strokeText("★".repeat(etoiles), 160, 46)
    c.fillText("★".repeat(etoiles), 160, 46)
  }
  c.fillStyle = nul ? "#d4d4d8" : "#1c1208"
  c.font = "bold 19px sans-serif"
  c.fillText(enChat ? "Miaou" : nul ? `${nom} · 0` : nom, 160, 227)
  return toile
}

export function textureDe(toile: HTMLCanvasElement) {
  const t = new CanvasTexture(toile)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function banniere(texte: string, fondCouleur: string, encre: string) {
  const toile = document.createElement("canvas")
  toile.width = 768
  toile.height = 128
  const c = toile.getContext("2d")
  if (c) {
    c.fillStyle = fondCouleur
    c.fillRect(0, 0, 768, 128)
    c.font = "italic 900 66px sans-serif"
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.lineWidth = 10
    c.strokeStyle = "#3b0a0a"
    c.strokeText(texte, 384, 68, 720)
    c.fillStyle = encre
    c.fillText(texte, 384, 68, 720)
  }
  return textureDe(toile)
}

/** Ombre haut et bas de la fenêtre : donne le volume des rouleaux. */
export function ombreFenetre() {
  const toile = document.createElement("canvas")
  toile.width = 4
  toile.height = 256
  const c = toile.getContext("2d")
  if (c) {
    const d = c.createLinearGradient(0, 0, 0, 256)
    d.addColorStop(0, "rgba(0,0,0,0.92)")
    d.addColorStop(0.3, "rgba(0,0,0,0)")
    d.addColorStop(0.7, "rgba(0,0,0,0)")
    d.addColorStop(1, "rgba(0,0,0,0.92)")
    c.fillStyle = d
    c.fillRect(0, 0, 4, 256)
  }
  return textureDe(toile)
}
