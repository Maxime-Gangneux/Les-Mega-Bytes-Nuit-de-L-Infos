/** Page du défi, servie sur /defis/defi-1 (Server Component par défaut). */
import { BarreCasino } from "./components/barre-casino"
import { GuideJury } from "./components/guide-jury"
import { TrouNoir } from "./jeu1_black_hole"
import { CourseAgent } from "./jeu3_course_ia/course-agent"
import { Roulette } from "./jeu4_roulette"
import { MachineASous } from "./jeu5_machine_a_sous/machine-a-sous"

const JEUX = [
  { id: "trou-noir", nom: "Black Hole Crash" },
  { id: "course", nom: "Course de l'IA" },
  { id: "roulette", nom: "Roulette" },
  { id: "machine-a-sous", nom: "Machine à sous" },
] as const

export default function Page() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-bold">Casino</h1>
        <p className="text-muted-foreground">
          Quatre jeux, un seul solde de jetons fictifs : encaissez avant l&apos;effondrement du trou noir, devinez le
          vainqueur de la course, lancez la bille de la roulette ou tentez la machine à sous.
        </p>
      </header>

      <BarreCasino />

      <nav aria-label="Aller à un jeu" className="flex flex-wrap gap-2">
        {JEUX.map((jeu) => (
          <a
            key={jeu.id}
            href={`#${jeu.id}`}
            className="rounded-full border px-3 py-1 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {jeu.nom}
          </a>
        ))}
      </nav>

      <GuideJury />

      <div id="trou-noir" className="h-[44rem] max-h-[90dvh] scroll-mt-20 overflow-hidden rounded-2xl bg-neutral-950 ring-1 ring-white/15">
        <TrouNoir />
      </div>

      <div id="course" className="h-[56rem] max-h-[90dvh] scroll-mt-20 overflow-hidden rounded-2xl ring-1 ring-white/15">
        <CourseAgent />
      </div>

      <div id="roulette" className="h-[44rem] max-h-[90dvh] scroll-mt-20 overflow-hidden rounded-2xl bg-neutral-950 ring-1 ring-white/15">
        <Roulette />
      </div>

      <div id="machine-a-sous" className="h-[56rem] max-h-[90dvh] scroll-mt-20 overflow-hidden rounded-2xl ring-1 ring-white/15">
        <MachineASous />
      </div>
    </section>
  )
}
