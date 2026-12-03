/** Page du défi, servie sur /defis/defi-1 (Server Component par défaut). */
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TrouNoir } from "./jeu1_black_hole"

import { CourseAgent } from "./jeu3_course_ia/course-agent"

export default function Page() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-bold">Défi 1</h1>
      <Card>
        <CardHeader>
          <CardTitle>À construire</CardTitle>
          <CardDescription>Remplacez ce contenu par le défi.</CardDescription>
        </CardHeader>
        <CardContent>Les composants propres au défi vont dans ./components/.</CardContent>
      </Card>
      <div className="h-[44rem] overflow-hidden rounded-xl bg-neutral-950">
        <TrouNoir />
      <div className="h-[56rem] max-h-[90dvh] overflow-hidden rounded-xl">
        <CourseAgent />
      </div>
    </section>
  )
}
