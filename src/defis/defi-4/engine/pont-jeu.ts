"use client"

/**
 * Les réglages de Bip valent aussi dans le jeu 3D de l'accueil.
 *
 * Sur l'accueil, c'est le Bip du jeu qui parle (les capteurs des pages se taisent). On lui envoie donc les mêmes
 * réglages par le canal postMessage du jeu (`bip-jeu`, même origine, voir src/theme/jeu/src/Pont.js) :
 *   site → jeu  { type: "mascotte", actif, intrusion, muet, reduit, clippy }
 *   jeu → site  { type: "pret" } (le jeu vient de charger : on renvoie les réglages)
 *               { type: "mascotte-basculer" } (Alt+M pressé dans le jeu : réduire / rappeler)
 * Aucun import du défi 3 : seul le protocole du jeu est partagé.
 */
import { useEffect, useRef } from "react"

import type { MnemoSettings } from "./settings"

const CANAL = "bip-jeu"

function iframeJeu() {
  return document.querySelector<HTMLIFrameElement>("iframe[data-bip-jeu]")?.contentWindow ?? null
}

function envoyer(donnees: Record<string, unknown>) {
  iframeJeu()?.postMessage({ canal: CANAL, ...donnees }, window.location.origin)
}

export function usePontJeuMascotte(settings: MnemoSettings, ready: boolean, basculer: () => void) {
  const reglages = useRef(settings)
  const surBascule = useRef(basculer)
  useEffect(() => {
    reglages.current = settings
    surBascule.current = basculer
  })

  // Envoi à chaque changement de réglage
  useEffect(() => {
    if (!ready) return
    const { intrusion, muted, minimized, clippy } = settings
    envoyer({ type: "mascotte", actif: true, intrusion, muet: muted, reduit: minimized, clippy })
  }, [ready, settings])

  // Le jeu charge (ou recharge) : il redemande ; Alt+M dans le jeu
  useEffect(() => {
    if (!ready) return
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== iframeJeu()) return
      const msg = e.data as { canal?: string; type?: string } | null
      if (msg?.canal !== CANAL) return
      if (msg.type === "pret") {
        const { intrusion, muted, minimized, clippy } = reglages.current
        envoyer({ type: "mascotte", actif: true, intrusion, muet: muted, reduit: minimized, clippy })
      } else if (msg.type === "mascotte-basculer") surBascule.current()
    }
    window.addEventListener("message", onMessage)
    return () => {
      window.removeEventListener("message", onMessage)
      // Défi désactivé : le Bip du jeu reprend son propre réglage (« Bip bavard » du menu pause)
      envoyer({ type: "mascotte", actif: false })
    }
  }, [ready])
}
