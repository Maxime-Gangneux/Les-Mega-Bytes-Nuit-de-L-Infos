"use client"

/** Un cheval, une mise, un bouton. */
import { useId } from "react"

import { cn } from "@/lib/utils"

import styles from "../course.module.css"
import type { Preparation } from "../hooks/use-course"
import { calculerGain, miseValide } from "../lib/jetons"
import { Jeton } from "../../components/jeton"
import { Casaque } from "./casaque"
import { decimal, pourcent } from "./formes"

type Props = {
  preparation: Preparation
  solde: number
  pari: number | null
  mise: number
  surPari: (pari: number) => void
  surMise: (mise: number) => void
  surLancer: () => void
}

const MISES = [10, 50, 100, 500]

export function Guichet({ preparation, solde, pari, mise, surPari, surMise, surLancer }: Props) {
  const id = useId()
  const { partants, cotes } = preparation
  const valide = miseValide(mise, solde)
  const pastille = "h-10 min-w-14 rounded-full border border-white/20 px-3 text-sm font-bold tabular-nums transition hover:bg-white/15 disabled:opacity-30"

  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(e) => {
        e.preventDefault()
        if (pari !== null && valide) surLancer()
      }}
    >
      <fieldset>
        <legend className="sr-only">Choisissez votre cheval (probabilités estimées par simulation)</legend>
        <div className="grid grid-cols-2 gap-2 @lg:grid-cols-3">
          {partants.map((p, i) => (
            <label key={p.id} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border-2 border-transparent bg-white/[0.07] p-2 transition hover:bg-white/15 has-focus-visible:ring-2 has-focus-visible:ring-white", pari === i && "border-amber-300 bg-amber-300/20 shadow-[0_0_20px_rgb(252_211_77/0.35)]")}>
              <input type="radio" name={`${id}-cheval`} checked={pari === i} onChange={() => surPari(i)} className="sr-only" />
              <Casaque partant={p} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{p.nom}</span>
                <span className="block text-[0.7rem] text-white/55">
                  {pourcent(cotes[i].probabilite)} de chances
                  {p.marquage > 0.1 && <span title="Marqué par l'IA : vous le jouez souvent"> · 👁<span className="sr-only"> marqué par l&apos;IA</span></span>}
                </span>
              </span>
              <span className="text-lg font-black text-amber-300 tabular-nums">×{decimal(cotes[i].cote)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Mise">
          {MISES.map((v) => (
            <button key={v} type="button" disabled={v > solde} aria-pressed={mise === v} aria-label={`Miser ${v} jetons`} onClick={() => surMise(v)} className={cn("rounded-full transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none disabled:opacity-30", mise === v ? "ring-4 ring-amber-300" : "opacity-80")}>
              <Jeton valeur={v} taille={2.75} />
            </button>
          ))}
          <button type="button" disabled={solde < 10} aria-pressed={mise === solde} onClick={() => surMise(solde)} className={cn(pastille, "border-red-400 text-red-200", mise === solde && "bg-red-600 text-white")}>
            Tapis
          </button>
        </div>
        <button type="submit" disabled={pari === null || !valide} className={cn(styles.bouton, "min-h-12 min-w-56 flex-1 rounded-2xl px-4 text-lg font-black uppercase")}>
          {pari === null ? "Choisis un cheval" : !valide ? "Mise trop haute" : `Go ! · gagne ${calculerGain(mise, cotes[pari].cote)}`}
        </button>
      </div>
    </form>
  )
}
