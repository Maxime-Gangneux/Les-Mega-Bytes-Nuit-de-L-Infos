"use client"

/**
 * Mini fenêtre de discussion avec Bip (même esprit que ChatGPT, en petit) :
 * suggestions au démarrage, messages en streaming, étapes d'outils repliables, relances, composeur.
 */
import { AnimatePresence, motion } from "motion/react"
import { ArrowDown, CircleHelp, ExternalLink, SquarePen, X } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AvatarBip } from "./avatar"
import { ListeCapacites, ListeRaccourcis } from "./capacites"
import { Composeur } from "./composeur"
import { RACCOURCI, SCENARIOS_JURY } from "./donnees"
import { BorderBeam } from "./magicui/border-beam"
import { useHumeurBip } from "./humeur"
import { BulleVisiteur, ReponseBip } from "./messages"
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
  const [aide, setAide] = useState(false)
  const humeur = useHumeurBip(state)
  const choisir = (texte: string) => {
    setAide(false)
    send(texte)
  }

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
    derniere?.role === "assistant" ? (derniere.status === "streaming" ? "Bip réfléchit…" : `Bip : ${derniere.text}`) : ""

  return (
    <motion.div
      id={id}
      role="dialog"
      aria-label="Discussion avec Bip, guide du musée"
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      style={{ transformOrigin: "bottom right" }}
      className="fixed inset-x-2 bottom-24 z-50 flex h-[min(38rem,calc(100dvh-7.5rem))] flex-col overflow-hidden rounded-2xl border bg-background text-foreground shadow-2xl sm:right-4 sm:left-auto sm:w-[26rem]"
    >
      {pending && <BorderBeam size={140} duration={3.5} colorFrom="#8b5cf6" colorTo="#38bdf8" borderWidth={2} />}

      <header className="flex items-center gap-2.5 border-b px-3 py-2.5">
        <AvatarBip size={36} pose={humeur} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm leading-tight font-semibold">Bip</h2>
          <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <span aria-hidden className={cn("size-1.5 rounded-full", sansIA ? "bg-amber-500" : "bg-emerald-500")} />
            {sansIA ? "Mode sans IA" : "Guide du musée · IA"}
          </p>
        </div>
        <OptionsVisite state={state} />
        <Button
          variant={aide ? "secondary" : "ghost"}
          size="icon-sm"
          onClick={() => setAide((a) => !a)}
          aria-pressed={aide}
          aria-label="Ce que Bip sait faire et raccourcis"
          title="Ce que je sais faire"
        >
          <CircleHelp />
        </Button>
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

        {aide ? (
          <Aide onChoisir={choisir} />
        ) : vide ? (
          <Accueil onChoisir={choisir} humeur={humeur} />
        ) : (
          <ol ref={contenuRef} aria-label="Conversation avec Bip" className="flex flex-col gap-5">
            {messages.map((m, i) => (
              <motion.li key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                {m.role === "user" ? (
                  <BulleVisiteur message={m} />
                ) : (
                  <ReponseBip
                    message={m}
                    derniere={i === messages.length - 1}
                    humeur={humeur}
                    onSuggestion={(t) => send(t)}
                    onAvantAction={onAvantAction}
                  />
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

function Accueil({ onChoisir, humeur }: { onChoisir: (texte: string) => void; humeur: React.ComponentProps<typeof AvatarBip>["pose"] }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <AvatarBip size={64} pose={humeur} />
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold tracking-tight">Salut, je suis Bip</h3>
        <p className="mx-auto max-w-[19rem] text-sm text-muted-foreground">
          Le petit robot guide du Musée des Étoiles. Voilà ce que je sais faire, clique pour essayer :
        </p>
      </div>
      <ListeCapacites onChoisir={onChoisir} />
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <span>Essais du jury :</span>
        {SCENARIOS_JURY.filter((s) => s.type !== "normale").map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onChoisir(s.requete)}
            className="rounded-full border px-2 py-0.5 transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {s.chip}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Aide accessible à tout moment (bouton « ? ») : capacités et raccourcis. */
function Aide({ onChoisir }: { onChoisir: (texte: string) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="aide-capacites" className="flex flex-col gap-2">
        <h3 id="aide-capacites" className="text-sm font-semibold">
          Ce que je sais faire
        </h3>
        <ListeCapacites onChoisir={onChoisir} compacte />
      </section>
      <section aria-labelledby="aide-raccourcis" className="flex flex-col gap-2">
        <h3 id="aide-raccourcis" className="text-sm font-semibold">
          Raccourcis
        </h3>
        <ListeRaccourcis />
      </section>
    </div>
  )
}
