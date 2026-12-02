/** Page du défi, servie sur /defis/__ID__ (Server Component par défaut). */
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function Page() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-bold">__NOM__</h1>
      <Card>
        <CardHeader>
          <CardTitle>À construire</CardTitle>
          <CardDescription>Remplacez ce contenu par le défi.</CardDescription>
        </CardHeader>
        <CardContent>Les composants propres au défi vont dans ./components/.</CardContent>
      </Card>
    </section>
  )
}
