"use client"

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react"

const REQUETE = "(prefers-reduced-motion: reduce)"

export function useMouvementReduit(): boolean {
  return useSyncExternalStore(
    (rappel) => {
      const media = window.matchMedia(REQUETE)
      media.addEventListener("change", rappel)
      return () => media.removeEventListener("change", rappel)
    },
    () => window.matchMedia(REQUETE).matches,
    () => false
  )
}

let webglConnu: boolean | undefined

function webglDisponible(): boolean {
  if (webglConnu === undefined) {
    const contexte = document.createElement("canvas").getContext("webgl2")
    webglConnu = contexte !== null
    contexte?.getExtension("WEBGL_lose_context")?.loseContext()
  }
  return webglConnu
}

/** `null` tant que le navigateur n'a pas répondu (rendu serveur). */
export function useWebgl(): boolean | null {
  return useSyncExternalStore(
    () => () => {},
    webglDisponible,
    () => null
  )
}

/** Vrai si l'élément est à l'écran et l'onglet visible : sinon la 3D est mise en pause. */
export function useVisible(ref: RefObject<HTMLElement | null>): boolean {
  const [aLEcran, setALEcran] = useState(true)
  const [ongletActif, setOngletActif] = useState(true)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    // Dans une borne du casino 3D (iframe projetée en 3D), l'IntersectionObserver n'est pas fiable : la scène charge
    // et décharge elle-même la page. On ne met donc la 3D en pause que si l'onglet est caché.
    const embarque = window.parent !== window
    const observateur = new IntersectionObserver(([entree]) => setALEcran(embarque || entree.isIntersecting))
    observateur.observe(element)
    const surOnglet = () => setOngletActif(!document.hidden)
    document.addEventListener("visibilitychange", surOnglet)
    return () => {
      observateur.disconnect()
      document.removeEventListener("visibilitychange", surOnglet)
    }
  }, [ref])
  return aLEcran && ongletActif
}
