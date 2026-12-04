"use client"

/** Ce que Bip sait faire (exemples cliquables) et les raccourcis : accueil et aide du panneau. */
import { BookOpen, Crosshair, ExternalLink, Footprints, Orbit, Puzzle, Timer, Trophy, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type { GenreAction } from "./actions"
import { capacitesBip, RACCOURCIS_SITE, type IdCapacite } from "./donnees"
import { contexteJeu } from "./pont-jeu"

const ICONES: Record<IdCapacite, LucideIcon> = {
  teleport: Orbit,
  guide: Footprints,
  visite: Timer,
  raconte: BookOpen,
  quiz: Trophy,
  defis: Puzzle,
}

/** Icône d'un bouton d'action (même code que les capacités : téléportation, guidage, page). */
export const ICONES_ACTION: Record<GenreAction, LucideIcon> = {
  teleport: Orbit,
  guide: Footprints,
  page: ExternalLink,
  montrer: Crosshair,
}

export function ListeCapacites({ onChoisir, compacte = false }: { onChoisir: (texte: string) => void; compacte?: boolean }) {
  const capacites = capacitesBip(contexteJeu())
  return (
    <ul className="flex w-full flex-col gap-1.5" aria-label="Ce que Bip sait faire">
      {capacites.map((c) => {
        const Icone = ICONES[c.id]
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onChoisir(c.exemple)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl border bg-card px-3 text-left transition-colors outline-none hover:border-violet-500/40 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                compacte ? "py-2" : "py-2.5",
              )}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
                <Icone aria-hidden className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{c.titre}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {c.detail} <span className="text-foreground/70 group-hover:text-foreground">« {c.exemple.replace(/[«»]\s?|\s?[«»]/g, "")} »</span>
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function Touches({ touches }: { touches: string[] }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {touches.map((t, i) => (
        <span key={t} className="inline-flex items-center gap-0.5">
          {i > 0 && <span aria-hidden>+</span>}
          <kbd className="rounded border bg-muted px-1 py-px font-mono text-[10px] leading-none text-foreground">{t}</kbd>
        </span>
      ))}
    </span>
  )
}

export function ListeRaccourcis() {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-xs">
      {RACCOURCIS_SITE.map((r) => (
        <div key={r.action} className="contents">
          <dt>
            <Touches touches={r.touches} />
          </dt>
          <dd className="text-muted-foreground">{r.action}</dd>
        </div>
      ))}
      <div className="contents">
        <dt>
          <Touches touches={["T"]} />
        </dt>
        <dd className="text-muted-foreground">Parler à Bip pendant une partie du jeu 3D</dd>
      </div>
    </dl>
  )
}
