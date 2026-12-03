"use client"

import { Check, Copy, Crosshair, MoonStar } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { executerAction, libelleAction } from "./actions"
import { AvatarMnemo } from "./avatar"
import { NotesReponse } from "./fiabilite"
import { EtapesMnemo } from "./etapes"
import { TexteMarkdown } from "./markdown"
import type { MessageMnemo, MessageVisiteur } from "./use-copilote"

export function BulleVisiteur({ message }: { message: MessageVisiteur }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap">
      <span className="sr-only">Toi : </span>
      {message.text}
    </div>
  )
}

type Props = {
  message: MessageMnemo
  /** Dernier message : avatar animé et relances proposées. */
  derniere: boolean
  onSuggestion: (texte: string) => void
  /** Appelé avant une action visuelle (ex. replier le panneau pour laisser voir la page). */
  onAvantAction?: () => void
}

export function ReponseMnemo({ message, derniere, onSuggestion, onAvantAction }: Props) {
  const router = useRouter()
  const enCours = message.status === "streaming"
  const reply = message.reply
  const texteVisible = enCours ? message.text : message.text.trim()

  const actions = (reply?.actions ?? []).flatMap((a) => {
    const libelle = libelleAction(a)
    return libelle ? [{ a, libelle }] : []
  })
  const suggestions = derniere && !enCours ? (reply?.suggestions ?? []) : []

  const pose = !derniere ? undefined : enCours ? (message.text ? "talk" : "think") : "idle"

  return (
    <div className="flex items-start gap-2.5">
      <AvatarMnemo size={28} pose={pose} statique={!derniere} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <span className="sr-only">Mnémo : </span>

        <EtapesMnemo etapes={message.steps} enCours={enCours} />

        {reply?.notice && (
          <p role="note" className="mb-2 flex items-start gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-900 dark:text-amber-200">
            <MoonStar aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {reply.notice}
          </p>
        )}

        <TexteMarkdown texte={texteVisible} enCours={enCours} className={cn(reply?.clarity === "erased" && "text-muted-foreground")} />

        {message.status === "stopped" && <p className="mt-1 text-xs text-muted-foreground">Réponse arrêtée.</p>}

        {reply && <NotesReponse reply={reply} />}

        {actions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {actions.map(({ a, libelle }, i) => (
              <Button
                key={i}
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  onAvantAction?.()
                  // laisse le panneau se replier avant de montrer l'élément
                  setTimeout(() => executerAction(a, router), onAvantAction ? 250 : 0)
                }}
              >
                <Crosshair className="text-violet-500" /> {libelle}
              </Button>
            ))}
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Relances possibles">
            {suggestions.map((s) => (
              <Button key={s} size="sm" variant="secondary" className="h-auto rounded-full py-1 text-xs" onClick={() => onSuggestion(s)}>
                {s}
              </Button>
            ))}
          </div>
        )}

        {reply && !enCours && (
          <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground/80">
            <span>
              {reply.meta.aiCalls} appel{reply.meta.aiCalls > 1 ? "s" : ""} IA · {(reply.meta.ms / 1000).toFixed(1)} s
              {reply.meta.cached && " · en cache"}
            </span>
            <BoutonCopier texte={message.text} />
          </div>
        )}
      </div>
    </div>
  )
}

function BoutonCopier({ texte }: { texte: string }) {
  const [fait, setFait] = useState(false)
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={fait ? "Réponse copiée" : "Copier la réponse"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texte)
          setFait(true)
          setTimeout(() => setFait(false), 1800)
        } catch {
          /* presse-papiers indisponible */
        }
      }}
    >
      {fait ? <Check className="text-emerald-500" /> : <Copy />}
    </Button>
  )
}
