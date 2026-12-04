"use client"

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react"

const REQUETE = "(prefers-reduced-motion: reduce)"

export function useMouvementReduit() {
  return useSyncExternalStore(
    (rappel) => {
      const media = window.matchMedia(REQUETE)
      media.addEventListener("change", rappel)
      return () => media.removeEventListener("change", rappel)
    },
    () => window.matchMedia(REQUETE).matches,
    () => false,
  )
}

let webglConnu: boolean | undefined

function webglDisponible() {
  if (webglConnu === undefined) {
    const contexte = document.createElement("canvas").getContext("webgl2")
    webglConnu = contexte !== null
    contexte?.getExtension("WEBGL_lose_context")?.loseContext()
  }
  return webglConnu
}

/** `null` tant que le navigateur n'a pas répondu (rendu serveur). */
export function useWebgl(): boolean | null {
  return useSyncExternalStore(() => () => {}, webglDisponible, () => null)
}

export function useVisible(ref: RefObject<HTMLElement | null>) {
  const [aLEcran, setALEcran] = useState(true)
  const [onglet, setOnglet] = useState(true)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observateur = new IntersectionObserver(([e]) => setALEcran(e.isIntersecting))
    observateur.observe(element)
    const surOnglet = () => setOnglet(!document.hidden)
    document.addEventListener("visibilitychange", surOnglet)
    return () => {
      observateur.disconnect()
      document.removeEventListener("visibilitychange", surOnglet)
    }
  }, [ref])
  return aLEcran && onglet
}
