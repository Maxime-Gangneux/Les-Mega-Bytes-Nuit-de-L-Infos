"use client"

import { Minimize2, Settings2 } from "lucide-react"
import { useId } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { levelDescription, levelLabel } from "../engine/rules"
import { useMnemoSettings } from "../engine/settings"
import { CurseurIntrusion } from "./curseur-intrusion"

/** Les réglages de Mnémo : utilisés dans le popover du widget ET sur la page du défi (même store). */
export function ReglagesMnemo({ avecReduire = true }: { avecReduire?: boolean }) {
  const { settings, update, reset } = useMnemoSettings()
  const muteId = useId()
  const clippyId = useId()
  const libelle = levelLabel(settings)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Niveau d&apos;intrusion</span>
          <Badge variant={settings.clippy ? "destructive" : "secondary"}>{libelle}</Badge>
        </div>
        <CurseurIntrusion
          value={settings.intrusion}
          onChange={(v) => update({ intrusion: v })}
          disabled={settings.clippy}
          valueText={`${libelle}, ${settings.intrusion} sur 100`}
        />
        <p className="text-xs text-muted-foreground">{levelDescription(settings)}</p>
      </div>
      <Separator />
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor={muteId}>Muet</Label>
          <span className="text-xs text-muted-foreground">Il reste là, mais ne dit plus rien</span>
        </div>
        <Switch id={muteId} checked={settings.muted} onCheckedChange={(v) => update({ muted: v })} />
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor={clippyId}>Mode Clippy</Label>
          <span className="text-xs text-muted-foreground">Volontairement insupportable, pour comparer</span>
        </div>
        <Switch id={clippyId} checked={settings.clippy} onCheckedChange={(v) => update({ clippy: v })} />
      </div>
      <Separator />
      <div className="flex flex-wrap gap-2">
        {avecReduire && (
          <Button variant="outline" size="sm" onClick={() => update({ minimized: true })}>
            <Minimize2 /> Réduire
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={reset}>
          Réglages par défaut
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        <kbd className="rounded border px-1 font-mono">Alt+M</kbd> réduit ou rappelle Mnémo ·{" "}
        <kbd className="rounded border px-1 font-mono">Échap</kbd> ferme sa bulle. Réglages gardés dans ce navigateur.
      </p>
    </div>
  )
}

export function Controls() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="size-8 rounded-full bg-background/90 shadow-md backdrop-blur" aria-label="Réglages de Mnémo">
          <Settings2 />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" side="top" className="w-80">
        <p className="mb-3 font-medium">Réglages de Mnémo</p>
        <ReglagesMnemo />
      </PopoverContent>
    </Popover>
  )
}
