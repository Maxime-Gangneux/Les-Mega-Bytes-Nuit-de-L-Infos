"use client"

import { useEffect, type CSSProperties } from "react"

import { Jeton } from "./jeton"

export type LotJete = {
  id: number
  valeurs: number[]
  /** Positions relatives au conteneur, en pixels. */
  depart: { x: number; y: number }
  arrivee: { x: number; y: number }
}

/** Les jetons misés sont jetés dans le trou noir : arc, rotation, rétrécissement. */
export function JetonsJetes({ lot, onFini }: { lot: LotJete | null; onFini: () => void }) {
  useEffect(() => {
    if (!lot) return
    const minuterie = window.setTimeout(onFini, 1300)
    return () => window.clearTimeout(minuterie)
  }, [lot, onFini])

  if (!lot || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <style>{`@keyframes ndi-jeton-jete{0%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)}45%{opacity:1;transform:translate(calc(-50% + var(--dx)*0.45),calc(-50% + var(--dy)*0.45 - 90px)) scale(.85) rotate(calc(var(--rot)*0.5))}100%{opacity:.1;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.1) rotate(var(--rot))}}`}</style>
      {lot.valeurs.slice(-14).map((valeur, i) => (
        <span
          key={`${lot.id}-${i}`}
          className="absolute"
          style={
            {
              left: lot.depart.x,
              top: lot.depart.y,
              "--dx": `${lot.arrivee.x - lot.depart.x + (i % 3 - 1) * 6}px`,
              "--dy": `${lot.arrivee.y - lot.depart.y}px`,
              "--rot": `${(i % 2 ? 1 : -1) * (360 + i * 40)}deg`,
              animation: `ndi-jeton-jete 0.75s cubic-bezier(.5,0,.8,.6) ${i * 0.05}s forwards`,
              opacity: 0,
            } as CSSProperties
          }
        >
          <Jeton valeur={valeur} taille={2.4} />
        </span>
      ))}
    </div>
  )
}
