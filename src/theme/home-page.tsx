/**
 * Page d'accueil — cœur du sujet principal de la Nuit de l'Info.
 * Domaine : équipe "thème" (voir src/theme/CLAUDE.md).
 *
 * Le jeu 3D est un projet Vite séparé (src/theme/jeu/), compilé dans public/theme/jeu/.
 * `data-bip-jeu` : le copilote IA (défi 3) retrouve l'iframe par cet attribut. Bip, le robot du jeu,
 * devient alors le copilote : T dans le jeu ouvre la discussion (voir src/theme/jeu/src/Pont.js).
 */
import { JeuAccueil } from "./jeu-accueil"

const URL_JEU = "/theme/jeu/index.html"

export default function HomePage() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl font-bold">Bip et le Musée des Étoiles</h1>
          <p className="text-sm text-muted-foreground">
            Dans le jeu, appuie sur <kbd className="rounded border px-1 font-mono text-xs">T</kbd> pour poser une question à
            Bip : il te répond et t&apos;emmène où tu veux.
          </p>
        </div>
      </div>
      <JeuAccueil url={URL_JEU} />
    </section>
  )
}
