"use client"

/** Machine en 2D : repli sans WebGL, même logique. */
import { useMemo } from "react"

import { PAS } from "../lib/animation"
import type { Symbole } from "../types"
import { dessinerSymbole, TOUS } from "./scene/dessins"

export default function Scene2D({ bande, angles }: { bande: string; angles: number[] }) {
  const images = useMemo(() => Object.fromEntries(TOUS.map((s) => [s, dessinerSymbole(s).toDataURL()])) as Record<Symbole, string>, [])
  return (
    <div className="flex h-full items-center justify-center gap-2 p-3" aria-hidden>
      {angles.map((angle, r) => {
        const cran = ((Math.round(angle / PAS) % 20) + 20) % 20
        return (
          <div key={r} className="flex w-1/3 max-w-40 flex-col gap-1">
            {[1, 0, -1].map((d) => (
              <div
                key={d}
                className={d === 0 ? "aspect-[4/3] w-full rounded bg-cover ring-2 ring-rose-500" : "aspect-[4/3] w-full rounded bg-cover opacity-40"}
                style={{ backgroundImage: `url(${images[bande[(cran + d + 20) % 20] as Symbole]})` }}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
