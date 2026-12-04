"use client"

import { SlidersHorizontal } from "lucide-react"
import { useId } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { DUREES, NIVEAUX } from "./donnees"
import type { CopiloteState } from "./use-copilote"

/** Réglages de la visite : pour qui, combien de temps, avec ou sans IA. */
export function OptionsVisite({ state }: { state: CopiloteState }) {
  const { level, setLevel, minutes, setMinutes, sansIA, setSansIA } = state
  const switchId = useId()
  const personnalise = level !== "curious" || minutes !== undefined || sansIA

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="relative" aria-label="Réglages de la visite">
          <SlidersHorizontal />
          {personnalise && <span aria-hidden className="absolute top-1 right-1 size-1.5 rounded-full bg-violet-500" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 gap-4 text-sm">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-xs font-medium text-muted-foreground">Pour qui est la visite ?</legend>
          <div className="flex gap-1.5">
            {NIVEAUX.map((n) => (
              <Segment key={n.id} actif={level === n.id} onClick={() => setLevel(n.id)}>
                {n.libelle}
              </Segment>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-xs font-medium text-muted-foreground">Temps disponible</legend>
          <div className="flex flex-wrap gap-1.5">
            {DUREES.map((d) => (
              <Segment key={d ?? "libre"} actif={minutes === d} onClick={() => setMinutes(d)}>
                {d ? `${d} min` : "Libre"}
              </Segment>
            ))}
          </div>
        </fieldset>
        <Separator />
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor={switchId}>Mode sans IA</Label>
            <span className="text-xs text-muted-foreground">Recherche simple dans les fiches, 0 appel IA</span>
          </div>
          <Switch id={switchId} checked={sansIA} onCheckedChange={setSansIA} />
        </div>
      </PopoverContent>
    </Popover>
  )
}

function Segment({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-1 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        actif ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
      )}
    >
      {children}
    </button>
  )
}
