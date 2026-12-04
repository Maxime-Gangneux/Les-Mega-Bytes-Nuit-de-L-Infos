"use client"

import { useEffect, useState, type CSSProperties } from "react"

import { Jeton } from "./jeton"

/** Variation de jetons en français : « +1 250 » ou « −40 » (sans dépendre de l'ICU du navigateur). */
export function formaterVariation(n: number): string {
  const brut = String(Math.abs(Math.trunc(n))).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f")
  return `${n >= 0 ? "+" : "−"}${brut}`
}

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
