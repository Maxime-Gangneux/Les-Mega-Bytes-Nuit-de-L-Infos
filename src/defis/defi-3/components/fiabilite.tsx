import { CircleSlash, FileText, Info, TriangleAlert } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ChatReply, Clarity } from "../server/dto"
import { FIABILITE } from "./donnees"

const STYLE: Record<Clarity, string> = {
  clear: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  blurry: "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  erased: "border-border bg-muted/60 text-muted-foreground",
}

const ICONE = { clear: FileText, blurry: TriangleAlert, erased: CircleSlash }

/** Pastille de fiabilité : libellé en toutes lettres + icône (jamais la couleur seule). */
export function PastilleFiabilite({ clarity, className }: { clarity: Clarity; className?: string }) {
  const Icon = ICONE[clarity]
  return (
    <Badge variant="outline" className={cn("gap-1.5 font-normal", STYLE[clarity], className)} title={FIABILITE[clarity].explication}>
      <Icon aria-hidden />
      {FIABILITE[clarity].libelle}
    </Badge>
  )
}

/** Sous une réponse : avertissement si elle est partielle ou sans source, fiches citées, limites connues. */
export function NotesReponse({ reply }: { reply: ChatReply }) {
  const { clarity, sourcesDetail, limits } = reply
  return (
    <div className="mt-3 flex flex-col gap-2 text-xs">
      {clarity !== "clear" && (
        <p role="note" className={cn("flex items-start gap-2 rounded-lg border px-2.5 py-2", STYLE[clarity])}>
          {clarity === "blurry" ? <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" /> : <CircleSlash aria-hidden className="mt-0.5 size-3.5 shrink-0" />}
          <span>
            <span className="font-medium">{FIABILITE[clarity].libelle}.</span> {FIABILITE[clarity].explication}
          </span>
        </p>
      )}

      {sourcesDetail.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground">Sources</span>
          <ul className="flex flex-wrap gap-1">
            {sourcesDetail.map((s) => (
              <li key={s.id}>
                <Badge variant="outline" className="gap-1 font-normal">
                  <FileText aria-hidden />
                  {s.title} · {s.year}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}

      {limits && (
        <p className="flex items-start gap-1.5 text-muted-foreground">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span>
            <span className="font-medium">Limites : </span>
            {limits}
          </span>
        </p>
      )}
    </div>
  )
}
