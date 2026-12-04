"use client"

/**
 * Mnémo : une constellation de points avec deux yeux qui clignent.
 * Composant COMMUN : le défi Mascotte et le défi Copilote affichent le même personnage
 * sans s'importer l'un l'autre. Chaque pose réarrange les points.
 * Avec prefers-reduced-motion : image fixe.
 */
import { useReducedMotion } from "motion/react"
import { useEffect, useRef } from "react"

export type ConstellationPose =
  | "idle"
  | "talk"
  | "think"
  | "alert"
  | "celebrate"
  | "sleep"
  | "point"
  | "listen"
  | "fade"

const N = 46
const GOLDEN = Math.PI * (3 - Math.sqrt(5))
// Dégradé « mémoire » : du bleu ciel au violet
const hue = (i: number) => 195 + (i / N) * 75

export function Constellation({ pose = "idle", size = 64 }: { pose?: ConstellationPose; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const poseRef = useRef(pose)
  const reduce = useReducedMotion()

  useEffect(() => {
    poseRef.current = pose
  }, [pose])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || reduce) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)
    const c = size / 2
    const R = size * 0.38
    const dots = Array.from({ length: N }, () => ({ x: c, y: c, a: 1 }))
    const eyes = { open: 1, lookX: 0, lookY: 0 }
    let fadeStart = 0
    let lastPose: ConstellationPose = poseRef.current
    let raf = 0

    const frame = (t: number) => {
      const p = poseRef.current
      if (p !== lastPose) {
        if (p === "fade") fadeStart = t
        lastPose = p
      }
      let scale = 1 + 0.04 * Math.sin(t / 900) // respiration au repos
      let spin = t / 9000
      let bob = Math.sin(t / 1100) * 1.5
      let lookX = 0
      let lookY = 0
      if (p === "talk") scale = 1 + 0.07 * Math.sin(t / 150)
      if (p === "think") {
        scale = 0.9 + 0.05 * Math.sin(t / 260) // les points se resserrent et tournent vite
        spin = t / 900
        lookY = -2.2
        lookX = Math.sin(t / 500) * 1.5
      }
      if (p === "alert") {
        scale = 1.08 + 0.04 * Math.sin(t / 90)
        spin = 0
        bob = Math.sin(t / 60) * 1.2 // petit tremblement
      }
      if (p === "point") {
        scale = 0.92
        spin = t / 2000
        lookX = -2.5
      }
      if (p === "celebrate") {
        scale = 1.18 + 0.1 * Math.sin(t / 110)
        spin = t / 450
        bob = -Math.abs(Math.sin(t / 180)) * 5 // il sautille
      }
      if (p === "listen") {
        scale = 0.88
        spin = t / 20000
        lookX = 2.5 // il regarde vers le panneau
      }
      if (p === "sleep") {
        scale = 0.72 + 0.03 * Math.sin(t / 1600)
        spin = t / 30000
        bob = 0
      }

      // Clignement : yeux fermés brièvement toutes les ~4 s, fermés en sommeil
      const blink = t % 4200 < 130
      const targetOpen = p === "sleep" ? 0.1 : blink ? 0.1 : 1
      eyes.open += (targetOpen - eyes.open) * 0.35
      eyes.lookX += (lookX - eyes.lookX) * 0.12
      eyes.lookY += (lookY - eyes.lookY) * 0.12

      ctx.clearRect(0, 0, size, size)
      for (let i = 0; i < N; i++) {
        const rad = R * Math.sqrt((i + 0.5) / N) * scale
        const ang = i * GOLDEN + spin
        const d = dots[i]
        d.x += (c + Math.cos(ang) * rad - d.x) * 0.14
        d.y += (c + bob + Math.sin(ang) * rad - d.y) * 0.14
        // « fade » : les points s'éteignent un à un, puis reviennent
        let targetA = p === "sleep" ? 0.55 - (i / N) * 0.4 : 1
        if (p === "fade") targetA = (t - fadeStart) / 40 > N - i ? 0.06 : 1
        d.a += (targetA - d.a) * 0.15
        ctx.globalAlpha = Math.max(0.05, d.a)
        ctx.fillStyle = `hsl(${hue(i)} 90% 60%)`
        ctx.beginPath()
        ctx.arc(d.x, d.y, 0.9 + (1 - i / N) * 1.8 * (size / 64), 0, Math.PI * 2)
        ctx.fill()
      }

      // Les yeux
      ctx.globalAlpha = 1
      ctx.fillStyle = "white"
      const ey = c + bob - size * 0.04 + eyes.lookY
      for (const dx of [-size * 0.12, size * 0.12]) {
        ctx.beginPath()
        ctx.ellipse(c + dx + eyes.lookX, ey, size * 0.055, size * 0.075 * eyes.open, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = "hsl(255 60% 25%)"
      for (const dx of [-size * 0.12, size * 0.12]) {
        if (eyes.open < 0.4) continue
        ctx.beginPath()
        ctx.arc(c + dx + eyes.lookX * 1.5, ey + 0.5, size * 0.028, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [reduce, size])

  if (reduce) return <ConstellationStatique size={size} endormi={pose === "sleep"} />
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size }} />
}

/** Version fixe (mouvements réduits) : même constellation, sans animation. */
export function ConstellationStatique({ size = 64, endormi = false }: { size?: number; endormi?: boolean }) {
  const c = size / 2
  const R = size * 0.38
  return (
    <svg aria-hidden width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={endormi ? "opacity-60" : undefined}>
      {Array.from({ length: N }, (_, i) => {
        const rad = R * Math.sqrt((i + 0.5) / N)
        const ang = i * GOLDEN
        return (
          <circle
            key={i}
            cx={c + Math.cos(ang) * rad}
            cy={c + Math.sin(ang) * rad}
            r={0.9 + (1 - i / N) * 1.8 * (size / 64)}
            fill={`hsl(${hue(i)} 90% 60%)`}
          />
        )
      })}
      {[-size * 0.12, size * 0.12].map((dx) => (
        <g key={dx}>
          <ellipse cx={c + dx} cy={c - size * 0.04} rx={size * 0.055} ry={size * 0.075 * (endormi ? 0.15 : 1)} fill="white" />
          {!endormi && <circle cx={c + dx} cy={c - size * 0.035} r={size * 0.028} fill="hsl(255 60% 25%)" />}
        </g>
      ))}
    </svg>
  )
}

/** Pastille ronde sombre qui met le personnage en valeur (bouton flottant, en-tête de chat…). */
export function PastilleConstellation({
  pose,
  size = 40,
  statique = false,
  className = "",
}: {
  pose?: ConstellationPose
  size?: number
  /** Image fixe (liste de messages : évite des dizaines d'animations en même temps). */
  statique?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-900 to-indigo-950 ring-1 ring-white/10 ${className}`}
      style={{ width: size, height: size }}
    >
      {statique ? <ConstellationStatique size={size - 4} /> : <Constellation pose={pose} size={size - 4} />}
    </span>
  )
}
