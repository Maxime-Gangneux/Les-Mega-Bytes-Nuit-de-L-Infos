"use client"

/** Barre commune de la page du défi 1 : solde de jetons partagé par les jeux, affiché en jetons. */
import { RECHARGE, SEUIL_RECHARGE, recharger, useJetons } from "../jeu1_black_hole/lib/jetons"
import { composerPile } from "../jeu1_black_hole/lib/paliers"
import { formaterJetons } from "../jeu1_black_hole/lib/format"
import { Jeton } from "./jeton"

export function BarreCasino() {
  const solde = useJetons()
  const jetons = composerPile(solde).slice(-8)

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-neutral-950 p-3 text-white ring-1 ring-white/15">
      <div className="flex items-center" aria-hidden>
        {jetons.length === 0 ? (
          <Jeton valeur={10} taille={2.4} className="opacity-30" />
        ) : (
          jetons.map((valeur, i) => (
            <span key={i} className={i === 0 ? "" : "-ml-4"}>
              <Jeton valeur={valeur} taille={2.4} />
            </span>
          ))
        )}
      </div>
      <p className="font-mono text-lg font-bold tabular-nums">
        {formaterJetons(solde)} <span className="font-sans text-sm font-normal text-white/75">jetons fictifs · partagés par les quatre jeux · aucun argent réel</span>
      </p>
      {solde < SEUIL_RECHARGE && (
        <button
          type="button"
          onClick={() => recharger()}
          className="ml-auto rounded-full bg-amber-500 px-4 py-1.5 text-sm font-bold text-black hover:bg-amber-400 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          Recharge gratuite : +{RECHARGE} jetons
        </button>
      )}
    </div>
  )
}
