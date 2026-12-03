"use client"

/**
 * Les « outils » de Mnémo : ce qu'il fait avant de répondre (vérifier, regarder la page, chercher dans les fiches…).
 * Même idée que dans ChatGPT ou Claude : un bloc repliable, ouvert pendant le travail, replié ensuite.
 */
import { AnimatePresence, motion } from "motion/react"
import { Check, ChevronRight, Loader2, Minus, ShieldAlert, Wrench } from "lucide-react"
import { useState } from "react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { TexteShimmer } from "./shimmer"
import type { Etape } from "./use-copilote"

function Icone({ status }: { status: Etape["status"] }) {
  if (status === "running") return <Loader2 aria-hidden className="size-3.5 text-violet-500 motion-safe:animate-spin" />
  if (status === "done") return <Check aria-hidden className="size-3.5 text-emerald-500" />
  if (status === "blocked") return <ShieldAlert aria-hidden className="size-3.5 text-amber-500" />
  return <Minus aria-hidden className="size-3.5 text-muted-foreground" />
}

const STATUT_TEXTE: Record<Etape["status"], string> = {
  running: "en cours",
  done: "terminé",
  blocked: "bloqué",
  skipped: "ignoré",
}

export function EtapesMnemo({ etapes, enCours }: { etapes: Etape[]; enCours: boolean }) {
  const [manuel, setManuel] = useState<boolean | null>(null)
  if (etapes.length === 0) return null
  const ouvert = manuel ?? enCours // ouvert pendant le travail, replié ensuite
  const courante = [...etapes].reverse().find((e) => e.status === "running") ?? etapes.at(-1)!
  const bloque = etapes.some((e) => e.status === "blocked")

  return (
    <Collapsible open={ouvert} onOpenChange={setManuel} className="mb-2">
      <CollapsibleTrigger className="group flex max-w-full items-center gap-1.5 rounded-md py-0.5 text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        {enCours ? (
          <>
            <Loader2 aria-hidden className="size-3.5 text-violet-500 motion-safe:animate-spin" />
            <TexteShimmer className="truncate">{courante.label}…</TexteShimmer>
          </>
        ) : (
          <>
            <Wrench aria-hidden className="size-3.5" />
            <span className="truncate">
              {bloque ? "Garde-fou activé" : "Ce que Mnémo a fait"} · {etapes.length} étape{etapes.length > 1 ? "s" : ""}
            </span>
          </>
        )}
        <ChevronRight aria-hidden className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
        <span className="sr-only">{ouvert ? "Masquer les étapes" : "Afficher les étapes"}</span>
      </CollapsibleTrigger>
      <AnimatePresence initial={false}>
        {ouvert && (
          <CollapsibleContent forceMount asChild>
            <motion.ul
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="mt-1.5 ml-[7px] flex flex-col gap-1.5 overflow-hidden border-l pl-3.5"
            >
              {etapes.map((e) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-2 text-xs"
                >
                  <span className="mt-0.5">
                    <Icone status={e.status} />
                  </span>
                  <span className={cn("min-w-0", e.status === "running" ? "text-foreground" : "text-muted-foreground")}>
                    {e.label}
                    <span className="sr-only"> ({STATUT_TEXTE[e.status]})</span>
                    {e.detail && <span className="block text-[11px] text-muted-foreground/80">{e.detail}</span>}
                  </span>
                </motion.li>
              ))}
            </motion.ul>
          </CollapsibleContent>
        )}
      </AnimatePresence>
    </Collapsible>
  )
}
