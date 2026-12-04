"use client"

import { useEffect, useRef, useState } from "react"

/** Fait défiler un nombre jusqu'à sa nouvelle valeur. */
export function useCompteur(valeur: number, anime: boolean) {
  const [affiche, setAffiche] = useState(0)
  const courant = useRef(0)
  useEffect(() => {
    const depart = courant.current
    const debut = performance.now()
    let image = 0
    const pas = () => {
      const f = anime ? Math.min(1, (performance.now() - debut) / 900) : 1
      courant.current = Math.round(depart + (valeur - depart) * (1 - (1 - f) ** 3))
      setAffiche(courant.current)
      if (f < 1) image = requestAnimationFrame(pas)
    }
    image = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(image)
  }, [valeur, anime])
  return affiche
}
