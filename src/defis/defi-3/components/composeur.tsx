"use client"

import { ArrowUp, Square } from "lucide-react"
import { useId } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { MAX_MESSAGE } from "../server/dto"
import type { CopiloteState } from "./use-copilote"

/** Zone de saisie façon ChatGPT : Entrée envoie, Maj+Entrée saute une ligne, le bouton devient « Arrêter » pendant la réponse. */
export function Composeur({
  state,
  inputRef,
}: {
  state: CopiloteState
  inputRef?: React.RefObject<HTMLTextAreaElement | null>
}) {
  const { draft, setDraft, send, stop, pending } = state
  const id = useId()
  const pret = draft.trim().length > 0

  return (
    <form
      className="border-t bg-background p-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (pending) return
        if (pret) send(draft)
      }}
    >
      <Label htmlFor={id} className="sr-only">
        Ta question pour Bip
      </Label>
      <div className="relative flex items-end rounded-2xl border bg-background shadow-xs transition-shadow focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40">
        <Textarea
          id={id}
          ref={inputRef}
          rows={1}
          value={draft}
          maxLength={MAX_MESSAGE}
          placeholder="Emmène-moi voir les tableaux…"
          autoComplete="off"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              if (!pending && pret) send(draft)
            }
          }}
          className="max-h-32 min-h-10 resize-none border-0 bg-transparent py-2.5 pr-12 shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        {pending ? (
          <Button type="button" size="icon" className="absolute right-1.5 bottom-1.5 size-8 rounded-full" onClick={stop} aria-label="Arrêter la réponse">
            <Square className="fill-current" />
          </Button>
        ) : (
          <Button type="submit" size="icon" className="absolute right-1.5 bottom-1.5 size-8 rounded-full" disabled={!pret} aria-label="Envoyer la question">
            <ArrowUp />
          </Button>
        )}
      </div>
      <p className="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
        <span>Bip est une IA : il peut se tromper. Le musée est une fiction.</span>
        <span className="hidden shrink-0 items-center gap-1 sm:inline-flex" aria-hidden>
          <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">Entrée</kbd> envoyer ·
          <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">Alt+A</kbd> fermer
        </span>
        {draft.length > MAX_MESSAGE * 0.8 && (
          <span aria-live="polite">
            {draft.length}/{MAX_MESSAGE}
          </span>
        )}
      </p>
    </form>
  )
}
