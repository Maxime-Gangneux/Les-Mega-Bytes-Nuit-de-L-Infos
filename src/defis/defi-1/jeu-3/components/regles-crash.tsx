import { AVANTAGE_MAISON, probabiliteAtteindre } from "../lib/crash"

const PALIERS = [1.5, 2, 5, 10, 50, 100]

/** Règles et loi de probabilité réelle, affichées avant la première mise. */
export function ReglesCrash() {
  return (
    <details className="rounded-lg border bg-card/60 p-3 text-sm" open>
      <summary className="cursor-pointer font-medium">Règles du jeu</summary>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
        <li>Choisissez une mise (en jetons fictifs) puis lancez la partie.</li>
        <li>Le trou noir absorbe de la matière : le multiplicateur monte en continu.</li>
        <li>Il devient instable, puis s&apos;effondre à un instant imprévisible.</li>
        <li>Cliquez sur « Encaisser » avant : vous gagnez mise × multiplicateur. Sinon, la mise est perdue.</li>
        <li>Option : un encaissement automatique à un multiplicateur de votre choix.</li>
      </ol>
      <p className="mt-3 font-medium">
        Probabilité d&apos;atteindre le multiplicateur (avantage de la maison : {Math.round(AVANTAGE_MAISON * 100)} %)
      </p>
      <table className="mt-1 w-full max-w-sm text-left">
        <caption className="sr-only">Probabilité d&apos;atteindre chaque multiplicateur</caption>
        <thead>
          <tr className="text-muted-foreground">
            <th scope="col" className="font-normal">Multiplicateur</th>
            <th scope="col" className="font-normal">Probabilité</th>
          </tr>
        </thead>
        <tbody>
          {PALIERS.map((m) => (
            <tr key={m}>
              <td>×{m}</td>
              <td>{(probabiliteAtteindre(m) * 100).toFixed(1).replace(".", ",")} %</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted-foreground">Jetons fictifs : aucun argent réel n&apos;est en jeu.</p>
    </details>
  )
}
