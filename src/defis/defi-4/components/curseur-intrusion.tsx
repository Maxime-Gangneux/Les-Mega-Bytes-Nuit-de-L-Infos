"use client"

/**
 * Curseur « discrète ↔ bavarde ».
 * Enveloppe locale de la primitive Radix (le Slider shadcn commun ne permet pas de nommer la poignée
 * pour les lecteurs d'écran ; on ne modifie pas src/components/ui pour un seul défi).
 */
import { Slider as SliderPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

type Props = {
  value: number
  onChange: (v: number) => void
  disabled?: boolean
  valueText: string
  className?: string
}

export function CurseurIntrusion({ value, onChange, disabled, valueText, className }: Props) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <SliderPrimitive.Root
        min={0}
        max={100}
        step={5}
        value={[value]}
        disabled={disabled}
        onValueChange={([v]) => onChange(v)}
        className="relative flex h-5 w-full touch-none items-center select-none data-disabled:opacity-50"
      >
        <SliderPrimitive.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-muted">
          <SliderPrimitive.Range className="absolute h-full bg-gradient-to-r from-sky-400 to-violet-500" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label="Niveau d'intrusion de Mnémo"
          aria-valuetext={valueText}
          className="block size-4 rounded-full border-2 border-violet-500 bg-background shadow transition-shadow outline-none hover:ring-4 hover:ring-violet-500/20 focus-visible:ring-4 focus-visible:ring-violet-500/30"
        />
      </SliderPrimitive.Root>
      <div aria-hidden className="flex justify-between text-xs text-muted-foreground">
        <span>Discrète</span>
        <span>Bavarde</span>
      </div>
    </div>
  )
}
