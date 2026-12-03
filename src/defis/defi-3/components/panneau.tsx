"use client"

/**
 * Mini fenêtre de discussion avec Mnémo (même esprit que ChatGPT, en petit) :
 * suggestions au démarrage, messages en streaming, étapes d'outils repliables, relances, composeur.
 */
import { AnimatePresence, motion } from "motion/react"
import { ArrowDown, ExternalLink, SquarePen, X } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AvatarMnemo } from "./avatar"
import { Composeur } from "./composeur"
import { RACCOURCI, SCENARIOS_JURY } from "./donnees"
import { BorderBeam } from "./magicui/border-beam"
import { BulleVisiteur, ReponseMnemo } from "./messages"
import { OptionsVisite } from "./options"
import type { CopiloteState } from "./use-copilote"

type Props = {
  id: string
  state: CopiloteState
  onClose: () => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
  /** Appelé avant d'exécuter une action visuelle (replier le panneau pour laisser voir la page). */
  onAvantAction?: () => void
}

export function PanneauCopilote({ id, state, onClose, inputRef, onAvantAction }: Props) {
  const { messages, pending, send, reset, sansIA } = state
  const zoneRef = useRef<HTMLDivElement>(null)
  const collee = useRef(true) // le visiteur est en bas : on suit le texte qui arrive
  const [sauter, setSauter] = useState(false)

  const versLeBas = useCallback((smooth = false) => {
    const el = zoneRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" })
  }, [])

  // Suit le streaming tant que le visiteur n'a pas remonté pour relire. On observe la hauteur du contenu
  // (le texte qui arrive, les étapes qui se replient) plutôt que seulement la liste des messages.
  const contenuRef = useRef<HTMLOListElement>(null)
  const vide = messages.length === 0
  useEffect(() => {
    if (collee.current) versLeBas()
  }, [messages, versLeBas])
  useEffect(() => {
    const el = contenuRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => {
      if (collee.current) versLeBas()
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [versLeBas, vide])

  const derniere = messages.at(-1)
  // Annonce pour lecteurs d'écran : une seule fois au début, puis la réponse complète à la fin (jamais mot à mot)
  const annonce =
    derniere?.role === "assistant" ? (derniere.status === "streaming" ? "Mnémo réfléchit…" : `Mnémo : ${derniere.text}`) : ""

  return (
    <motion.div
      id={id}
      role="dialog"
      aria-label="Discussion avec Mnémo, copilote du musée"
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      style={{ transformOrigin: "bottom right" }}
      className="fixed inset-x-2 bottom-24 z-50 flex h-[min(38rem,calc(100dvh-7.5rem))] flex-col overflow-hidden rounded-2xl border bg-background text-foreground shadow-2xl sm:right-4 sm:left-auto sm:w-[26rem]"
    >
      {pending && <BorderBeam size={140} duration={3.5} colorFrom="#8b5cf6" colorTo="#38bdf8" borderWidth={2} />}

      <header className="flex items-center gap-2.5 border-b px-3 py-2.5">
        <AvatarMnemo size={36} pose={pending ? "think" : "idle"} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm leading-tight font-semibold">Mnémo</h2>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <span aria-hidden className={cn("size-1.5 rounded-full", sansIA ? "bg-amber-500" : "bg-emerald-500")} />
            {sansIA ? "Mode sans IA" : "Copilote du musée · IA"}
          </p>
        </div>
        <OptionsVisite state={state} />
        <Button variant="ghost" size="icon-sm" onClick={reset} disabled={messages.length === 0} aria-label="Nouvelle conversation">
          <SquarePen />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={`Fermer la discussion (Échap)`}>
          <X />
        </Button>
      </header>

      <div
        ref={zoneRef}
        onScroll={(e) => {
          const el = e.currentTarget
          const enBas = el.scrollHeight - el.scrollTop - el.clientHeight < 60
          collee.current = enBas
          setSauter(!enBas)
        }}
        className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4"
      >
        <div className="sr-only" role="status" aria-live="polite">
          {annonce}
        </div>

        {vide ? (
          <Accueil onChoisir={(t) => send(t)} />
        ) : (
          <ol ref={contenuRef} aria-label="Conversation avec Mnémo" className="flex flex-col gap-5">
            {messages.map((m, i) => (
              <motion.li key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                {m.role === "user" ? (
                  <BulleVisiteur message={m} />
                ) : (
                  <ReponseMnemo message={m} derniere={i === messages.length - 1} onSuggestion={(t) => send(t)} onAvantAction={onAvantAction} />
                )}
              </motion.li>
            ))}
          </ol>
        )}

        <AnimatePresence>
          {sauter && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="sticky bottom-0 z-10 flex justify-center"
            >
              <Button
                size="icon-sm"
                variant="outline"
                className="rounded-full bg-background shadow-md"
                aria-label="Aller au dernier message"
                onClick={() => {
                  collee.current = true
                  versLeBas(true)
                }}
              >
                <ArrowDown />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Composeur state={state} inputRef={inputRef} />
      <Link
        href="/defis/defi-3"
        onClick={onClose}
        className="flex items-center justify-center gap-1 border-t bg-muted/30 py-1.5 text-[11px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        Comment marche notre copilote ? <ExternalLink className="size-3" />
        <span className="sr-only">({RACCOURCI} pour ouvrir ou fermer)</span>
      </Link>
    </motion.div>
  )
}

function Accueil({ onChoisir }: { onChoisir: (texte: string) => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 py-2 text-center">
      <AvatarMnemo size={72} />
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold tracking-tight">Salut, je suis Mnémo</h3>
        <p className="mx-auto max-w-[17rem] text-sm text-muted-foreground">
          Je prépare ta visite du musée 2006-2046. Dis-moi ton temps et ce qui t&apos;intéresse.
        </p>
      </div>
      <ul className="flex w-full flex-col gap-2">
        {SCENARIOS_JURY.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onChoisir(s.requete)}
              className="w-full rounded-xl border bg-card px-3.5 py-2.5 text-left text-sm transition-colors outline-none hover:border-violet-500/40 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {s.chip}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
