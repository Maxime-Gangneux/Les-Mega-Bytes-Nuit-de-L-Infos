"use client"

import { BlackHoleCrash } from "./components/black-hole-crash"

/** Conteneur de démonstration (hauteur fixe) pour afficher le jeu 3 sur la page du défi. */
export function Jeu3Demo() {
  return (
    <div className="h-[720px] w-full">
      <BlackHoleCrash />
    </div>
  )
}
