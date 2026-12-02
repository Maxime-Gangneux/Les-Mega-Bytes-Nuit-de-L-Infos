/**
 * Route générique /defis/<id> : affiche la `Page` déclarée dans le manifeste du défi.
 * ⚠️ FICHIER COMMUN — les défis n'ont PAS besoin de le modifier.
 */
import Link from "next/link"
import { notFound } from "next/navigation"

import { DefiGate } from "@/components/defis/defi-gate"
import { Button } from "@/components/ui/button"
import { defis, getDefi } from "@/defis/registry"

export function generateStaticParams() {
  return defis.filter((d) => d.Page).map((d) => ({ id: d.id }))
}

export default async function DefiRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const defi = getDefi(id)
  if (!defi?.Page) notFound()
  const { Page } = defi

  return (
    <DefiGate
      id={id}
      fallback={
        <section className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-16">
          <h1 className="font-heading text-2xl font-semibold">Défi désactivé</h1>
          <p className="text-muted-foreground">
            Le défi « {defi.nom} » est désactivé. Réactivez-le depuis le panneau « Défis ».
          </p>
          <Button asChild variant="outline">
            <Link href="/">Retour à l&apos;accueil</Link>
          </Button>
        </section>
      }
    >
      <Page />
    </DefiGate>
  )
}
