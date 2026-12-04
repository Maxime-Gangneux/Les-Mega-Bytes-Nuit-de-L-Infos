import { Cctv, Dices, Landmark, Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Aperçu du plan du Musée des Étoiles (le jeu 3D de l'accueil), balisé pour les « dots ».
 * Mêmes id que les salles publiées par le jeu (`jeu-salle-<id>`, cf. pont-jeu.ts) : hors du jeu,
 * une action « Emmène-moi » vers une salle met en lumière la carte correspondante.
 */
const SALLES = [
  { id: "musee", nom: "Musée des Étoiles", Icon: Landmark, teinte: "from-amber-400/20 text-amber-600 dark:text-amber-300", info: "objets du quotidien · tableaux" },
  { id: "casino", nom: "Casino Chronos", Icon: Dices, teinte: "from-rose-400/20 text-rose-600 dark:text-rose-300", info: "bornes du défi 1" },
  { id: "surveillance", nom: "Salle de surveillance", Icon: Cctv, teinte: "from-sky-400/20 text-sky-600 dark:text-sky-300", info: "Laser Game (défi 2)" },
  { id: "bonus", nom: "Salle bonus", Icon: Sparkles, teinte: "from-emerald-400/20 text-emerald-600 dark:text-emerald-300", info: "en construction" },
]

export function PlanMusee() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Plan du musée">
      {SALLES.map(({ id, nom, Icon, teinte, info }) => (
        <li
          key={id}
          data-dots-id={`jeu-salle-${id}`}
          data-dots-label={nom}
          data-dots-role="salle"
          className={cn(
            "flex flex-col gap-3 rounded-xl border bg-gradient-to-br to-transparent p-4 transition-shadow outline-none",
            teinte,
          )}
        >
          <Icon aria-hidden className="size-5" />
          <div>
            <p className="font-medium text-foreground">{nom}</p>
            <p className="text-xs text-muted-foreground">{info}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
