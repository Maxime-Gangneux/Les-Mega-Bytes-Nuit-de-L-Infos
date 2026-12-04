"use client"

import type { BipPose } from "@/components/dots/bip"
import { Check, Copy, MoonStar } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { executerAction, genreAction, libelleAction } from "./actions"
import { AvatarBip } from "./avatar"
import { ICONES_ACTION } from "./capacites"
import { NotesReponse } from "./fiabilite"
import { EtapesBip } from "./etapes"
import { TexteMarkdown } from "./markdown"
import type { MessageBip, MessageVisiteur } from "./use-copilote"

export function BulleVisiteur({ message }: { message: MessageVisiteur }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap">
      <span className="sr-only">Toi : </span>
      {message.text}
    </div>
  )
}

type Props = {
  message: MessageBip
  /** Dernier message : avatar animé et relances proposées. */
  derniere: boolean
  /** Humeur de Bip (useHumeurBip), appliquée à l'avatar de la dernière réponse. */
  humeur?: BipPose
  onSuggestion: (texte: string) => void
  /** Appelé avant une action visuelle (ex. replier le panneau pour laisser voir la page). */
  onAvantAction?: () => void
}

export function ReponseBip({ message, derniere, humeur, onSuggestion, onAvantAction }: Props) {
  const router = useRouter()
  const enCours = message.status === "streaming"
  const reply = message.reply
  const texteVisible = enCours ? message.text : message.text.trim()

  const actions = (reply?.actions ?? []).flatMap((a) => {
    const libelle = libelleAction(a)
    return libelle ? [{ a, libelle }] : []
  })
  const suggestions = derniere && !enCours ? (reply?.suggestions ?? []) : []

  const pose = !derniere ? undefined : (humeur ?? (enCours ? (message.text ? "talk" : "think") : "idle"))

  return (
    <div className="flex items-start gap-2.5">
      <AvatarBip size={28} pose={pose} statique={!derniere} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <span className="sr-only">Bip : </span>

        <EtapesBip etapes={message.steps} enCours={enCours} />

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
            {actions.map(({ a, libelle }, i) => {
              const Icone = ICONES_ACTION[genreAction(a)]
              return (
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
                <Icone className="text-violet-500" /> {libelle}
              </Button>
              )
            })}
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
