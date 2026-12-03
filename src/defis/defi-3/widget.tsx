"use client"

/**
 * Widget global du copilote : la fenêtre de discussion avec Mnémo, présente sur toutes les pages.
 *
 * Fusion avec la mascotte (défi 4), sans import entre défis :
 *  - si Mnémo est actif, c'est LUI le bouton : un clic sur le personnage envoie « dots:ouvrir » (basculer) ;
 *  - sinon, ce widget affiche son propre bouton avec le même personnage (composant commun).
 * Raccourci : Alt+A. Le panneau est ancré au-dessus du personnage.
 */
import { AnimatePresence, MotionConfig } from "motion/react"
import { useCallback, useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { useDefiActif } from "@/lib/defis/store"
import { emitDots, onDots } from "@/lib/dots/bus"
import { AvatarMnemo } from "./components/avatar"
import { RACCOURCI } from "./components/donnees"
import { BorderBeam } from "./components/magicui/border-beam"
import { PanneauCopilote } from "./components/panneau"
import { useCopilote } from "./components/use-copilote"

export default function CopiloteWidget() {
  const state = useCopilote()
  const { send, setDraft, pending } = state
  const [open, setOpen] = useState(false)
  const openRef = useRef(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const retour = useRef<HTMLElement | null>(null)
  const mnemoActif = useDefiActif("defi-4")
  const panelId = useId()

  const changeOpen = useCallback((v: boolean) => {
    if (v === openRef.current) return
    openRef.current = v
    setOpen(v)
    emitDots("dots:evenement", { type: v ? "copilote-ouvert" : "copilote-ferme", defi: "defi-3" })
    if (v) {
      retour.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setTimeout(() => inputRef.current?.focus(), 60)
    } else {
      // rend le focus clavier à l'endroit d'où le visiteur est venu (le personnage, en général)
      requestAnimationFrame(() => {
        const cible =
          retour.current && document.contains(retour.current)
            ? retour.current
            : (document.querySelector<HTMLElement>('[data-dots-id="mnemo"]') ?? launcherRef.current)
        cible?.focus()
      })
    }
  }, [])

  // Alt+A ouvre / ferme (e.code : Alt+A produit un autre caractère sur Mac) ; Échap ferme
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") {
        e.preventDefault()
        changeOpen(!openRef.current)
      } else if (e.key === "Escape" && openRef.current && !document.querySelector('[data-slot="popover-content"]')) {
        changeOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [changeOpen])

  // Ouverture demandée par un autre composant (mascotte, page doc, carte d'accueil…)
  useEffect(
    () =>
      onDots("dots:ouvrir", ({ defi, prefill, envoyer, basculer }) => {
        if (defi !== "defi-3") return
        if (basculer) return changeOpen(!openRef.current)
        changeOpen(true)
        if (prefill && envoyer) send(prefill)
        else if (prefill) setDraft(prefill)
      }),
    [changeOpen, send, setDraft],
  )

  return (
    <MotionConfig reducedMotion="user">
      {!mnemoActif && (
        <Button
          ref={launcherRef}
          variant="ghost"
          onClick={() => changeOpen(!openRef.current)}
          aria-label={`Ouvrir Mnémo, copilote du musée (${RACCOURCI})`}
          aria-expanded={open}
          aria-controls={panelId}
          aria-keyshortcuts="Alt+A"
          title={`Discuter avec Mnémo (${RACCOURCI})`}
          className="fixed right-4 bottom-4 z-40 size-16 overflow-hidden rounded-full p-0 shadow-lg hover:bg-transparent"
        >
          <AvatarMnemo size={64} pose={pending ? "think" : "idle"} />
          <BorderBeam size={50} duration={5} colorFrom="#a78bfa" colorTo="#38bdf8" borderWidth={2} />
        </Button>
      )}

      <AnimatePresence>
        {open && (
          <PanneauCopilote
            id={panelId}
            state={state}
            inputRef={inputRef}
            onClose={() => changeOpen(false)}
            onAvantAction={() => changeOpen(false)}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
