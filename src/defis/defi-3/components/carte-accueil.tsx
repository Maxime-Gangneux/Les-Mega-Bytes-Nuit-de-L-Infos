/**
 * Carte de présentation du copilote pour la PAGE D'ACCUEIL (exigence du défi).
 * À insérer par l'équipe thème dans src/theme/home-page.tsx :
 *
 *   import { DefiGate } from "@/components/defis/defi-gate"
 *   import { CarteCopilote } from "@/defis/defi-3/components/carte-accueil"
 *   <DefiGate id="defi-3"><CarteCopilote /></DefiGate>
 */
import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { AvatarMnemo } from "./avatar"
import { BoutonOuvrirCopilote } from "./bouton-ouvrir"
import { RACCOURCI, SCENARIOS_JURY } from "./donnees"
import { BorderBeam } from "./magicui/border-beam"

export function CarteCopilote() {
  return (
    <Card className="relative overflow-hidden" data-dots-id="carte-copilote" data-dots-label="Présentation du copilote Mnémo">
      <BorderBeam size={120} duration={9} colorFrom="#8b5cf6" colorTo="#38bdf8" />
      <CardHeader>
        <div className="flex items-center gap-3">
          <AvatarMnemo size={48} />
          <div>
            <CardTitle>Mnémo prépare ta visite</CardTitle>
            <CardDescription>Copilote IA du musée · {RACCOURCI} depuis n&apos;importe quelle page</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <p>
          Dis-lui combien de temps tu as et ce qui t&apos;intéresse : il compose un parcours dans les salles, te montre où
          aller, et te dit quand il n&apos;est pas sûr.
        </p>
        <div className="flex flex-wrap gap-2">
          {SCENARIOS_JURY.slice(0, 2).map((s) => (
            <BoutonOuvrirCopilote key={s.id} requete={s.requete} envoyer variant="outline" size="sm">
              {s.chip}
            </BoutonOuvrirCopilote>
          ))}
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap justify-between gap-2">
        <BoutonOuvrirCopilote>Discuter avec Mnémo</BoutonOuvrirCopilote>
        <Button asChild variant="link" className="px-0">
          <Link href="/defis/defi-3">
            Comment marche notre copilote ? <ArrowRight />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
