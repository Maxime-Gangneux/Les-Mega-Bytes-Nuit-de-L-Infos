"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { creerAudio, type Audio3 } from "../lib/sons"
import type { Reglement } from "../lib/stockage"
import type { Manche, Phase } from "./use-course"

type Etat = { phase: Phase; temps: number; manche: Manche | null; reglement: Reglement | null; visible: boolean }

/**
 * Relie le déroulement de la course au son. Toujours actif : les navigateurs exigent un geste,
 * donc le son démarre au premier clic ou à la première touche dans le jeu (`amorcer`).
 */
export function useBandeSon({ phase, temps, manche, reglement, visible }: Etat) {
  const [pret, setPret] = useState(false)
  const audio = useRef<Audio3 | null>(null)

  const ouvrir = useCallback(() => {
    if (audio.current) return
    try {
      audio.current = creerAudio()
      setPret(true)
    } catch {
      // Audio indisponible : le jeu reste silencieux.
    }
  }, [])

  const amorcer = ouvrir

  useEffect(
    () => () => {
      audio.current?.fermer()
      audio.current = null
    },
    [],
  )

  const court = phase === "en-cours" && temps > 0 && visible
  const ferveur = !court || !manche ? 0 : Math.round(Math.min(1, 0.2 + (temps / manche.relecture.premier) ** 3) * 20) / 20
  useEffect(() => {
    const apres = phase === "resultat" && visible
    audio.current?.ambiance(court ? 0.55 + ferveur * 0.45 : apres ? 0.2 : 0, apres ? 0.35 : ferveur)
  }, [court, ferveur, pret, phase, visible])

  const decompte = phase === "en-cours" && temps <= 0 ? Math.ceil(-temps / 0.7) : null
  useEffect(() => {
    if (decompte !== null && decompte > 0) audio.current?.bip()
  }, [decompte])

  const parti = phase === "en-cours" && temps > 0
  useEffect(() => {
    if (parti) audio.current?.depart()
  }, [parti])

  useEffect(() => {
    if (!reglement) return
    audio.current?.arrivee()
    if (reglement.gagne) audio.current?.victoire(reglement.gain >= 200)
    else audio.current?.defaite()
  }, [reglement])

  return {
    amorcer,
    pose: () => audio.current?.pose(),
    mise: () => audio.current?.mise(),
    choix: () => audio.current?.choix(),
  }
}
