"use client"

import { useEffect, useState, type CSSProperties } from "react"

import { formaterVariation } from "../lib/format"
import { Jeton } from "./jeton"

type Eclat = { id: number; dx: number; dy: number; rot: number; delai: number; valeur: number }

const VALEURS = [10, 50, 100, 500]

/** Pluie de jetons qui jaillissent à chaque déclenchement (désactivée si les animations sont réduites). */
export function PluieJetons({ declencheur, quantite }: { declencheur: number; quantite: number }) {
  const [eclats, setEclats] = useState<Eclat[]>([])

  useEffect(() => {
    if (declencheur === 0) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    setEclats(
      Array.from({ length: quantite }, (_, i) => ({
        id: declencheur * 1000 + i,
        dx: (Math.random() - 0.5) * 520,
        dy: -(120 + Math.random() * 260),
        rot: (Math.random() - 0.5) * 900,
        delai: Math.random() * 0.25,
        valeur: VALEURS[Math.floor(Math.random() * VALEURS.length)],
      }))
    )
    const minuterie = window.setTimeout(() => setEclats([]), 1900)
    return () => window.clearTimeout(minuterie)
  }, [declencheur, quantite])

  if (eclats.length === 0) return null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <style>{`@keyframes ndi-jeton-jaillit{0%{opacity:1;transform:translate(0,0) rotate(0)}60%{opacity:1}100%{opacity:0;transform:translate(var(--dx),calc(var(--dy) + 420px)) rotate(var(--rot))}}`}</style>
      {eclats.map((e) => (
        <span
          key={e.id}
          className="absolute left-1/2 top-[45%]"
          style={
            {
              "--dx": `${e.dx}px`,
              "--dy": `${e.dy}px`,
              "--rot": `${e.rot}deg`,
              animation: `ndi-jeton-jaillit 1.5s cubic-bezier(.2,.7,.4,1) ${e.delai}s forwards`,
              opacity: 0,
            } as CSSProperties
          }
        >
          <Jeton valeur={e.valeur} taille={2} />
        </span>
      ))}
    </div>
  )
}

/** Compteur de gain qui défile rapidement de 0 jusqu'à la valeur finale. */
export function CompteurGain({ valeur }: { valeur: number }) {
  const [affichee, setAffichee] = useState(0)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || valeur <= 0) {
      setAffichee(valeur)
      return
    }
    const debut = performance.now()
    let id = 0
    const pas = (now: number) => {
      const k = Math.min(1, (now - debut) / 900)
      setAffichee(Math.round(valeur * (1 - Math.pow(1 - k, 3))))
      if (k < 1) id = requestAnimationFrame(pas)
    }
    id = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(id)
  }, [valeur])

  return <>{formaterVariation(valeur > 0 ? affichee : valeur)}</>
}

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
