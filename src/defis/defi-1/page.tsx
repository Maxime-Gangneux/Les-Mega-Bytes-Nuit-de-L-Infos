/** Page du défi, servie sur /defis/defi-1 (Server Component par défaut). */
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Jeu3Demo } from "./jeu-3/jeu-3-demo"

export default function Page() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-16">
      <h1 className="font-heading text-3xl font-bold">Défi 1</h1>
      <Jeu3Demo />
        <CardHeader>
          <CardTitle>À construire</CardTitle>
          <CardDescription>Remplacez ce contenu par le défi.</CardDescription>
        </CardHeader>
        <CardContent>Les composants propres au défi vont dans ./components/.</CardContent>
      <Jeu3Demo />
    </section>
  )
}
