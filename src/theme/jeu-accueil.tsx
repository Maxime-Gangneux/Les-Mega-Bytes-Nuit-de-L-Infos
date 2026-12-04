"use client"

/**
 * Le jeu 3D de l'accueil, avec un vrai plein écran : on reste sur la page d'accueil.
 * Toute la page passe en plein écran et l'iframe occupe l'écran : la mascotte, le panneau des défis et la discussion
 * restent par-dessus. Échap (ou le bouton) rend la page normale, sans quitter l'accueil.
 */
import { Maximize, Minimize } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

export function JeuAccueil({ url }: { url: string }) {
  const [plein, setPlein] = useState(false)
  const iframe = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    // Échap (ou F11) quitte le plein écran du navigateur : on rend la page normale, toujours sur l'accueil
    const surChangement = () => {
      if (!document.fullscreenElement) setPlein(false)
      iframe.current?.focus() // le clavier reste au jeu
    }
    document.addEventListener("fullscreenchange", surChangement)
    return () => document.removeEventListener("fullscreenchange", surChangement)
  }, [])

  const basculer = () => {
    if (plein) {
      setPlein(false)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
      return
    }
    // Si le navigateur refuse le plein écran, le jeu occupe quand même toute la fenêtre
    setPlein(true)
    void document.documentElement.requestFullscreen?.().catch(() => {})
    iframe.current?.focus()
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={basculer}
        aria-pressed={plein}
        className={cn(
          "inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline",
          plein && "fixed top-3 right-3 z-50 rounded-full border bg-background/90 px-3 py-1.5 no-underline shadow-md hover:no-underline",
        )}
      >
        {plein ? <Minimize aria-hidden className="size-4" /> : <Maximize aria-hidden className="size-4" />}
        {plein ? "Quitter le plein écran" : "Jouer en plein écran"}
      </button>
      <iframe
        ref={iframe}
        data-bip-jeu
        src={url}
        title="Jeu 3D : Bip et le Musée des Étoiles"
        allow="fullscreen; autoplay; gamepad"
        allowFullScreen
        className={cn(
          "w-full bg-black",
          plein
            ? "fixed inset-0 z-30 h-dvh"
            : "aspect-video max-h-[75dvh] min-h-[420px] rounded-xl border shadow-lg",
        )}
      />
    </div>
  )
}
