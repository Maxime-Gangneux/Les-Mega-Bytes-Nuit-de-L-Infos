"use client"

/**
 * Bip, le robot guide, en version compagnon d'interface (son visage-écran). Rendu sur toutes les pages quand le défi 4 est actif.
 * - capteurs de contexte : ../engine/triggers.ts
 * - « corps » des dots : exécute les actions validées envoyées par le copilote via le bus
 * - fusion avec le copilote (défi 3) : un clic sur le personnage ouvre la discussion, et il réagit
 *   (il réfléchit, il parle) à ce qui s'y passe. Aucun import entre défis : tout passe par le bus.
 */
import { MotionConfig, useReducedMotion } from "motion/react"
import { VolumeX } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { VisageBip, VisageBipStatique } from "@/components/dots/bip"
import { Button } from "@/components/ui/button"
import { useDefiActif } from "@/lib/defis/store"
import { emitDots, onDots, registerDotsExecutor, type EtatCopilote } from "@/lib/dots/bus"
import { findDotsTarget } from "@/lib/dots/scene"
import type { Action } from "@/lib/dots/types"
import { cn } from "@/lib/utils"
import type { PetPose } from "../engine/rules"
import { usePontJeuMascotte } from "../engine/pont-jeu"
import { useMnemoSettings } from "../engine/settings"
import { useMnemoTriggers, type Draft, type MnemoMessage } from "../engine/triggers"
import { Bubble } from "./bubble"
import { Controls } from "./controls"
import { Spotlight } from "./spotlight"

export function MnemoWidget() {
  const { settings, update, ready } = useMnemoSettings()
  const reduce = useReducedMotion()
  const copiloteDispo = useDefiActif("defi-3")
  const [chatOuvertBrut, setChatOuvert] = useState(false)
  const chatOuvert = chatOuvertBrut && copiloteDispo
  const [etat, setEtat] = useState<EtatCopilote>("repos")
  const [message, setMessage] = useState<MnemoMessage | null>(null)
  const [pose, setPoseState] = useState<PetPose>("idle")
  const [spot, setSpot] = useState<{ el: HTMLElement; from: DOMRect | null; duree: number } | null>(null)
  const petRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(0)
  const poseTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const msgTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const enabled = ready && !settings.muted && !settings.minimized

  const setPose = useCallback((p: PetPose, ms = 2800) => {
    setPoseState(p)
    clearTimeout(poseTimer.current)
    if (ms > 0) poseTimer.current = setTimeout(() => setPoseState("idle"), ms)
  }, [])

  const emit = useCallback(
    (m: Draft) => {
      setMessage({ ...m, id: ++idRef.current })
      setPose(m.pose)
      // une bulle sans action disparaît seule ; une aide avec bouton reste jusqu'à ce qu'on la ferme
      clearTimeout(msgTimer.current)
      if (!m.cible && !m.bouton) msgTimer.current = setTimeout(() => setMessage(null), 9000)
    },
    [setPose],
  )

  useMnemoTriggers(settings, enabled, { copiloteDispo, chatOuvert }, emit)
  // Mêmes réglages pour le Bip du jeu 3D (accueil) ; Alt+M pressé dans le jeu le réduit / le rappelle
  usePontJeuMascotte(settings, ready, () => update({ minimized: !settings.minimized }))

  const clearSpot = useCallback(() => setSpot(null), [])
  const close = useCallback(() => setMessage(null), [])

  /** Montre un élément : défilement, focus clavier, étincelles qui volent puis halo. */
  const montrer = useCallback(
    (el: HTMLElement, { focus = true, duree = 4500 } = {}) => {
      el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" })
      if (focus) {
        if (!el.hasAttribute("tabindex") && !el.matches("a,button,input,select,textarea")) el.setAttribute("tabindex", "-1")
        el.focus({ preventScroll: true })
      }
      setSpot({ el, from: petRef.current?.getBoundingClientRect() ?? null, duree })
      setPose("point")
    },
    [reduce, setPose],
  )

  // Ce que dit la fenêtre de discussion (via le bus) : il écoute, réfléchit, parle, réagit à la réponse
  useEffect(
    () =>
      onDots("dots:evenement", (d) => {
        if (d.type === "copilote-ouvert") {
          setChatOuvert(true)
          setMessage(null)
        } else if (d.type === "copilote-ferme") {
          setChatOuvert(false)
          setEtat("repos")
        } else if (d.type === "copilote-etat") {
          setEtat(d.etat ?? "repos")
        } else if (d.type === "copilote-reponse" && d.clarity) {
          // il se réjouit d'une réponse sourcée, et s'éteint un à un quand il n'a rien trouvé
          setPose(d.clarity === "erased" ? "fade" : d.clarity === "clear" ? "celebrate" : "talk", 2600)
        }
      }),
    [setPose],
  )

  // Bip est le « corps » : il exécute les actions du copilote (déjà validées, déclenchées par un clic).
  useEffect(() => {
    if (!ready) return
    const unregister = registerDotsExecutor("mnemo")
    const off = onDots("dots:actions", ({ actions }) => {
      for (const a of actions as Action[]) {
        if (a.type === "say") {
          if (!settings.muted) emit({ kind: "idle", pose: "talk", text: a.text })
          continue
        }
        if (a.type === "navigate" || a.type === "open") continue // gérés par l'émetteur, avec confirmation
        const el = findDotsTarget(a.target)
        if (!el) continue
        if (settings.minimized) update({ minimized: false })
        if (a.type === "scroll") el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" })
        else if (a.type === "focus") montrer(el, { duree: 2500 })
        else montrer(el, { focus: a.type === "point", duree: a.type === "highlight" ? 6000 : 4500 })
        // annonce texte de l'action visuelle (compréhensible sans voir l'animation)
        const label = el.dataset.dotsLabel ?? "cet élément"
        if (!settings.muted) emit({ kind: "idle", pose: "point", text: `Je te montre : ${label}.` })
      }
    })
    return () => {
      off()
      unregister()
    }
  }, [ready, settings.muted, settings.minimized, update, emit, montrer, reduce])

  // Échap ferme la bulle
  useEffect(() => {
    if (!message) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [message, close])

  // Alt+M : réduire / rappeler (e.code car Alt+M donne « µ » sur Mac)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyM") {
        e.preventDefault()
        update({ minimized: !settings.minimized })
        close()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [settings.minimized, update, close])

  const presentation = () =>
    emit({
      kind: "bienvenue",
      pose: "celebrate",
      text: "Bip bip ! Je suis Bip, le robot guide du Musée des Étoiles. Je t'aide quand ça coince. Alt+M pour me réduire.",
    })

  // Clic sur le personnage : ouvre ou ferme la discussion si le copilote est actif, sinon il se présente
  const surLePersonnage = () => {
    if (copiloteDispo) emitDots("dots:ouvrir", { defi: "defi-3", basculer: true })
    else if (!settings.muted) presentation()
  }

  if (!ready) return null

  // Ce que fait le personnage : la discussion prime, puis ses propres réactions
  const poseAffichee: PetPose =
    chatOuvert && etat === "reflechit"
      ? "think"
      : chatOuvert && etat === "parle"
        ? "talk"
        : pose !== "idle"
          ? pose
          : chatOuvert
            ? "listen"
            : settings.muted
              ? "sleep"
              : "idle"

  return (
    <MotionConfig reducedMotion="user">
      {spot && <Spotlight target={spot.el} from={spot.from} duree={spot.duree} onDone={clearSpot} />}
      <aside aria-label="Bip, compagnon d'interface" className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
        {enabled && <Bubble message={message} clippy={settings.clippy} onClose={close} onMontrer={() => message?.cible && montrer(message.cible)} />}

        {settings.minimized ? (
          <Button
            variant="outline"
            className="size-12 rounded-full bg-gradient-to-br from-slate-900 to-indigo-950 p-0 shadow-lg ring-1 ring-white/10 hover:opacity-90"
            onClick={() => update({ minimized: false })}
            aria-label="Rappeler Bip (Alt+M)"
            aria-keyshortcuts="Alt+M"
            title="Rappeler Bip (Alt+M)"
          >
            <VisageBipStatique size={36} endormi />
          </Button>
        ) : (
          <div className="flex items-end gap-1.5">
            <div className="flex flex-col items-center gap-1.5">
              {settings.muted && (
                <span className="flex size-8 items-center justify-center rounded-full border bg-background/90 text-muted-foreground shadow-md" title="Bip est en muet">
                  <VolumeX className="size-4" aria-hidden />
                  <span className="sr-only">Bip est en muet</span>
                </span>
              )}
              <Controls />
            </div>
            <div
              ref={petRef}
              className={cn(
                "rounded-full bg-gradient-to-br from-slate-900 to-indigo-950 p-1 shadow-lg ring-1 ring-white/10 transition-shadow",
                poseAffichee === "alert" && "ring-2 ring-destructive/60",
                chatOuvert && "ring-2 ring-violet-400/60",
                settings.clippy && "ring-2 ring-amber-400/70",
              )}
            >
              <button
                type="button"
                data-dots-id="mnemo"
                data-dots-label="Bip"
                onClick={surLePersonnage}
                aria-label={copiloteDispo ? "Discuter avec Bip (Alt+A)" : "Bip : se présenter"}
                aria-haspopup={copiloteDispo ? "dialog" : undefined}
                aria-expanded={copiloteDispo ? chatOuvert : undefined}
                aria-keyshortcuts={copiloteDispo ? "Alt+A" : undefined}
                className="block rounded-full outline-none focus-visible:ring-3 focus-visible:ring-sky-400/60"
              >
                <VisageBip pose={poseAffichee} size={64} />
              </button>
            </div>
          </div>
        )}
      </aside>
    </MotionConfig>
  )
}
