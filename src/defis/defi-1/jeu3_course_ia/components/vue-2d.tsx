"use client"

import { PISTE } from "../data/reglages"
import { LONGUEUR, pointPiste } from "../lib/piste"
import { etatA } from "../lib/relecture"
import type { Course, Partant } from "../types"

type Props = { partants: Partant[]; course: Course | null; temps: number; pari: number | null }

const trace = (couloir: number) =>
  Array.from({ length: 121 }, (_, i) => {
    const p = pointPiste((i / 120) * LONGUEUR, couloir)
    return `${p.x},${p.z}`
  }).join(" ")

/** Vue de dessus, utilisée sans WebGL ou à la demande. */
export function Vue2D({ partants, course, temps, pari }: Props) {
  const l = PISTE.droite / 2 + PISTE.rayon + 7
  const h = PISTE.rayon + 7
  const ligne = pointPiste(0, 0)
  return (
    <svg
      viewBox={`${-l} ${-h} ${2 * l} ${2 * h}`}
      className="h-full w-full bg-emerald-900"
      role="img"
      aria-label="Hippodrome vu de dessus. Le classement est donné en texte à côté."
    >
      <polyline points={trace(0)} fill="none" stroke="#b9814c" strokeWidth={2 * PISTE.demiLargeur} />
      <polyline points={trace(-PISTE.demiLargeur)} fill="none" stroke="#fff" strokeWidth={0.25} />
      <polyline points={trace(PISTE.demiLargeur)} fill="none" stroke="#fff" strokeWidth={0.25} />
      <line x1={ligne.x} x2={ligne.x} y1={ligne.z - PISTE.demiLargeur} y2={ligne.z + PISTE.demiLargeur} stroke="#fff" strokeWidth={0.9} strokeDasharray="0.9 0.6" />
      {partants.map((p, i) => {
        const etat = course && temps > 0 ? etatA(course, i, temps) : { s: 0, couloir: p.couloirDepart }
        const q = pointPiste(etat.s - 1, etat.couloir * 1.1)
        return (
          <g key={p.id} transform={`translate(${q.x} ${q.z})`}>
            <circle r={pari === i ? 2 : 1.5} fill={p.casaque} stroke={pari === i ? "#fff" : "#111"} strokeWidth={pari === i ? 0.55 : 0.2} />
            <text textAnchor="middle" y={0.7} fontSize={2} fontWeight="bold" fill="#0b0f0e">
              {p.numero}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
