"use client"

import { useEffect, useRef, useState, type MutableRefObject } from "react"

import { cn } from "@/lib/utils"

import { creerSceneTrouNoir, type EtatVisuel } from "../render/scene-trou-noir"

type Props = {
  etatRef: MutableRefObject<EtatVisuel>
  /** Appelé à chaque image affichée, juste avant le dessin (boucle de jeu). */
  onImage?: (maintenant: number) => void
  description: string
  className?: string
}

/** Canvas 3D du trou noir : un seul canvas, boucle en pause hors écran, ressources libérées au démontage. */
export function SceneTrouNoir({ etatRef, onImage, description, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const onImageRef = useRef(onImage)
  const [indisponible, setIndisponible] = useState(false)

  useEffect(() => {
    onImageRef.current = onImage
  }, [onImage])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const reduire = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const scene = creerSceneTrouNoir(canvas, reduire)
    if (!scene) {
      setIndisponible(true)
      return
    }

    let visible = true
    let idImage = 0

    const image = (maintenant: number) => {
      onImageRef.current?.(maintenant)
      scene.setEtat(etatRef.current)
      scene.dessiner(maintenant)
      idImage = requestAnimationFrame(image)
    }
    const demarrer = () => {
      if (idImage === 0 && visible && document.visibilityState === "visible") {
        idImage = requestAnimationFrame(image)
      }
    }
    const arreter = () => {
      if (idImage !== 0) cancelAnimationFrame(idImage)
      idImage = 0
    }

    const redimensionner = () => {
      const rect = canvas.getBoundingClientRect()
      scene.redimensionner(rect.width, rect.height, Math.min(window.devicePixelRatio || 1, 2))
    }
    redimensionner()
    const observateurTaille = new ResizeObserver(redimensionner)
    observateurTaille.observe(canvas)

    // Dans une borne du casino 3D (iframe projetée en 3D), l'IntersectionObserver n'est pas fiable : la scène
    // charge et décharge elle-même la page.
    const embarque = window.parent !== window
    const observateurVisible = new IntersectionObserver(([entree]) => {
      visible = embarque || entree.isIntersecting
      if (visible) demarrer()
      else arreter()
    })
    observateurVisible.observe(canvas)

    const surVisibilite = () => {
      if (document.visibilityState === "visible") demarrer()
      else arreter()
    }
    document.addEventListener("visibilitychange", surVisibilite)
    demarrer()

    return () => {
      arreter()
      observateurTaille.disconnect()
      observateurVisible.disconnect()
      document.removeEventListener("visibilitychange", surVisibilite)
    }
  }, [etatRef])

  if (indisponible) {
    return (
      <div
        role="img"
        aria-label={description}
        className={cn("flex items-center justify-center p-4 text-center text-sm text-white/80", className)}
      >
        L&apos;affichage 3D n&apos;est pas disponible sur cet appareil. Le jeu reste jouable avec les boutons.
      </div>
    )
  }

  return <canvas ref={canvasRef} role="img" aria-label={description} className={cn("block h-full w-full", className)} />
}
