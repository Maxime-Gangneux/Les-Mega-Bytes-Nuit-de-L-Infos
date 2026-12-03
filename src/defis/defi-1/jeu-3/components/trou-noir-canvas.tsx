"use client"

import { useEffect, useRef } from "react"

import type { PhaseCrash } from "../types"

type Props = {
  phase: PhaseCrash
  /** Multiplicateur courant, lu en continu sans re-rendre le canvas. */
  multiplicateurRef: { current: number }
  instabiliteRef: { current: number }
  reduireMouvement: boolean
}

type Particule = { angle: number; dist: number; taille: number; vitesse: number }
type Etoile = { x: number; y: number; r: number }

const NB_PARTICULES = 260
const NB_ETOILES = 90
const INCLINAISON = 0.3 // aplatissement du disque d'accrétion (pseudo-3D)

function creerParticule(): Particule {
  return {
    angle: Math.random() * Math.PI * 2,
    dist: 1.3 + Math.random() * 2.8,
    taille: 0.6 + Math.random() * 1.6,
    vitesse: 0.6 + Math.random() * 0.8,
  }
}

/** Trou noir en pseudo-3D (disque incliné, perspective) dessiné en canvas 2D, sans dépendance. */
export function TrouNoirCanvas({ phase, multiplicateurRef, instabiliteRef, reduireMouvement }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const phaseRef = useRef<PhaseCrash>(phase)
  const debutEffondrementRef = useRef<number | null>(null)

  useEffect(() => {
    phaseRef.current = phase
    debutEffondrementRef.current = phase === "effondre" ? performance.now() : null
  }, [phase])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const particules = Array.from({ length: NB_PARTICULES }, creerParticule)
    const etoiles: Etoile[] = Array.from({ length: NB_ETOILES }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.2 + 0.2,
    }))
    let largeur = 0
    let hauteur = 0
    let rafId = 0
    let dernier = performance.now()

    const redimensionner = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      largeur = canvas.clientWidth
      hauteur = canvas.clientHeight
      canvas.width = Math.max(1, Math.floor(largeur * dpr))
      canvas.height = Math.max(1, Math.floor(hauteur * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    redimensionner()
    const observateur = new ResizeObserver(redimensionner)
    observateur.observe(canvas)

    const dessiner = (maintenant: number) => {
      const dt = Math.min(0.05, (maintenant - dernier) / 1000)
      dernier = maintenant
      const instab = instabiliteRef.current
      const mult = multiplicateurRef.current
      const phaseCourante = phaseRef.current
      const debutEff = debutEffondrementRef.current
      const ecoule = debutEff === null ? 0 : (maintenant - debutEff) / 1000

      // Fond et étoiles
      ctx.fillStyle = "#04030a"
      ctx.fillRect(0, 0, largeur, hauteur)
      ctx.fillStyle = "#ffffff"
      for (const e of etoiles) {
        ctx.globalAlpha = 0.35 + 0.5 * e.r / 1.4
        ctx.beginPath()
        ctx.arc(e.x * largeur, e.y * hauteur, e.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Tremblement croissant avec l'instabilité
      const amplitude = reduireMouvement || phaseCourante !== "en-cours" ? 0 : instab * instab * 7
      const cx = largeur / 2 + (Math.random() - 0.5) * amplitude
      const cy = hauteur / 2 + (Math.random() - 0.5) * amplitude

      const base = Math.min(largeur, hauteur)
      const croissance = Math.min(1, Math.log(Math.max(1, mult)) / Math.log(30))
      let rayon = base * (0.1 + 0.07 * croissance)
      if (phaseCourante === "effondre") rayon *= Math.max(0, 1 - ecoule * 2.2)

      const teinte = 32 - 32 * instab // orange → rouge
      const clair = 55 + 10 * instab

      // Disque d'accrétion : particules en spirale vers le centre
      const vitesseBase = (0.5 + 1.8 * instab) * (phaseCourante === "en-cours" || phaseCourante === "attente" ? 1 : 0.3)
      const dessinerParticules = (devant: boolean) => {
        for (const p of particules) {
          const sinus = Math.sin(p.angle)
          if ((sinus >= 0) !== devant) continue
          const d = p.dist * rayon
          const x = cx + Math.cos(p.angle) * d
          const y = cy + sinus * d * INCLINAISON
          const proche = Math.max(0, 1 - (p.dist - 1.1) / 3)
          ctx.fillStyle = `hsl(${teinte + 12 * proche} 100% ${clair + 25 * proche}%)`
          ctx.globalAlpha = 0.35 + 0.65 * proche
          ctx.beginPath()
          ctx.arc(x, y, p.taille * (devant ? 1.15 : 0.9), 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1
      }
      if (phaseCourante !== "effondre" || ecoule < 0.5) {
        for (const p of particules) {
          p.angle += (p.vitesse * vitesseBase * dt) / Math.max(0.6, p.dist * 0.5)
          p.dist -= dt * (0.05 + 0.35 * instab) * p.vitesse
          if (p.dist < 1.05) Object.assign(p, creerParticule(), { dist: 3.8 + Math.random() * 0.6 })
        }
      }
      dessinerParticules(false)

      // Horizon des événements + halo
      if (rayon > 0.5) {
        const halo = ctx.createRadialGradient(cx, cy, rayon * 0.9, cx, cy, rayon * (1.6 + 0.6 * instab))
        halo.addColorStop(0, `hsla(${teinte} 100% 60% / ${0.55 + 0.35 * instab})`)
        halo.addColorStop(1, `hsla(${teinte} 100% 50% / 0)`)
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.arc(cx, cy, rayon * (1.6 + 0.6 * instab), 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "#000"
        ctx.beginPath()
        ctx.arc(cx, cy, rayon, 0, Math.PI * 2)
        ctx.fill()
      }
      dessinerParticules(true)

      // Effondrement : onde de choc et flash
      if (phaseCourante === "effondre") {
        const progression = Math.min(1, ecoule / 1.2)
        ctx.strokeStyle = `hsla(20 100% 70% / ${1 - progression})`
        ctx.lineWidth = 3 + 6 * (1 - progression)
        ctx.beginPath()
        ctx.arc(cx, cy, base * 0.1 + progression * base * 0.8, 0, Math.PI * 2)
        ctx.stroke()
        if (!reduireMouvement) {
          ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.85 - ecoule * 2.5)})`
          ctx.fillRect(0, 0, largeur, hauteur)
        }
      }

      rafId = requestAnimationFrame(dessiner)
    }
    rafId = requestAnimationFrame(dessiner)

    return () => {
      cancelAnimationFrame(rafId)
      observateur.disconnect()
    }
  }, [multiplicateurRef, instabiliteRef, reduireMouvement])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Trou noir qui absorbe de la matière ; il devient plus lumineux et plus instable quand le multiplicateur monte."
      className="block size-full"
    />
  )
}
