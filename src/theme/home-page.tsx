/**
 * Page d'accueil — cœur du sujet principal de la Nuit de l'Info.
 * Domaine : équipe "thème" (voir src/theme/CLAUDE.md).
 *
 * Trois blocs, dans l'ordre où un visiteur (ou un jury pressé) en a besoin :
 *  1. ce qu'est le site, en une phrase, et le copilote (exigence du défi 3) ;
 *  2. le jeu 3D ;
 *  3. les défis : où les trouver et quoi tester en 30 secondes.
 *
 * Le jeu 3D est un projet Vite séparé (src/theme/jeu/), compilé dans public/theme/jeu/.
 * `data-bip-jeu` (sur l'iframe) : le copilote IA (défi 3) retrouve le jeu par cet attribut.
 */
import { ArrowDown, Gamepad2 } from "lucide-react"

import { DefiGate } from "@/components/defis/defi-gate"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CarteCopilote } from "@/defis/defi-3/components/carte-accueil"

import { ListeDefis } from "./accueil/liste-defis"
import { JeuAccueil } from "./jeu-accueil"

const URL_JEU = "/theme/jeu/index.html"

function Touche({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">{children}</kbd>
}

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-8">
      {/* 1. Ce qu'est le site */}
      <section aria-labelledby="accueil-titre" className="grid items-center gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-4">
          <Badge variant="secondary" className="w-fit">
            Nuit de l&apos;Info 2026 · Les Mega Bytes
          </Badge>
          <h1 id="accueil-titre" className="font-heading text-4xl font-bold tracking-tight sm:text-5xl">
            Bip et le Musée des Étoiles
          </h1>
          <p className="max-w-prose text-lg text-muted-foreground">
            Un musée flottant en 3D, à visiter dans ton navigateur avec Bip, un petit robot guide. Chaque défi de la nuit
            en est une vraie pièce : un casino, une salle de surveillance, un copilote IA, une mascotte, et un code sobre vérifié par l&apos;IA.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg">
              <a href="#jeu">
                <Gamepad2 aria-hidden /> Jouer maintenant
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#defis">
                Voir les défis <ArrowDown aria-hidden />
              </a>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            <Touche>Z Q S D</Touche> marcher · <Touche>E</Touche> interagir · <Touche>T</Touche> parler à Bip ·{" "}
            <Touche>Échap</Touche> pause
          </p>
        </div>
        <DefiGate id="defi-3">
          <CarteCopilote />
        </DefiGate>
      </section>

      {/* 2. Le jeu */}
      <section id="jeu" aria-label="Le jeu 3D" className="scroll-mt-4">
        <JeuAccueil url={URL_JEU} />
      </section>

      {/* 3. Les défis */}
      <section id="defis" aria-labelledby="defis-titre" className="flex scroll-mt-4 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="defis-titre" className="font-heading text-2xl font-bold">
            Les défis, en 30 secondes chacun
          </h2>
          <p className="text-muted-foreground">
            Où trouver chaque défi et quoi tester. Le bouton « Défis », en bas à gauche, permet d&apos;activer ou de
            couper chacun d&apos;eux.
          </p>
        </div>
        <ListeDefis />
      </section>
    </div>
  )
}
