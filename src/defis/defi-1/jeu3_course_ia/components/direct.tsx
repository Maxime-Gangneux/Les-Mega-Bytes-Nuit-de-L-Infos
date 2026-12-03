/** Habillage superposé à la piste : décompte, classement, bandeau. */
import { cn } from "@/lib/utils"

import styles from "../course.module.css"
import type { Manche } from "../hooks/use-course"
import type { Commentaire } from "../lib/commentaires"
import { LONGUEUR } from "../lib/piste"
import { classementA, etatA } from "../lib/relecture"
import type { Partant } from "../types"
import { Casaque } from "./casaque"
import { rangTexte } from "./formes"

type Props = { partants: Partant[]; manche: Manche; temps: number; commentaire: Commentaire | null; surPasser: () => void }

export function Direct({ partants, manche, temps, commentaire, surPasser }: Props) {
  const { course, pari } = manche
  const t = Math.max(0, temps)
  const classement = classementA(course, t)
  const distances = partants.map((_, i) => Math.min(1, etatA(course, i, t).s / LONGUEUR))
  const rang = classement.indexOf(pari)

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2.5">
      <div className="flex items-start justify-between gap-2">
        <p className={cn("rounded-xl px-3 py-1 text-2xl font-black tabular-nums backdrop-blur @2xl:text-3xl", temps > 0 && rang === 0 ? "bg-emerald-400 text-black" : "bg-black/55")}>
          {temps > 0 ? rangTexte(rang) : "—"}
        </p>
        <ol className="flex gap-1 rounded-full bg-black/55 p-1 backdrop-blur" aria-label="Classement en direct">
          {classement.map((i) => (
            <li key={partants[i].id}>
              <Casaque partant={partants[i]} className={cn("size-6 text-xs", i === pari && "ring-2 ring-amber-300")} />
              <span className="sr-only">{partants[i].nom}</span>
            </li>
          ))}
        </ol>
      </div>

      {temps <= 0.8 && (
        <p key={Math.ceil(-temps / 0.7)} className={cn(styles.surgit, "absolute inset-0 flex items-center justify-center text-8xl font-black text-white italic drop-shadow-[0_6px_0_rgb(0_0_0/0.7)]")}>
          {temps <= 0 && Math.ceil(-temps / 0.7) > 0 ? Math.ceil(-temps / 0.7) : "GO !"}
        </p>
      )}

      <div className="flex flex-col gap-2">
        {commentaire && temps > 0.8 && (
          <p key={commentaire.t} className={cn(styles.glisse, "self-center rounded-full bg-black/65 px-4 py-1 text-center text-sm font-black uppercase italic backdrop-blur @2xl:text-base", commentaire.fort && "bg-amber-400 text-black")}>
            {commentaire.texte}
          </p>
        )}
        <div className="flex items-center gap-3">
          <div className="relative h-2 flex-1 rounded-full bg-black/55" aria-hidden>
            {partants.map((p, i) => (
              <span key={p.id} className={cn("absolute -top-0.5 size-3 -translate-x-1/2 rounded-full", i === pari && "z-10 -top-1 size-4 border-2 border-white")} style={{ left: `${distances[i] * 98 + 1}%`, background: p.casaque }} />
            ))}
          </div>
          <button type="button" onClick={surPasser} className="pointer-events-auto rounded-full bg-black/55 px-3 py-1 text-xs backdrop-blur hover:bg-black">
            Passer ⏭
          </button>
        </div>
      </div>
    </div>
  )
}
