/**
 * Page 404 thématisée casino (référence bonus du défi CGI), affichée par src/app/not-found.tsx quand le défi 1 est actif.
 * Server Component, sans animation (rien à couper pour prefers-reduced-motion).
 */
import Link from "next/link"

import { Button } from "@/components/ui/button"

import { Jeton } from "./jeton"

export function Page404Casino() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-16 text-center">
      <div aria-hidden className="flex items-end gap-2">
        <Jeton valeur={100} taille={3} />
        <span className="font-mono text-7xl font-black text-amber-500">404</span>
        <Jeton valeur={500} taille={3} />
      </div>
      <h1 className="font-heading text-3xl font-bold">Rien ne va plus !</h1>
      <p className="text-muted-foreground">
        La bille est tombée sur la case 404, qui n&apos;existe sur aucune roulette. Bonne nouvelle : la maison ne vous
        prend aucun jeton pour cette erreur.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href="/">Retour au musée</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/defis/defi-1">Tenter sa chance au casino</Link>
        </Button>
      </div>
    </section>
  )
}
