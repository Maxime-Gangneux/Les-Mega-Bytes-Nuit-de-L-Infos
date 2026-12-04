import type { CSSProperties } from "react"

import { cn } from "@/lib/utils"

import { Jeton } from "../../components/jeton"
import { composerPile } from "../../components/pile"
import { SYMBOLES } from "../data/symboles"
import { useCompteur } from "../hooks/use-compteur"
import { mulberry32 } from "../lib/aleatoire"
import styles from "../machine.module.css"
import type { Tour } from "../types"

function titre(tour: Tour) {
  const ratio = tour.gain / tour.mise
  if (ratio >= 40) return "🎰 GROS LOT !"
  if (ratio >= 15) return "MÉGA GAIN !"
  if (ratio >= 6) return "SUPER !"
  if (ratio > 1) return "GAGNÉ !"
  return ratio === 1 ? "Remboursé" : "Perdu"
}

export function Resultat({ tour, anime }: { tour: Tour; anime: boolean }) {
  const compte = useCompteur(tour.gain, anime)
  const variation = tour.gain - tour.mise
  const fiche = tour.combinaison ? SYMBOLES[tour.combinaison.oeuvre] : null
  const alea = mulberry32(tour.gain + tour.arrets[0] * 31)
  const jetons = tour.gain > tour.mise ? composerPile(tour.gain).slice(-16) : []
  const gros = tour.gain >= tour.mise * 6
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {[...jetons, ...jetons].map((valeur, i) => (
          <span key={i} className={styles.jaillit} style={{ "--x": `${(alea() - 0.5) * 520}px`, "--h": `${100 + alea() * 190}px`, animationDelay: `${i * 0.05}s` } as CSSProperties}>
            <Jeton valeur={valeur} taille={2.2} />
          </span>
        ))}
      </div>
      <div className={cn("pointer-events-none absolute inset-x-0 flex flex-col items-center gap-0.5 px-3 text-center", gros ? "inset-y-0 justify-center bg-radial from-black/75 via-black/35 to-transparent" : "bottom-0 bg-linear-to-t from-black/95 via-black/75 to-transparent pt-8 pb-2")}>
        <p className={cn(styles.surgit, "font-black italic", gros ? "text-5xl drop-shadow-[0_6px_0_rgb(0_0_0/0.8)] @2xl:text-7xl" : "text-3xl @2xl:text-5xl", tour.gain > tour.mise ? styles.or : "text-white")}>{titre(tour)}</p>
        <p className={cn("font-black tabular-nums", gros ? "text-3xl @2xl:text-5xl" : "text-lg @2xl:text-2xl", variation > 0 ? "text-emerald-300" : "text-red-300")}>
          {variation > 0 ? `GAGNÉ +${Math.max(0, compte - tour.mise)}` : variation < 0 ? `PERDU −${-variation}` : "MISE RENDUE"} 🪙
        </p>
        <p className="text-xs text-white/85">
          {fiche && tour.combinaison
            ? `${tour.combinaison.nombre} × ${fiche.nom} (cote ×${tour.combinaison.cote.toLocaleString("fr-FR")}). ${fiche.phrase}`
            : "Aucune combinaison de trésors sur la ligne centrale."}
          {tour.cadeauFantome > 0 && ` 👻 Cadeau fantôme : +${tour.cadeauFantome}.`}
        </p>
      </div>
    </>
  )
}
