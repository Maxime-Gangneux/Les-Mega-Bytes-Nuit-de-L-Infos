"use client"

/**
 * Bip : le visage-écran du petit robot guide (le même que dans le jeu 3D, cf. src/theme/jeu/src/robot/FaceScreen.js).
 * Composant COMMUN : la discussion IA (défi 3) et la mascotte (défi 4) affichent le même personnage
 * sans s'importer l'un l'autre. Mêmes poses que la constellation, pour être interchangeable.
 * Avec prefers-reduced-motion : image fixe.
 */
import { useReducedMotion } from "motion/react"
import { useEffect, useRef } from "react"

import type { ConstellationPose } from "./constellation"

export type BipPose = ConstellationPose

const CYAN = "#7be0ff"
const ALERTE = "#ff8a7a"
const ECRAN = "#0b0818"

type Etat = { open: number; lookX: number; lookY: number; glow: number }

/** Dessine une image du visage. `t` en ms. */
function dessiner(ctx: CanvasRenderingContext2D, size: number, pose: BipPose, t: number, e: Etat, fadeStart: number) {
  const s = size
  ctx.clearRect(0, 0, s, s)

  let bob = Math.sin(t / 1100) * s * 0.012
  if (pose === "celebrate") bob = -Math.abs(Math.sin(t / 180)) * s * 0.07
  if (pose === "alert") bob = Math.sin(t / 55) * s * 0.012
  if (pose === "sleep") bob = 0

  // Antenne
  const cx = s / 2
  const top = s * 0.2 + bob
  ctx.strokeStyle = "#5b6b8c"
  ctx.lineWidth = Math.max(1, s * 0.03)
  ctx.beginPath()
  ctx.moveTo(cx, top)
  ctx.lineTo(cx, top - s * 0.09)
  ctx.stroke()
  const couleur = pose === "alert" ? ALERTE : CYAN
  const pulse = pose === "think" ? 0.5 + 0.5 * Math.sin(t / 160) : pose === "talk" ? 0.8 : 0.6
  ctx.fillStyle = couleur
  ctx.globalAlpha = pose === "sleep" ? 0.25 : 0.4 + pulse * 0.6
  ctx.beginPath()
  ctx.arc(cx, top - s * 0.1, s * 0.04, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // Écran
  const w = s * 0.78
  const h = s * 0.56
  const x = (s - w) / 2
  const y = top
  ctx.fillStyle = ECRAN
  ctx.strokeStyle = "rgba(123,224,255,0.35)"
  ctx.lineWidth = Math.max(1, s * 0.025)
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, s * 0.14)
  ctx.fill()
  ctx.stroke()

  // Luminosité de l'écran (« fade » : il s'éteint quand il n'a rien trouvé, puis se rallume)
  let glow = pose === "sleep" ? 0.35 : 1
  if (pose === "fade") {
    const k = (t - fadeStart) / 900
    glow = k < 1 ? 1 - k * 0.85 : k < 2.2 ? 0.15 : Math.min(1, 0.15 + (k - 2.2) * 0.9)
  }
  e.glow += (glow - e.glow) * 0.2

  // Regard
  let lookX = 0
  let lookY = 0
  if (pose === "think") {
    lookX = Math.sin(t / 500) * 0.5 + 0.4
    lookY = -0.5
  } else if (pose === "point") lookX = -0.8
  else if (pose === "listen") {
    lookX = -0.3
    lookY = -0.35
  }
  e.lookX += (lookX - e.lookX) * 0.12
  e.lookY += (lookY - e.lookY) * 0.12

  // Clignement (yeux fermés en sommeil)
  const blink = t % 4200 < 130
  const targetOpen = pose === "sleep" ? 0.08 : blink ? 0.08 : 1
  e.open += (targetOpen - e.open) * 0.35

  const parle = pose === "talk"
  const ecart = w * 0.2
  const lo = w * 0.17 * (pose === "alert" ? 1.2 : 1)
  const ho = h * (parle ? 0.34 : pose === "think" ? 0.3 : 0.44) * Math.max(0.08, e.open) * (pose === "alert" ? 1.15 : 1)
  const cy = y + h * (parle ? 0.42 : 0.5) + e.lookY * h * 0.15
  const dx = e.lookX * w * 0.08

  ctx.save()
  ctx.globalAlpha = e.glow
  ctx.fillStyle = couleur
  ctx.strokeStyle = couleur
  ctx.shadowColor = couleur
  ctx.shadowBlur = s * 0.12
  for (const cote of [-1, 1]) {
    const ox = cx + cote * ecart + dx
    if ((pose === "celebrate" || pose === "point") && e.open > 0.5) {
      // Yeux en arc ^^
      ctx.lineWidth = Math.max(1.2, w * 0.06)
      ctx.lineCap = "round"
      ctx.beginPath()
      ctx.arc(ox, cy + h * 0.08, lo * 0.55, Math.PI * 1.1, Math.PI * 1.9)
      ctx.stroke()
    } else if (pose === "sleep") {
      ctx.lineWidth = Math.max(1, w * 0.04)
      ctx.lineCap = "round"
      ctx.beginPath()
      ctx.moveTo(ox - lo / 2, cy)
      ctx.lineTo(ox + lo / 2, cy)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.roundRect(ox - lo / 2, cy - ho / 2, lo, ho, Math.min(lo, ho) / 2)
      ctx.fill()
    }
  }
  if (parle) {
    const b = Math.abs(Math.sin(t / 70) * Math.sin(t / 190))
    const lb = w * 0.18
    const hb = h * (0.05 + b * 0.16)
    ctx.beginPath()
    ctx.roundRect(cx - lb / 2 + dx, y + h * 0.76 - hb / 2, lb, hb, hb / 2)
    ctx.fill()
  }
  if (pose === "think") {
    // Trois petits points qui s'allument à tour de rôle
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = e.glow * (((t / 220 - i) % 3 + 3) % 3 < 1 ? 1 : 0.3)
      ctx.beginPath()
      ctx.arc(cx + (i - 1) * w * 0.1, y + h * 0.8, s * 0.022, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

/** Le visage animé de Bip (canvas). */
export function VisageBip({ pose = "idle", size = 64 }: { pose?: BipPose; size?: number }) {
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
    const etat: Etat = { open: 1, lookX: 0, lookY: 0, glow: 1 }
    let fadeStart = 0
    let derniere = poseRef.current
    let raf = 0
    const frame = (t: number) => {
      const p = poseRef.current
      if (p !== derniere) {
        if (p === "fade") fadeStart = t
        derniere = p
      }
      dessiner(ctx, size, p, t, etat, fadeStart)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [size, reduce])

  if (reduce) return <VisageBipStatique size={size} endormi={pose === "sleep"} />
  return <canvas ref={ref} aria-hidden style={{ width: size, height: size }} />
}

/** Image fixe (listes, mouvement réduit). */
export function VisageBipStatique({ size = 64, endormi = false }: { size?: number; endormi?: boolean }) {
  const s = size
  const w = s * 0.78
  const h = s * 0.56
  const x = (s - w) / 2
  const y = s * 0.2
  const lo = w * 0.17
  const ho = h * 0.44
  return (
    <svg aria-hidden width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <line x1={s / 2} y1={y} x2={s / 2} y2={y - s * 0.09} stroke="#5b6b8c" strokeWidth={Math.max(1, s * 0.03)} />
      <circle cx={s / 2} cy={y - s * 0.1} r={s * 0.04} fill={CYAN} opacity={endormi ? 0.25 : 0.8} />
      <rect x={x} y={y} width={w} height={h} rx={s * 0.14} fill={ECRAN} stroke="rgba(123,224,255,0.35)" strokeWidth={Math.max(1, s * 0.025)} />
      {[-1, 1].map((cote) => {
        const ox = s / 2 + cote * w * 0.2
        return endormi ? (
          <line key={cote} x1={ox - lo / 2} y1={y + h / 2} x2={ox + lo / 2} y2={y + h / 2} stroke={CYAN} strokeWidth={Math.max(1, w * 0.04)} strokeLinecap="round" opacity={0.5} />
        ) : (
          <rect key={cote} x={ox - lo / 2} y={y + h / 2 - ho / 2} width={lo} height={ho} rx={lo / 2} fill={CYAN} />
        )
      })}
    </svg>
  )
}

/** Pastille ronde sombre qui met Bip en valeur (bouton flottant, en-tête de chat…). */
export function PastilleBip({
  pose,
  size = 40,
  statique = false,
  className = "",
}: {
  pose?: BipPose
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
      {statique ? <VisageBipStatique size={size - 4} /> : <VisageBip pose={pose} size={size - 4} />}
    </span>
  )
}
