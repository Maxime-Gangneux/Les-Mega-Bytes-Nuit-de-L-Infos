/**
 * Page 404. ⚠️ FICHIER COMMUN : coquille fine.
 * Version casino (défi 1) si le défi est actif, sinon une version neutre.
 */
import Link from "next/link"

import { DefiGate } from "@/components/defis/defi-gate"
import { Button } from "@/components/ui/button"
import { Page404Casino } from "@/defis/defi-1/components/page-404"

function Page404Simple() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="font-heading text-3xl font-bold">Page introuvable</h1>
      <p className="text-muted-foreground">Cette page n&apos;existe pas, ou plus.</p>
      <Button asChild>
        <Link href="/">Retour au musée</Link>
      </Button>
    </section>
  )
}

export default function NotFound() {
  return (
    <DefiGate id="defi-1" fallback={<Page404Simple />}>
      <Page404Casino />
    </DefiGate>
  )
}
