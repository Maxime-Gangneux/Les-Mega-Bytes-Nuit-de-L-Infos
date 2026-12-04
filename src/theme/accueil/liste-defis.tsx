"use client"

/**
 * Grille des défis de l'accueil.
 * Lit les infos des défis dans le store (déjà envoyées à toutes les pages par le layout) au lieu d'importer
 * src/defis/registry.ts : importer le registre ici embarquerait le code des 5 défis dans la page d'accueil
 * (jeux 3D compris) et ralentirait son chargement.
 */
import { useDefis } from "@/lib/defis/store"

import { CarteDefi } from "./carte-defi"
import { GUIDE_DEFIS } from "./guide-defis"

export function ListeDefis() {
  const { defis, isActif } = useDefis()
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {defis.map((d, i) => {
        const guide = GUIDE_DEFIS[d.id]
        if (!guide || !isActif(d.id)) return null
        return (
          <li key={d.id}>
            <CarteDefi
              id={d.id}
              numero={i + 1}
              nom={d.nom}
              description={d.description}
              entreprise={d.entreprise}
              guide={guide}
            />
          </li>
        )
      })}
    </ul>
  )
}
