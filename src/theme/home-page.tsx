/**
 * Page d'accueil — cœur du sujet principal de la Nuit de l'Info.
 * Domaine : équipe "thème" (voir src/theme/CLAUDE.md).
 *
 * Le jeu 3D est un projet Vite séparé (src/theme/jeu/), compilé dans public/theme/jeu/.
 */
const URL_JEU = "/theme/jeu/index.html"

export default function HomePage() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-heading text-3xl font-bold">Bip et le Musée des Étoiles</h1>
        <a href={URL_JEU} className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Ouvrir le jeu en plein écran
        </a>
      </div>
      <iframe
        src={URL_JEU}
        title="Jeu 3D : Bip et le Musée des Étoiles"
        allow="fullscreen; autoplay; gamepad"
        allowFullScreen
        className="aspect-video max-h-[75dvh] min-h-[420px] w-full rounded-xl border bg-black shadow-lg"
      />
    </section>
  )
}
