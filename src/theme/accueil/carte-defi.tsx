/** Carte d'un défi sur l'accueil : entreprise, idée en une phrase, où le trouver, quoi tester. */
import { ArrowRight, MapPin } from "lucide-react"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

import type { GuideDefi } from "./guide-defis"

type Props = {
  id: string
  numero: number
  nom: string
  description: string
  entreprise?: string
  guide: GuideDefi
}

export function CarteDefi({ id, numero, nom, description, entreprise, guide }: Props) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Défi {numero}</Badge>
          {entreprise && <span className="text-xs text-muted-foreground">Proposé par {entreprise}</span>}
        </div>
        <CardTitle className="text-lg">
          {nom}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 text-sm">
        <p className="flex gap-2">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>{guide.ou}</span>
        </p>
        <div>
          <p className="mb-1 font-medium">À tester</p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {guide.aTester.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild variant="link" className="h-auto px-0 whitespace-normal">
          <Link href={`/defis/${id}`}>
            {guide.lien} <ArrowRight aria-hidden />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
