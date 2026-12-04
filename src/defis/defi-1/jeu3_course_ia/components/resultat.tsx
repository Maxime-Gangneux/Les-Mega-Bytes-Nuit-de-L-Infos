import { cn } from "@/lib/utils"

import styles from "../course.module.css"
import type { Manche } from "../hooks/use-course"
import { useCompteur } from "../hooks/use-compteur"
import { mulberry32 } from "../lib/aleatoire"
import type { Reglement } from "../lib/stockage"
import type { Partant } from "../types"
import { decimal, rangTexte } from "./formes"

const alea = mulberry32(11)
const PLUIE = Array.from({ length: 80 }, (_, i) => ({
  or: i % 3 === 0,
  style: {
    left: `${alea() * 100}%`,
    animationDelay: `${alea() * 0.8}s`,
    animationDuration: `${1.4 + alea() * 1.6}s`,
    background: i % 3 === 0 ? undefined : ["#fde047", "#f472b6", "#38bdf8", "#4ade80", "#ffffff"][i % 5],
  },
}))

type Props = { partants: Partant[]; manche: Manche; reglement: Reglement; anime: boolean; surSuite: () => void }

export function Resultat({ partants, manche, reglement, anime, surSuite }: Props) {
  const { course, pari, cote } = manche
  const { gagne, serie } = reglement
  const net = useCompteur(reglement.variation, anime, 0)
  const rang = course.ordre.indexOf(pari)
  const vainqueur = partants[course.ordre[0]]
  const titre = !gagne ? "Raté !" : cote >= 8 ? "JACKPOT !" : cote >= 4 ? "ÉNORME !" : "GAGNÉ !"

  return (
    <div className="absolute inset-0 overflow-auto bg-linear-to-b from-black/70 via-black/15 via-55% to-transparent">
      {gagne && (
        <div className={styles.confettis} aria-hidden>
          {PLUIE.map((c, i) => (
            <span key={i} className={c.or ? styles.piece : undefined} style={c.style} />
          ))}
        </div>
      )}
      <div className="relative flex min-h-full flex-col items-center justify-start gap-1.5 p-3 pt-5 text-center drop-shadow-[0_2px_8px_rgb(0_0_0/0.9)]">
        <p className={cn(styles.surgit, "text-5xl font-black italic @2xl:text-7xl", gagne ? styles.or : "text-white")}>{titre}</p>
        <p className={cn("text-3xl font-black tabular-nums @2xl:text-5xl", gagne ? "text-emerald-300" : "text-red-300")}>
          {gagne ? `+${net}` : reglement.variation} 🪙
        </p>
        <p className="text-sm text-white/85">
          {gagne
            ? `${vainqueur.nom} à ×${decimal(cote)} · ticket payé ${reglement.gain}`
            : `Vainqueur : ${vainqueur.nom} · le vôtre finit ${rangTexte(rang)}`}
        </p>
        {serie > 1 && <p className={cn(styles.surgit, "rounded-full bg-orange-600 px-4 py-1 font-black")}>🔥 {serie} d&apos;affilée !</p>}
        <button type="button" onClick={surSuite} className={cn(styles.bouton, "mt-2 rounded-2xl px-8 py-3 text-xl font-black uppercase")}>
          Encore ! ▶
        </button>
      </div>
    </div>
  )
}
