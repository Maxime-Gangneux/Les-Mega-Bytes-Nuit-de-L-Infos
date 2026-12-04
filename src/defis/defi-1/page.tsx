/** Page du défi, servie sur /defis/defi-1 (Server Component par défaut). */
import { BarreCasino } from "./components/barre-casino"
import { TrouNoir } from "./jeu1_black_hole"
import { CourseAgent } from "./jeu3_course_ia/course-agent"
import { Roulette } from "./jeu4_roulette"
import { MachineASous } from "./jeu5_machine_a_sous/machine-a-sous"

export default function Page() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-bold">Casino</h1>
        <p className="text-muted-foreground">
          Deux jeux, un seul solde de jetons fictifs : encaissez avant l&apos;effondrement du trou noir, ou
          devinez le vainqueur de la course.
        </p>
      </header>

      <BarreCasino />

      <div className="h-[44rem] max-h-[90dvh] overflow-hidden rounded-2xl bg-neutral-950 ring-1 ring-white/15">
        <TrouNoir />
      </div>

      <div className="h-[56rem] max-h-[90dvh] overflow-hidden rounded-2xl ring-1 ring-white/15">
        <CourseAgent />
      </div>

      <div className="h-[44rem] max-h-[90dvh] overflow-hidden rounded-2xl bg-neutral-950 ring-1 ring-white/15">
        <Roulette />
      <div className="h-[56rem] max-h-[90dvh] overflow-hidden rounded-2xl ring-1 ring-white/15">
        <MachineASous />
      </div>
    </section>
  )
}
