import { cn } from "@/lib/utils"

/** Apparence de chaque valeur : couleur ET motif de bord ET chiffre (jamais la couleur seule). */
const STYLES: Record<number, { fond: string; bord: string; ombre: string }> = {
  10: { fond: "#1d4ed8", bord: "#ffffff", ombre: "#14307f" },
  50: { fond: "#dc2626", bord: "#ffffff", ombre: "#7f1515" },
  100: { fond: "#15803d", bord: "#fde68a", ombre: "#0c4a25" },
  500: { fond: "#18181b", bord: "#fbbf24", ombre: "#000000" },
}

type JetonProps = {
  valeur: number
  className?: string
  /** Taille en rem. */
  taille?: number
}

/** Jeton de casino en CSS : disque, liseré à encoches, valeur au centre. */
export function Jeton({ valeur, className, taille = 3.5 }: JetonProps) {
  const s = STYLES[valeur] ?? STYLES[10]
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex select-none items-center justify-center rounded-full font-bold text-white", className)}
      style={{
        width: `${taille}rem`,
        height: `${taille}rem`,
        fontSize: `${taille * 0.3}rem`,
        background: `repeating-conic-gradient(${s.bord} 0 12deg, ${s.fond} 12deg 30deg)`,
        boxShadow: `0 3px 0 ${s.ombre}, 0 6px 10px rgba(0,0,0,0.5)`,
      }}
    >
      <span
        className="flex items-center justify-center rounded-full border-2 border-dashed"
        style={{
          width: "72%",
          height: "72%",
          background: s.fond,
          borderColor: s.bord,
        }}
      >
        {valeur}
      </span>
    </span>
  )
}

type PileProps = {
  pile: number[]
  className?: string
}

/** Pile de jetons vue de trois quarts ; seuls les 14 derniers sont dessinés. */
export function PileJetons({ pile, className }: PileProps) {
  const visibles = pile.slice(-14)
  return (
    <span aria-hidden className={cn("relative block h-20 w-16", className)}>
      {visibles.map((valeur, i) => (
        <span
          key={i}
          className="absolute left-1/2 -translate-x-1/2"
          style={{ bottom: `${i * 5}px`, transform: "translateX(-50%) scaleY(0.55)" }}
        >
          <Jeton valeur={valeur} taille={3} />
        </span>
      ))}
    </span>
  )
}
