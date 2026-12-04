/** Règles, table des gains, bande du profil, table du bouton interdit. */
import { EVENEMENTS, PRIX_INTERDIT } from "../data/evenements"
import { PROFILS, REGLAGES } from "../data/profils"
import { SYMBOLES } from "../data/symboles"
import { analyser } from "../lib/retour"
import type { Oeuvre, ProfilId } from "../types"

const pct = (v: number) => v.toLocaleString("fr-FR", { style: "percent", maximumFractionDigits: 1 })

export function Infos({ profil, surFermer }: { profil: ProfilId; surFermer: () => void }) {
  const p = PROFILS[profil]
  const stats = analyser(p)
  return (
    <div role="region" aria-label="Règles et probabilités" className="absolute inset-0 z-30 overflow-auto bg-[#12061f]/97 p-4 text-xs text-white/85">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-black text-amber-200">Règles et probabilités</h3>
        <button type="button" onClick={surFermer} className="rounded-full bg-amber-400 px-4 py-1.5 font-black text-black focus-visible:ring-2 focus-visible:ring-white">
          Jouer ▶
        </button>
      </div>
      <p className="mt-2">
        Alignez des trésors (★) sur la ligne centrale : trois identiques, ou deux sur les rouleaux de gauche. Le joker remplace tout trésor, les déchets bloquent. Gain = mise × cote.
        Jetons fictifs, aucun argent réel. Les deux modes rendent autant en moyenne : Booster paie plus rarement, mais bien plus gros.
      </p>
      <p className="mt-1">
        <strong>Retour calculé : {pct(stats.retour)}</strong> (ligne {pct(stats.retourLigne)} + tour fantôme). {pct(stats.tauxPayant)} des tours paient, dont {pct(stats.tauxGain)} plus que la mise.
      </p>
      <table className="mt-2 w-full text-left">
        <thead>
          <tr className="text-white/60">
            <th>Trésor</th>
            <th>× 3</th>
            <th>× 2 à gauche</th>
            <th>Sur 20 cases</th>
          </tr>
        </thead>
        <tbody>
          {(["A", "B", "C", "D", "E"] as Oeuvre[]).map((o) => (
            <tr key={o}>
              <td>{SYMBOLES[o].nom}</td>
              <td className="font-bold text-amber-300">×{p.triple[o]}</td>
              <td>{p.paire[o] ? `×${p.paire[o].toLocaleString("fr-FR")}` : "—"}</td>
              <td>{p.bande.filter((s) => s === o).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1">
        Joker : {p.bande.filter((s) => s === "W").length} case · déchets : {p.bande.filter((s) => s === "X").length}. Bande de chaque rouleau :{" "}
        <span className="font-mono break-all">{p.bande.join(" ")}</span> (A à E dans l&apos;ordre du tableau, W joker, X déchet).
      </p>
      <ul className="mt-2 list-disc pl-4">
        <li>👻 Tour fantôme (1 sur {Math.round(1 / REGLAGES.chanceFantome)}) : cadeau de {pct(REGLAGES.cadeauFantome)} de la mise.</li>
        <li>Gravité inversée et rouleau rebelle : purement visuels, le résultat est déjà tiré.</li>
      </ul>
      <p className="mt-2 font-bold">Bouton interdit ({PRIX_INTERDIT} jetons, gain moyen {(EVENEMENTS.reduce((s, e) => s + e.chance * e.gain, 0) / 100).toLocaleString("fr-FR")})</p>
      <ul className="grid gap-x-4 @lg:grid-cols-2">
        {EVENEMENTS.map((e) => (
          <li key={e.id}>
            {e.nom} : {e.chance} % · {e.gain ? `+${e.gain}` : "spectacle"}
          </li>
        ))}
      </ul>
    </div>
  )
}
