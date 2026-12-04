"use client"

/** Équivalent accessible du tapis 3D : ajouter et retirer des mises au clavier ou au lecteur d'écran. */
import { useState } from "react"

import { VALEURS_JETONS } from "../../components/pile"
import { EMPLACEMENTS, EMPLACEMENT_PAR_ID, type TypeMise } from "../lib/emplacements"
import { formaterCote, formaterJetons } from "../lib/format"
import { montantMise, type Mise } from "../lib/mises"

const TITRES: Record<TypeMise, string> = {
  plein: "Pleins",
  cheval: "Chevaux (2 numéros)",
  transversale: "Transversales (3 numéros)",
  carre: "Carrés (4 numéros)",
  sixain: "Sixains (6 numéros)",
  douzaine: "Douzaines",
  colonne: "Colonnes",
  "chance-simple": "Chances simples",
}
const ORDRE: TypeMise[] = ["chance-simple", "douzaine", "colonne", "sixain", "carre", "transversale", "cheval", "plein"]

type Props = {
  mises: readonly Mise[]
  desactive: boolean
  onAjouter: (emplacement: string, valeur: number) => void
  onRetirer: (emplacement: string) => void
  /** Valeur du jeton armé pour être jeté sur la roue au prochain tour (null : aucun). */
  jetonArme: number | null
  onArmer: (valeur: number) => void
  onDesarmer: () => void
}

export function ListeMises({ mises, desactive, onAjouter, onRetirer, jetonArme, onArmer, onDesarmer }: Props) {
  const idSelect = "roulette-emplacement"
  const [choix, setChoix] = useState("rouge")
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="text-xs text-white/75">
        Même chose que le tapis : choisissez un emplacement puis le jeton à poser.
      </p>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Ajouter une mise"
      >
        <label htmlFor={idSelect} className="font-medium">
          Emplacement
        </label>
        <select
          id={idSelect}
          value={choix}
          onChange={(e) => setChoix(e.target.value)}
          disabled={desactive}
          className="h-9 rounded-md border border-white/30 bg-black/70 px-2 text-white focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none"
        >
          {ORDRE.map((type) => (
            <optgroup key={type} label={TITRES[type]}>
              {EMPLACEMENTS.filter((e) => e.type === type).map((e) => (
                <option key={e.id} value={e.id}>
                  {e.libelle} · {formaterCote(e.cote)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <div role="group" aria-label="Jeton à poser" className="flex flex-wrap gap-1.5">
          {VALEURS_JETONS.map((valeur) => (
            <button
              key={valeur}
              type="button"
              disabled={desactive}
              onClick={() => onAjouter(choix, valeur)}
              className="rounded-full border border-white/30 bg-white/10 px-3 py-1 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-40"
            >
              Poser {valeur}
            </button>
          ))}
        </div>
      </form>

      <div className="flex flex-col gap-2 border-t border-white/20 pt-3" role="group" aria-label="Jeton sur la roue">
        <h4 className="font-medium">Jeter un jeton sur la roue</h4>
        <p className="text-xs text-white/75">
          Au lancement du tour, le jeton est jeté sur la roue et retombe <strong>au hasard</strong> sur une alvéole : la bille ne
          peut plus y tomber. En moyenne, il ne change pas vos chances (il peut bloquer l&apos;un de vos numéros ou en libérer
          d&apos;autres) : il ajoute de la variance et coûte sa valeur. Un seul par tour, perdu après le tour.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {VALEURS_JETONS.map((valeur) => (
            <button
              key={valeur}
              type="button"
              aria-pressed={jetonArme === valeur}
              disabled={desactive}
              onClick={() => onArmer(valeur)}
              className={`rounded-full border px-3 py-1 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-40 ${jetonArme === valeur ? "border-sky-300 bg-sky-500/30" : "border-white/30 bg-white/10"}`}
            >
              Jeter {valeur}
            </button>
          ))}
          {jetonArme !== null && (
            <button
              type="button"
              disabled={desactive}
              onClick={onDesarmer}
              className="rounded-full border border-white/30 px-3 py-1 text-xs hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-40"
            >
              Ne pas jeter de jeton
            </button>
          )}
        </div>
        {jetonArme !== null && <p>Un jeton de {jetonArme} sera jeté au prochain tour.</p>}
      </div>

      <div>
        <h4 className="mb-1 font-medium">Mises posées</h4>
        {mises.length === 0 ? (
          <p className="text-white/75">Aucune mise pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {mises.map((m) => {
              const e = EMPLACEMENT_PAR_ID.get(m.emplacement)
              if (!e) return null
              return (
                <li key={m.emplacement} className="flex items-center gap-2">
                  <span className="flex-1">
                    {e.libelle} : {formaterJetons(montantMise(m))} jetons ({m.jetons.length} jeton{m.jetons.length > 1 ? "s" : ""}, {formaterCote(e.cote)})
                  </span>
                  <button
                    type="button"
                    disabled={desactive}
                    onClick={() => onRetirer(m.emplacement)}
                    className="rounded-full border border-white/30 px-2 py-0.5 text-xs hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none disabled:opacity-40"
                  >
                    Retirer un jeton
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
