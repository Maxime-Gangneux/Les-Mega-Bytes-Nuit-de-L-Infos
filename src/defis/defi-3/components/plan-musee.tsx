import { Brain, HeartPulse, Waves, Zap } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Aperçu du plan du musée, balisé pour les « dots ».
 * Les id `room-<salle>` sont ceux que le copilote utilise dans ses actions :
 * l'équipe thème n'a qu'à réutiliser les mêmes data-dots-id sur ses vraies salles.
 */
const SALLES = [
  { id: "energie", nom: "Salle Énergie", Icon: Zap, teinte: "from-amber-400/20 text-amber-600 dark:text-amber-300", nb: 2 },
  { id: "sante", nom: "Salle Santé", Icon: HeartPulse, teinte: "from-rose-400/20 text-rose-600 dark:text-rose-300", nb: 2 },
  { id: "ocean", nom: "Salle Océan", Icon: Waves, teinte: "from-sky-400/20 text-sky-600 dark:text-sky-300", nb: 1 },
  { id: "memoire", nom: "Grenier des souvenirs", Icon: Brain, teinte: "from-violet-400/20 text-violet-600 dark:text-violet-300", nb: 1 },
]

export function PlanMusee() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Plan du musée">
      {SALLES.map(({ id, nom, Icon, teinte, nb }) => (
        <li
          key={id}
          data-dots-id={`room-${id}`}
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
            <p className="text-xs text-muted-foreground">
              {nb} exposition{nb > 1 ? "s" : ""}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
